from rest_framework import serializers

from apps.businesses.presentation import cover_image_url, first_barangay

from .models import Visit


class VisitSerializer(serializers.ModelSerializer):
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
        model = Visit
        fields = [
            "id",
            "user",
            "business",
            "business_name",
            "business_type",
            "price_range",
            "barangay",
            "cover_image",
            "note",
            "visited_at",
        ]

        read_only_fields = [
            "id",
            "user",
            "business",
            "business_name",
            "business_type",
            "price_range",
            "barangay",
            "cover_image",
            "visited_at",
        ]

    def get_barangay(self, obj):
        return first_barangay(obj.business)

    def get_cover_image(self, obj):
        return cover_image_url(obj.business)
