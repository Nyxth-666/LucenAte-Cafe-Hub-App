import os

from django.contrib.auth import get_user_model
from django.db.models import Count, Q
from django.http import FileResponse, Http404
from django.shortcuts import get_object_or_404

from rest_framework import generics, serializers, status
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.permissions import IsAdministrator, is_admin_user
from apps.favorites.models import Favorite
from apps.reviews.models import Review
from apps.visits.models import Visit

from . import cloud_images
from .access import manageable_business
from .annotations import average_rating
from .exceptions import PhotoUploadsUnavailable
from .models import (
    Business,
    BusinessDocument,
    BusinessFeature,
    BusinessImage,
)
from .serializers import (
    AdminBusinessWriteSerializer,
    BusinessApplicationReviewSerializer,
    BusinessDocumentSerializer,
    BusinessFeatureSerializer,
    BusinessImageSerializer,
    OwnerBusinessSerializer,
)
from .services import InvalidTransition, transition

MAX_DOCUMENTS_PER_BUSINESS = 5
MAX_IMAGES_PER_BUSINESS = 8


# ---------------------------------------------------------------------------
# Public
# ---------------------------------------------------------------------------

class BusinessFeatureListView(generics.ListAPIView):
    """Public list of selectable features (id + name) for forms."""

    queryset = BusinessFeature.objects.order_by("name")
    serializer_class = BusinessFeatureSerializer
    permission_classes = [AllowAny]
    pagination_class = None


# ---------------------------------------------------------------------------
# Verification documents
# ---------------------------------------------------------------------------

class BusinessDocumentUploadView(generics.CreateAPIView):
    serializer_class = BusinessDocumentSerializer
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def perform_create(self, serializer):
        business = get_object_or_404(
            Business,
            id=self.kwargs["business_id"],
            owner=self.request.user,
        )

        if business.documents.count() >= MAX_DOCUMENTS_PER_BUSINESS:
            raise serializers.ValidationError(
                {
                    "detail": (
                        f"You can upload up to {MAX_DOCUMENTS_PER_BUSINESS} "
                        "documents per business."
                    )
                }
            )

        serializer.save(business=business)


class BusinessDocumentDownloadView(APIView):
    """
    Documents are private. Only admins and the owning business owner can
    open one, and only through this authenticated endpoint.
    """

    permission_classes = [IsAuthenticated]

    def get(self, request, document_id):
        document = get_object_or_404(
            BusinessDocument.objects.select_related("business"),
            id=document_id,
        )

        allowed = (
            is_admin_user(request.user)
            or document.business.owner_id == request.user.id
        )

        # 404 (not 403) so strangers can't discover which ids exist.
        if not allowed:
            raise Http404

        try:
            handle = document.document.open("rb")
        except (FileNotFoundError, ValueError):
            raise Http404

        return FileResponse(
            handle,
            filename=os.path.basename(document.document.name),
        )


# ---------------------------------------------------------------------------
# Admin: review applications and manage listings
# ---------------------------------------------------------------------------

def admin_business_queryset():
    return (
        Business.objects.select_related("owner")
        .prefetch_related(
            "features",
            "locations",
            "operating_hours",
            "documents",
            "images",
        )
    )


class AdminBusinessDetailView(generics.RetrieveUpdateAPIView):
    """
    GET   one business, any status, with owner, documents and photos.
    PATCH edit it (owned or admin-managed). Status can't be changed here:
          use approve / reject / suspend / reinstate.
    """

    permission_classes = [IsAdministrator]
    lookup_url_kwarg = "business_id"
    http_method_names = ["get", "patch", "head", "options"]

    def get_serializer_class(self):
        if self.request.method == "PATCH":
            return AdminBusinessWriteSerializer
        return BusinessApplicationReviewSerializer

    def get_queryset(self):
        return admin_business_queryset()

    def update(self, request, *args, **kwargs):
        super().update(request, *args, **kwargs)  # validates and saves

        # Answer with the full admin view, re-read so it's up to date.
        business = self.get_object()
        return Response(
            BusinessApplicationReviewSerializer(
                business,
                context=self.get_serializer_context(),
            ).data
        )


class PendingBusinessApplicationsView(generics.ListAPIView):
    serializer_class = BusinessApplicationReviewSerializer
    permission_classes = [IsAdministrator]

    def get_queryset(self):
        return (
            admin_business_queryset()
            .filter(status=Business.Status.PENDING)
            .order_by("created_at")
        )


