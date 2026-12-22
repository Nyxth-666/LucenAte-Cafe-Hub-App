from django.db import transaction
from rest_framework import serializers

from .models import MenuItem, MenuItemSize

MAX_SIZES = 6


class MenuItemSizeSerializer(serializers.ModelSerializer):
    class Meta:
        model = MenuItemSize
        fields = ["id", "label", "price"]
        read_only_fields = ["id"]

    def validate_label(self, value):
        value = value.strip()

        if not value:
            raise serializers.ValidationError("Give each size a name.")

        return value

    def validate_price(self, value):
        if value < 0:
            raise serializers.ValidationError("Price cannot be negative.")

        return value


class MenuItemSerializer(serializers.ModelSerializer):
    business_name = serializers.CharField(
        source="business.name",
        read_only=True,
    )

    # Optional sizes, e.g. [{"label": "Small", "price": "55"}, ...].
    # When present, `price` becomes the lowest of them.
    sizes = MenuItemSizeSerializer(many=True, required=False)

    # Optional only because sizes can supply it (checked in validate()).
    price = serializers.DecimalField(
        max_digits=10,
        decimal_places=2,
        required=False,
    )

    class Meta:
        model = MenuItem
        fields = [
            "id",
            "business",
            "business_name",
            "name",
            "description",
            "category",
            "price",
            "sizes",
            "image_url",
            "image_public_id",
            "is_available",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "business",
            "business_name",
            "created_at",
            "updated_at",
        ]

    def validate_price(self, value):
        if value < 0:
            raise serializers.ValidationError("Price cannot be negative.")

        return value

    def validate_sizes(self, sizes):
        if len(sizes) > MAX_SIZES:
            raise serializers.ValidationError(
                f"An item can have up to {MAX_SIZES} sizes."
            )

        labels = [size["label"].lower() for size in sizes]
        if len(labels) != len(set(labels)):
            raise serializers.ValidationError("Each size needs a different name.")

        return sizes

    def validate(self, attrs):
        sizes = attrs.get("sizes")

        if sizes:
            # "From" price: the cheapest size.
            attrs["price"] = min(size["price"] for size in sizes)
        elif self.instance is None and attrs.get("price") is None:
            raise serializers.ValidationError(
                {"price": "Enter a price, or add sizes."}
            )

        # A photo is a pair: its address and its Cloudinary id (or neither).
        if "image_url" in attrs or "image_public_id" in attrs:
            url = attrs.get("image_url", "")
            public_id = attrs.get("image_public_id", "")

            if bool(url) != bool(public_id):
                raise serializers.ValidationError(
                    {"image_url": "Send the photo\u2019s url and public_id together."}
                )

        return attrs

    @transaction.atomic
    def create(self, validated_data):
        sizes = validated_data.pop("sizes", [])

        item = MenuItem.objects.create(**validated_data)

        MenuItemSize.objects.bulk_create(
            [MenuItemSize(item=item, **size) for size in sizes]
        )

        return item

    @transaction.atomic
    def update(self, instance, validated_data):
        sizes = validated_data.pop("sizes", None)

        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()

        # Sending `sizes` replaces them all; leaving it out keeps them.
        if sizes is not None:
            instance.sizes.all().delete()
            MenuItemSize.objects.bulk_create(
                [MenuItemSize(item=instance, **size) for size in sizes]
            )

        return instance
