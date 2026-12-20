from django.db import IntegrityError
from django.shortcuts import get_object_or_404
from rest_framework import generics, serializers
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated, IsAuthenticatedOrReadOnly
from rest_framework.throttling import ScopedRateThrottle

from apps.businesses.models import Business
from apps.notifications.services import notify

from .models import Review
from .serializers import MyReviewSerializer, ReviewSerializer


class BusinessReviewListCreateView(generics.ListCreateAPIView):
    serializer_class = ReviewSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]
    throttle_scope = "review"

    def get_throttles(self):
        # Only writing is limited; reading reviews is free.
        if self.request.method == "POST":
            return [ScopedRateThrottle()]
        return []

    def get_queryset(self):
        return (
            Review.objects
            .filter(
                business_id=self.kwargs["business_id"],
                business__status=Business.Status.APPROVED,
            )
            .select_related("user")
        )

    def perform_create(self, serializer):
        # 404 unless the business exists AND is publicly visible.
        business = get_object_or_404(
            Business,
            id=self.kwargs["business_id"],
            status=Business.Status.APPROVED,
        )
        user = self.request.user

        if business.owner_id == user.id:
            raise PermissionDenied("You can’t review your own business.")

        already_reviewed = Review.objects.filter(
            user=user,
            business=business,
        ).exists()

        message = "You’ve already reviewed this place. Edit your review instead."

        if already_reviewed:
            raise serializers.ValidationError({"detail": message})

        try:
            review = serializer.save(user=user, business=business)
        except IntegrityError:
            # Two requests raced past the check above.
            raise serializers.ValidationError({"detail": message})

        if business.owner_id:  # admin-managed listings have no owner to tell
            reviewer = review.user.first_name or "Someone"
            notify(
                business.owner,
                f"New review for {business.name}",
                f"{reviewer} rated it {review.rating}/5.",
                business,
            )


class ReviewUpdateDeleteView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = ReviewSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Review.objects.filter(user=self.request.user)


class MyReviewListView(generics.ListAPIView):
    """Everything the logged-in user has reviewed (?business=ID to filter)."""

    serializer_class = MyReviewSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        queryset = (
            Review.objects.filter(user=self.request.user)
            .select_related("user", "business")
            .prefetch_related("business__locations", "business__images")
        )

        business_id = self.request.query_params.get("business")
        if business_id and business_id.isdigit():
            queryset = queryset.filter(business_id=business_id)

        return queryset
