from rest_framework import serializers

from apps.businesses.models import (
    Business,
    BusinessImage,
    BusinessOperatingHours,
)
from apps.businesses.presentation import cover_image_url
from apps.locations.models import BusinessLocation


class BusinessLocationDiscoverySerializer(serializers.ModelSerializer):
    class Meta:
        model = BusinessLocation
        fields = [
            "street_address",
            "barangay",
            "city",
            "province",
            "latitude",
            "longitude",
        ]


class BusinessOperatingHoursDiscoverySerializer(serializers.ModelSerializer):
    day_name = serializers.CharField(
        source="get_day_display",
        read_only=True,
    )

    class Meta:
        model = BusinessOperatingHours
        fields = [
            "day",
            "day_name",
            "opening",
            "closing",
            "is_closed",
        ]


class BusinessImagePublicSerializer(serializers.ModelSerializer):
    class Meta:
        model = BusinessImage
        fields = ["id", "url", "is_cover"]


class BusinessDiscoverySerializer(serializers.ModelSerializer):
    # Both are annotated in the views.
    review_count = serializers.IntegerField(read_only=True)
    average_rating = serializers.FloatField(read_only=True)

    locations = BusinessLocationDiscoverySerializer(
        many=True,
        read_only=True,
    )

    features = serializers.SlugRelatedField(
        many=True,
        read_only=True,
        slug_field="name",
    )

    cover_image = serializers.SerializerMethodField()
    listed_by_admin = serializers.SerializerMethodField()

    class Meta:
        model = Business
        fields = [
            "id",
            "name",
            "business_type",
            "price_range",
            "phone_number",
            "email",
            "description",
            "features",
            "locations",
            "created_at",
            "review_count",
            "average_rating",
            "cover_image",
            "listed_by_admin",
        ]

    def get_cover_image(self, obj):
        return cover_image_url(obj)

    def get_listed_by_admin(self, obj):
        return obj.owner_id is None


class BusinessDetailSerializer(BusinessDiscoverySerializer):
    operating_hours = BusinessOperatingHoursDiscoverySerializer(
        many=True,
        read_only=True,
    )

    images = BusinessImagePublicSerializer(many=True, read_only=True)

    class Meta(BusinessDiscoverySerializer.Meta):
        fields = BusinessDiscoverySerializer.Meta.fields + [
            "operating_hours",
            "images",
        ]
