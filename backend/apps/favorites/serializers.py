from rest_framework import serializers

from apps.businesses.models import Business
from apps.businesses.presentation import cover_image_url, first_barangay

from .models import Favorite


class FavoriteSerializer(serializers.ModelSerializer):
    business_name = serializers.CharField(
        source="business.name",
        read_only=True,
    )

    business_type = serializers.CharField(
        source="business.business_type",
        read_only=True,
    )

    price_range = serializers.CharField(
        source="business.price_range",
        read_only=True,
    )

    barangay = serializers.SerializerMethodField()
    cover_image = serializers.SerializerMethodField()

    class Meta:
        model = Favorite
        fields = [
            "id",
            "business",
            "business_name",
            "business_type",
            "price_range",
            "barangay",
            "cover_image",
            "created_at",
        ]
        read_only_fields = ["id", "created_at"]

    def get_barangay(self, obj):
        return first_barangay(obj.business)

    def get_cover_image(self, obj):
        return cover_image_url(obj.business)

    def validate_business(self, business):
        # Pending/rejected/suspended places are not public, so they
        # can't be saved (and their names must not leak).
        if business.status != Business.Status.APPROVED:
            raise serializers.ValidationError(
                "This place isn’t available."
            )
        return business

    def validate(self, attrs):
        request = self.context.get("request")

        if (
            request
            and self.instance is None
            and Favorite.objects.filter(
                user=request.user,
                business=attrs["business"],
            ).exists()
        ):
            raise serializers.ValidationError(
                {"detail": "You’ve already saved this place."}
            )

        return attrs
