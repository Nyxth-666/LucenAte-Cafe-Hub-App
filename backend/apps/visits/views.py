from datetime import timedelta

from django.shortcuts import get_object_or_404
from django.utils import timezone

from rest_framework import generics, serializers
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.throttling import ScopedRateThrottle

from apps.businesses.models import Business
from .models import Visit
from .serializers import VisitSerializer


class VisitListView(generics.ListAPIView):
    serializer_class = VisitSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Visit.objects.filter(user=self.request.user).select_related("business")


CHECK_IN_COOLDOWN = timedelta(hours=12)


class VisitCreateView(generics.CreateAPIView):
    serializer_class = VisitSerializer
    permission_classes = [IsAuthenticated]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "checkin"

    def perform_create(self, serializer):
        business = get_object_or_404(
            Business,
            id=self.kwargs["business_id"],
            status=Business.Status.APPROVED,
        )

        if business.owner_id == self.request.user.id:
            raise PermissionDenied("You can’t check in to your own business.")

        recent = Visit.objects.filter(
            user=self.request.user,
            business=business,
            visited_at__gte=timezone.now() - CHECK_IN_COOLDOWN,
        ).exists()

        if recent:
            raise serializers.ValidationError(
                {"detail": "You’ve already checked in here recently."}
            )

        serializer.save(
            user=self.request.user,
            business=business,
        )


class VisitDeleteView(generics.DestroyAPIView):
    serializer_class = VisitSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Visit.objects.filter(user=self.request.user)
