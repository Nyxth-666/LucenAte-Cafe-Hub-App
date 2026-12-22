from django.db.models import Q
from rest_framework import generics, serializers
from rest_framework.permissions import IsAuthenticatedOrReadOnly, IsAuthenticated

from apps.accounts.permissions import is_admin_user
from apps.businesses import cloud_images
from apps.businesses.access import manageable_business
from apps.businesses.exceptions import PhotoUploadsUnavailable
from apps.businesses.models import Business
from .models import MenuItem
from .serializers import MenuItemSerializer


def check_menu_image(business, validated_data):
    """A product photo must be one THIS business uploaded to its menu folder."""
    url = validated_data.get("image_url")

    if not url:
        return  # no photo, or the photo is being removed

    try:
        problem = cloud_images.check_image(
            business.id,
            url,
            validated_data.get("image_public_id", ""),
            subfolder="menu",
        )
    except cloud_images.CloudinaryNotConfigured:
        raise PhotoUploadsUnavailable

    if problem:
        raise serializers.ValidationError({"image_url": problem})


class BusinessMenuListCreateView(generics.ListCreateAPIView):
    serializer_class = MenuItemSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]
    pagination_class = None  # a menu is one short list

    def get_queryset(self):
        # Public visitors only see approved businesses' menus.
        # Owners can also see (and prepare) their own menu while pending.
        user = self.request.user
        queryset = (
            MenuItem.objects.filter(business_id=self.kwargs["business_id"])
            .select_related("business")
            .prefetch_related("sizes")
        )

        if is_admin_user(user):
            return queryset  # admins see every menu, whatever the status

        visible = Q(business__status=Business.Status.APPROVED)
        if user.is_authenticated:
            visible |= Q(business__owner=user)

        return queryset.filter(visible)

    def perform_create(self, serializer):
        business = manageable_business(
            self.request.user,
            self.kwargs["business_id"],
        )

        check_menu_image(business, serializer.validated_data)

        serializer.save(business=business)


class MenuItemUpdateDeleteView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = MenuItemSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        queryset = MenuItem.objects.select_related("business").prefetch_related("sizes")

        if is_admin_user(self.request.user):
            return queryset

        return queryset.filter(business__owner=self.request.user)

    def perform_update(self, serializer):
        item = serializer.instance
        old_public_id = item.image_public_id

        check_menu_image(item.business, serializer.validated_data)

        serializer.save()

        # Photo replaced or removed: don't leave the old one on Cloudinary.
        if old_public_id and old_public_id != serializer.instance.image_public_id:
            cloud_images.delete_asset(old_public_id)

    def perform_destroy(self, instance):
        public_id = instance.image_public_id

        instance.delete()

        if public_id:
            cloud_images.delete_asset(public_id)
