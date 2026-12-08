from rest_framework import serializers

from apps.businesses.presentation import cover_image_url, first_barangay

from .models import Review


class ReviewSerializer(serializers.ModelSerializer):
    username = serializers.CharField(
        source="user.username",
        read_only=True,
    )

    reviewer_name = serializers.SerializerMethodField()

    class Meta:
        model = Review
        fields = [
            "id",
            "user",
            "username",
            "reviewer_name",
            "business",
            "rating",
            "comment",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "user",
            "username",
            "reviewer_name",
            "business",
            "created_at",
            "updated_at",
        ]

    def get_reviewer_name(self, obj):
        # "Juan D." - friendlier (and more private) than the generated username.
        first = (obj.user.first_name or "").strip()
        last = (obj.user.last_name or "").strip()
        if not first:
            return "LucenAte user"
        return f"{first} {last[0]}." if last else first

    def validate_rating(self, value):
        if not 1 <= value <= 5:
            raise serializers.ValidationError("Rating must be between 1 and 5.")

        return value


class MyReviewSerializer(ReviewSerializer):
    """A review plus enough about its business to show it in a profile."""

    business_name = serializers.CharField(source="business.name", read_only=True)
    business_type = serializers.CharField(source="business.business_type", read_only=True)
    barangay = serializers.SerializerMethodField()
    cover_image = serializers.SerializerMethodField()

    class Meta(ReviewSerializer.Meta):
        fields = ReviewSerializer.Meta.fields + [
            "business_name",
            "business_type",
            "barangay",
            "cover_image",
        ]
        read_only_fields = ReviewSerializer.Meta.read_only_fields + [
            "business_name",
            "business_type",
            "barangay",
            "cover_image",
        ]

    def get_barangay(self, obj):
        return first_barangay(obj.business)

    def get_cover_image(self, obj):
        return cover_image_url(obj.business)
