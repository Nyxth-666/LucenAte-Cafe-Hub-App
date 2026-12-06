from rest_framework import serializers
from .models import BusinessLocation

class BusinessLocationSerializer(serializers.ModelSerializer):

    class Meta:
        model = BusinessLocation
        fields = [
            "id",
            "street_address",
            "barangay",
            "city",
            "province",
            "latitude",
            "longitude",
        ]
        read_only_fields = ["id"]

    def validate(self, attrs):
        latitude = attrs.get("latitude")
        longitude = attrs.get("longitude")

        if (latitude is None) != (longitude is None):
            raise serializers.ValidationError(
                "Latitude and longitude must both be provided."
            )

        if latitude is not None and not 13.7 <= latitude <= 14.2:
            raise serializers.ValidationError(
                "The map pin must be inside Lucena City."
            )

        if longitude is not None and not 121.4 <= longitude <= 121.9:
            raise serializers.ValidationError(
                "The map pin must be inside Lucena City."
            )

        return attrs
