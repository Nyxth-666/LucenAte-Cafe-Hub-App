from django.db.models import Avg, Count
from django.shortcuts import get_object_or_404

from rest_framework import generics
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status

from apps.accounts.permissions import IsAdministrator
from .models import Business, BusinessDocument, BusinessFeature
from .serializers import (
    BusinessApplicationReviewSerializer,
    BusinessDocumentSerializer,
    BusinessFeatureSerializer,
    OwnerBusinessSerializer,
)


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

        serializer.save(business=business)


class PendingBusinessApplicationsView(generics.ListAPIView):
    serializer_class = BusinessApplicationReviewSerializer
    permission_classes = [IsAdministrator]

    def get_queryset(self):
        return (
            Business.objects.filter(status=Business.Status.PENDING)
            .select_related("owner")
            .prefetch_related(
                "features",
                "locations",
                "operating_hours",
                "documents",
            )
            .order_by("created_at")
        )


class ApproveBusinessApplicationView(APIView):
    permission_classes = [IsAdministrator]

    def post(self, request, business_id):
        business = get_object_or_404(
            Business,
            id=business_id,
        )

        if business.status != Business.Status.PENDING:
            return Response(
                {"detail": "Only pending applications can be approved."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        business.status = Business.Status.APPROVED
        business.save(update_fields=["status", "updated_at"])

        return Response(
            {
                "detail": "Business application approved successfully.",
                "business_id": business.id,
                "status": business.status,
            },
            status=status.HTTP_200_OK,
        )


class RejectBusinessApplicationView(APIView):
    permission_classes = [IsAdministrator]

    def post(self, request, business_id):
        business = get_object_or_404(
            Business,
            id=business_id,
        )

        if business.status != Business.Status.PENDING:
            return Response(
                {"detail": "Only pending applications can be rejected."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        business.status = Business.Status.REJECTED
        business.save(update_fields=["status", "updated_at"])

        return Response(
            {
                "detail": "Business application rejected successfully.",
                "business_id": business.id,
                "status": business.status,
            },
            status=status.HTTP_200_OK,
        )


class BusinessFeatureListView(generics.ListAPIView):
    """Public list of selectable features (id + name) for forms."""

    queryset = BusinessFeature.objects.order_by("name")
    serializer_class = BusinessFeatureSerializer
    permission_classes = [AllowAny]
    pagination_class = None


def owner_businesses(user):
    return (
        Business.objects.filter(owner=user)
        .annotate(
            review_count=Count("reviews", distinct=True),
            average_rating=Avg("reviews__rating"),
            menu_item_count=Count("menu_items", distinct=True),
        )
        .prefetch_related(
            "features",
            "locations",
            "operating_hours",
            "documents",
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

        business.status = Business.Status.PENDING
        business.save(update_fields=["status", "updated_at"])

        return Response(
            {
                "detail": "Application resubmitted for review.",
                "business_id": business.id,
                "status": business.status,
            },
            status=status.HTTP_200_OK,
        )
