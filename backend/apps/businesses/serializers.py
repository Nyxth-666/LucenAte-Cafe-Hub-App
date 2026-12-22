import re

from django.db import transaction
from django.utils import timezone
from rest_framework import serializers

from apps.locations.models import BusinessLocation
from apps.locations.serializers import BusinessLocationSerializer

from .models import (
    Business,
    BusinessDocument,
    BusinessFeature,
    BusinessImage,
    BusinessOperatingHours,
)


def validate_phone(value):
    value = value.strip()
    digits = re.sub(r"\D", "", value)

    if not re.fullmatch(r"[\d\s()+-]+", value) or not 7 <= len(digits) <= 13:
        raise serializers.ValidationError("Enter a valid contact number.")

    return value


class BusinessFeatureSerializer(serializers.ModelSerializer):
    class Meta:
        model = BusinessFeature
        fields = ["id", "name"]


class BusinessOperatingHoursSerializer(serializers.ModelSerializer):

    class Meta:
        model = BusinessOperatingHours
        fields = [
            "day",
            "opening",
            "closing",
            "is_closed",
        ]

    def validate(self, attrs):
        is_closed = attrs.get("is_closed", False)
        opening = attrs.get("opening")
        closing = attrs.get("closing")

        if not is_closed:
            if not opening or not closing:
                raise serializers.ValidationError(
                    "Opening and closing times are required for open days."
                )

            if opening >= closing:
                raise serializers.ValidationError(
                    "Closing time must be later than opening time."
                )

        return attrs


def _check_unique_days(value):
    days = [item["day"] for item in value]

    if len(days) != len(set(days)):
        raise serializers.ValidationError(
            "Each day can only have one operating-hours entry."
        )

    return value


class BusinessSerializer(serializers.ModelSerializer):
    """Used inside owner registration (nested)."""

    features = serializers.PrimaryKeyRelatedField(
        many=True,
        queryset=BusinessFeature.objects.all(),
        required=False,
    )

    operating_hours = BusinessOperatingHoursSerializer(
        many=True,
        required=False,
    )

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
            "operating_hours",
            "status",
            "created_at",
        ]
        read_only_fields = [
            "id",
            "status",
            "created_at",
        ]
        # The model allows blank (for admin-made listings) but owners must
        # still give contact details when they register.
        extra_kwargs = {
            "phone_number": {"required": True, "allow_blank": False},
            "email": {"required": True, "allow_blank": False},
        }

    def validate_phone_number(self, value):
        return validate_phone(value)

    def validate_operating_hours(self, value):
        return _check_unique_days(value)

    def create(self, validated_data):
        operating_hours_data = validated_data.pop("operating_hours", [])

        features_data = validated_data.pop("features", [])

        business = Business.objects.create(**validated_data)

        business.features.set(features_data)

        for hours in operating_hours_data:
            BusinessOperatingHours.objects.create(
                business=business,
                **hours,
            )

        return business


class BusinessDocumentSerializer(serializers.ModelSerializer):

    class Meta:
        model = BusinessDocument
        fields = [
            "id",
            "document",
            "uploaded_at",
        ]
        read_only_fields = [
            "id",
            "uploaded_at",
        ]
        # Documents are private: never hand out a file URL.
        extra_kwargs = {"document": {"write_only": True}}


class BusinessDocumentReviewSerializer(serializers.ModelSerializer):
    """A document as listed to owners/admins: name only, no file URL."""

    document_name = serializers.SerializerMethodField()

    class Meta:
        model = BusinessDocument
        fields = [
            "id",
            "document_name",
            "uploaded_at",
        ]

    def get_document_name(self, obj):
        return obj.document.name.split("/")[-1]


class BusinessImageSerializer(serializers.ModelSerializer):
    """url + public_id are sent by the browser after it uploaded to Cloudinary
    (the view checks they really belong to this business)."""

    class Meta:
        model = BusinessImage
        fields = ["id", "url", "public_id", "is_cover", "created_at"]
        read_only_fields = ["id", "is_cover", "created_at"]


class BusinessApplicationReviewSerializer(serializers.ModelSerializer):
    """What an admin sees when reviewing a business."""

    locations = BusinessLocationSerializer(many=True, read_only=True)
    operating_hours = BusinessOperatingHoursSerializer(
        many=True,
        read_only=True,
    )
    documents = BusinessDocumentReviewSerializer(
        many=True,
        read_only=True,
    )
    images = BusinessImageSerializer(many=True, read_only=True)

    class Meta:
        model = Business
        fields = [
            "id",
            "owner",
            "name",
            "business_type",
            "price_range",
            "phone_number",
            "email",
            "description",
            "features",
            "locations",
            "operating_hours",
            "documents",
            "images",
            "status",
            "status_reason",
            "reviewed_at",
            "created_at",
            "updated_at",
        ]
        read_only_fields = fields

    def to_representation(self, instance):
        data = super().to_representation(instance)

        owner = instance.owner

        # None = an admin-managed listing (no owner account).
        data["owner"] = (
            None
            if owner is None
            else {
                "first_name": owner.first_name,
                "last_name": owner.last_name,
                "email": owner.email,
            }
        )
        data["listed_by_admin"] = owner is None

        # `.all()` uses the prefetched features: no extra query per business.
        features = list(instance.features.all())
        data["features"] = [feature.name for feature in features]
        data["feature_ids"] = [feature.id for feature in features]

        return data


