from django.db.models import Q
from rest_framework import generics
from rest_framework.permissions import IsAuthenticatedOrReadOnly, IsAuthenticated

from apps.accounts.permissions import is_admin_user
from apps.businesses.access import manageable_business
from apps.businesses.models import Business
from .models import MenuItem
from .serializers import MenuItemSerializer


class BusinessMenuListCreateView(generics.ListCreateAPIView):
    serializer_class = MenuItemSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]
    pagination_class = None  # a menu is one short list

    def get_queryset(self):
        # Public visitors only see approved businesses' menus.
        # Owners can also see (and prepare) their own menu while pending.
        user = self.request.user
        queryset = MenuItem.objects.filter(
            business_id=self.kwargs["business_id"]
        ).select_related("business")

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

        serializer.save(business=business)


class MenuItemUpdateDeleteView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = MenuItemSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        queryset = MenuItem.objects.select_related("business")

        if is_admin_user(self.request.user):
            return queryset

        return queryset.filter(business__owner=self.request.user)