class AdminBusinessListView(generics.ListCreateAPIView):
    """
    GET  all businesses for the admin dashboard.
         ?status=PENDING|APPROVED|REJECTED|SUSPENDED   (omit for all)
         ?q=text        matches business name, owner name or owner email
         ?managed=true  only admin-managed listings (no owner account)
    POST create an admin-managed listing. It goes live immediately.
    """

    permission_classes = [IsAdministrator]

    def get_serializer_class(self):
        if self.request.method == "POST":
            return AdminBusinessWriteSerializer
        return BusinessApplicationReviewSerializer

    def create(self, request, *args, **kwargs):
        serializer = AdminBusinessWriteSerializer(
            data=request.data,
            context=self.get_serializer_context(),
        )
        serializer.is_valid(raise_exception=True)
        created = serializer.save()

        business = admin_business_queryset().get(pk=created.pk)
        return Response(
            BusinessApplicationReviewSerializer(
                business,
                context=self.get_serializer_context(),
            ).data,
            status=status.HTTP_201_CREATED,
        )

    def get_queryset(self):
        queryset = admin_business_queryset()

        status_param = self.request.query_params.get("status", "").upper()
        if status_param in Business.Status.values:
            queryset = queryset.filter(status=status_param)

        managed = self.request.query_params.get("managed")
        if managed == "true":
            queryset = queryset.filter(owner__isnull=True)
        elif managed == "false":
            queryset = queryset.filter(owner__isnull=False)

        query = self.request.query_params.get("q", "").strip()
        if query:
            queryset = queryset.filter(
                Q(name__icontains=query)
                | Q(owner__email__icontains=query)
                | Q(owner__first_name__icontains=query)
                | Q(owner__last_name__icontains=query)
            )

        # The review queue is worked oldest-first; everything else newest-first.
        if status_param == Business.Status.PENDING:
            return queryset.order_by("created_at")

        return queryset.order_by("-created_at")


class AdminStatsView(APIView):
    permission_classes = [IsAdministrator]

    def get(self, request):
        User = get_user_model()

        businesses = {value: 0 for value in Business.Status.values}
        rows = (
            Business.objects.values("status")
            .annotate(total=Count("id"))
            .order_by()
        )
        for row in rows:
            businesses[row["status"]] = row["total"]

        return Response(
            {
                "businesses": businesses,
                "users": {
                    "total": User.objects.count(),
                    "business_owners": User.objects.filter(
                        role=User.Role.BUSINESS_OWNER
                    ).count(),
                    "regular": User.objects.filter(
                        role=User.Role.USER
                    ).count(),
                },
                "reviews": Review.objects.count(),
                "favorites": Favorite.objects.count(),
                "visits": Visit.objects.count(),
            }
        )


class StatusReasonSerializer(serializers.Serializer):
    reason = serializers.CharField(min_length=5, max_length=500)