class OwnerBusinessSerializer(serializers.ModelSerializer):
    """
    What a business owner sees and can edit about their own business.

    Read:  locations, operating_hours, documents, stats, review decision.
    Write (PATCH): name, type, price, phone, email, description,
                   features (ids), operating_hours, location (object).
    """

    features = serializers.PrimaryKeyRelatedField(
        many=True,
        queryset=BusinessFeature.objects.all(),
        required=False,
    )

    operating_hours = BusinessOperatingHoursSerializer(
        many=True,
        required=False,
    )

    locations = BusinessLocationSerializer(many=True, read_only=True)
    location = BusinessLocationSerializer(write_only=True, required=False)

    documents = BusinessDocumentReviewSerializer(many=True, read_only=True)
    images = BusinessImageSerializer(many=True, read_only=True)

    # Annotated in the view (see owner_businesses)
    review_count = serializers.IntegerField(read_only=True)
    average_rating = serializers.FloatField(read_only=True)
    menu_item_count = serializers.IntegerField(read_only=True)
    favorite_count = serializers.IntegerField(read_only=True)
    visit_count = serializers.IntegerField(read_only=True)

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
            "status",
            "status_reason",
            "reviewed_at",
            "features",
            "operating_hours",
            "locations",
            "location",
            "documents",
            "images",
            "review_count",
            "average_rating",
            "menu_item_count",
            "favorite_count",
            "visit_count",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "status",
            "status_reason",
            "reviewed_at",
            "created_at",
            "updated_at",
        ]
        extra_kwargs = {
            "phone_number": {"required": True, "allow_blank": False},
            "email": {"required": True, "allow_blank": False},
        }

    def validate_phone_number(self, value):
        return validate_phone(value)

    def validate_operating_hours(self, value):
        return _check_unique_days(value)

    @transaction.atomic
    def update(self, instance, validated_data):
        hours = validated_data.pop("operating_hours", None)
        features = validated_data.pop("features", None)
        location = validated_data.pop("location", None)

        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()

        if features is not None:
            instance.features.set(features)

        if hours is not None:
            instance.operating_hours.all().delete()
            BusinessOperatingHours.objects.bulk_create(
                [
                    BusinessOperatingHours(business=instance, **item)
                    for item in hours
                ]
            )

        if location is not None:
            current = instance.locations.first()
            if current:
                for attr, value in location.items():
                    setattr(current, attr, value)
                current.save()
            else:
                BusinessLocation.objects.create(
                    business=instance, **location
                )

        return instance


class AdminBusinessWriteSerializer(OwnerBusinessSerializer):
    """
    Lets an administrator create or edit a business directly.

    - POST creates an ADMIN-MANAGED listing: no owner account, no
      verification document, and it goes live immediately.
    - PATCH edits any business (admin-managed or owned) with the same
      fields and rules owners get; status can't be changed here.
    """

    # Required when creating (a PATCH may leave it out).
    location = BusinessLocationSerializer(write_only=True)

    class Meta(OwnerBusinessSerializer.Meta):
        fields = [
            "id",
            "name",
            "business_type",
            "price_range",
            "phone_number",
            "email",
            "description",
            "features",
            "operating_hours",
            "location",
        ]
        # Admin-made listings often have no phone or email. Blank is fine.
        extra_kwargs = {
            "phone_number": {"required": False, "allow_blank": True},
            "email": {"required": False, "allow_blank": True},
        }

    def validate_phone_number(self, value):
        # Blank is allowed here, but anything typed must still look like a number.
        return validate_phone(value) if value.strip() else ""

    @transaction.atomic
    def create(self, validated_data):
        hours = validated_data.pop("operating_hours", [])
        features = validated_data.pop("features", [])
        location = validated_data.pop("location")

        business = Business.objects.create(
            owner=None,
            status=Business.Status.APPROVED,
            reviewed_at=timezone.now(),
            **validated_data,
        )

        business.features.set(features)

        BusinessOperatingHours.objects.bulk_create(
            [BusinessOperatingHours(business=business, **item) for item in hours]
        )

        BusinessLocation.objects.create(business=business, **location)

        return business
