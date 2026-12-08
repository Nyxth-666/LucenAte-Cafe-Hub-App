from django.db import IntegrityError
from rest_framework import generics, serializers
from rest_framework.permissions import IsAuthenticated

from apps.businesses.models import Business

from .models import Favorite
from .serializers import FavoriteSerializer


class FavoriteListCreateView(generics.ListCreateAPIView):
    serializer_class = FavoriteSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        # Hide places that have since been suspended/removed.
        queryset = (
            Favorite.objects.filter(
                user=self.request.user,
                business__status=Business.Status.APPROVED,
            )
            .select_related("business")
            .prefetch_related("business__locations", "business__images")
        )

        # ?business=ID tells the business page whether it's already saved.
        business_id = self.request.query_params.get("business")
        if business_id and business_id.isdigit():
            queryset = queryset.filter(business_id=business_id)

        return queryset

    def perform_create(self, serializer):
        try:
            serializer.save(user=self.request.user)
        except IntegrityError:
            raise serializers.ValidationError(
                {"detail": "You’ve already saved this place."}
            )


class FavoriteDeleteView(generics.DestroyAPIView):
    serializer_class = FavoriteSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Favorite.objects.filter(user=self.request.user)