class _StatusActionView(APIView):
    """Base for the four admin buttons. Rules live in services.transition."""

    permission_classes = [IsAdministrator]
    serializer_class = StatusReasonSerializer  # only used when needs_reason

    # Each button only works from ONE status. (The transition table alone
    # isn't enough: it lets "reinstate" approve a pending business.)
    required_status = None
    wrong_status_message = ""

    target_status = None
    needs_reason = False
    success_message = ""

    def post(self, request, business_id):
        business = get_object_or_404(Business, id=business_id)

        if business.status != self.required_status:
            return Response(
                {"detail": self.wrong_status_message},
                status=status.HTTP_400_BAD_REQUEST,
            )

        reason = ""
        if self.needs_reason:
            serializer = StatusReasonSerializer(data=request.data)
            serializer.is_valid(raise_exception=True)
            reason = serializer.validated_data["reason"]

        try:
            transition(business, self.target_status, reason)
        except InvalidTransition as error:
            return Response(
                {"detail": str(error)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(
            {
                "detail": self.success_message,
                "business_id": business.id,
                "status": business.status,
            },
            status=status.HTTP_200_OK,
        )


class ApproveBusinessApplicationView(_StatusActionView):
    required_status = Business.Status.PENDING.value
    wrong_status_message = "Only pending applications can be approved."
    target_status = Business.Status.APPROVED.value
    success_message = "Business application approved successfully."


class RejectBusinessApplicationView(_StatusActionView):
    required_status = Business.Status.PENDING.value
    wrong_status_message = "Only pending applications can be rejected."
    target_status = Business.Status.REJECTED.value
    needs_reason = True  # the owner is told why
    success_message = "Business application rejected successfully."


class SuspendBusinessView(_StatusActionView):
    required_status = Business.Status.APPROVED.value
    wrong_status_message = "Only live (approved) businesses can be suspended."
    target_status = Business.Status.SUSPENDED.value
    needs_reason = True
    success_message = "Business suspended."


class ReinstateBusinessView(_StatusActionView):
    required_status = Business.Status.SUSPENDED.value
    wrong_status_message = "Only suspended businesses can be reinstated."
    target_status = Business.Status.APPROVED.value
    success_message = "Business reinstated."


# ---------------------------------------------------------------------------
# Business owner: my businesses
# ---------------------------------------------------------------------------

def owner_businesses(user):
    return (
        Business.objects.filter(owner=user)
        .annotate(
            review_count=Count("reviews", distinct=True),
            menu_item_count=Count("menu_items", distinct=True),
            favorite_count=Count("favorited_by", distinct=True),
            visit_count=Count("visits", distinct=True),
            average_rating=average_rating(),
        )
        .prefetch_related(
            "features",
            "locations",
            "operating_hours",
            "documents",
            "images",
        )
        .order_by("created_at")
    )


class MyBusinessListView(generics.ListAPIView):
    """Every business owned by the logged-in user, any status."""

    serializer_class = OwnerBusinessSerializer
    permission_classes = [IsAuthenticated]
    pagination_class = None

    def get_queryset(self):
        return owner_businesses(self.request.user)


class MyBusinessDetailView(generics.RetrieveUpdateAPIView):
    """Read or PATCH one of the logged-in user's own businesses."""

    serializer_class = OwnerBusinessSerializer
    permission_classes = [IsAuthenticated]
    http_method_names = ["get", "patch", "head", "options"]

    def get_queryset(self):
        return owner_businesses(self.request.user)


class ResubmitBusinessApplicationView(APIView):
    """A rejected owner fixes their details, then sends it back to review."""

    permission_classes = [IsAuthenticated]
    serializer_class = None

    def post(self, request, business_id):
        business = get_object_or_404(
            Business,
            id=business_id,
            owner=request.user,
        )

        if business.status != Business.Status.REJECTED:
            return Response(
                {"detail": "Only rejected applications can be resubmitted."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        transition(business, Business.Status.PENDING.value)

        return Response(
            {
                "detail": "Application resubmitted for review.",
                "business_id": business.id,
                "status": business.status,
            },
            status=status.HTTP_200_OK,
        )


# ---------------------------------------------------------------------------
# Business photos (Cloudinary)
# ---------------------------------------------------------------------------

class ImageUploadSignatureView(APIView):
    """Step 1 of an upload: hand the browser a short-lived signature."""

    permission_classes = [IsAuthenticated]

    def get(self, request, business_id):
        business = manageable_business(request.user, business_id)

        # ?folder=menu is for product photos; the default is the business.
        subfolder = request.query_params.get("folder", "")
        if subfolder not in cloud_images.ALLOWED_SUBFOLDERS:
            return Response(
                {"detail": "Unknown upload folder."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            return Response(
                cloud_images.upload_credentials(business.id, subfolder)
            )
        except cloud_images.CloudinaryNotConfigured:
            raise PhotoUploadsUnavailable


class BusinessImageCreateView(generics.CreateAPIView):
    """Step 3 of an upload: record the photo the browser just uploaded."""

    serializer_class = BusinessImageSerializer
    permission_classes = [IsAuthenticated]

    def perform_create(self, serializer):
        business = manageable_business(
            self.request.user,
            self.kwargs["business_id"],
        )

        if business.images.count() >= MAX_IMAGES_PER_BUSINESS:
            raise serializers.ValidationError(
                {
                    "detail": (
                        f"You can add up to {MAX_IMAGES_PER_BUSINESS} "
                        "photos per business."
                    )
                }
            )

        try:
            problem = cloud_images.check_image(
                business.id,
                serializer.validated_data["url"],
                serializer.validated_data["public_id"],
            )
        except cloud_images.CloudinaryNotConfigured:
            raise PhotoUploadsUnavailable

        if problem:
            raise serializers.ValidationError({"detail": problem})

        # The first photo becomes the cover automatically.
        serializer.save(
            business=business,
            is_cover=not business.images.exists(),
        )


class BusinessImageDetailView(APIView):
    """PATCH {"is_cover": true} to choose the cover, DELETE to remove."""

    permission_classes = [IsAuthenticated]
    serializer_class = BusinessImageSerializer

    def get_image(self, request, image_id):
        queryset = BusinessImage.objects.select_related("business")

        # Owners: their own photos. Admins: any photo.
        if not is_admin_user(request.user):
            queryset = queryset.filter(business__owner=request.user)

        return get_object_or_404(queryset, id=image_id)

    def patch(self, request, image_id):
        image = self.get_image(request, image_id)

        if request.data.get("is_cover") is not True:
            return Response(
                {"detail": "Choose another photo as the cover instead."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        image.business.images.update(is_cover=False)
        image.is_cover = True
        image.save(update_fields=["is_cover"])

        return Response(BusinessImageSerializer(image).data)

    def delete(self, request, image_id):
        image = self.get_image(request, image_id)
        business = image.business
        was_cover = image.is_cover
        public_id = image.public_id

        image.delete()
        cloud_images.delete_asset(public_id)  # best effort

        if was_cover:
            next_image = business.images.first()
            if next_image:
                next_image.is_cover = True
                next_image.save(update_fields=["is_cover"])

        return Response(status=status.HTTP_204_NO_CONTENT)
