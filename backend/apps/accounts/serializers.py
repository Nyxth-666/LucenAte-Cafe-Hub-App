from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.utils.text import slugify
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from uuid import uuid4

from django.db import transaction
from apps.businesses.serializers import BusinessSerializer
from apps.locations.serializers import BusinessLocationSerializer

User = get_user_model()


class BusinessOwnerRegistrationSerializer(serializers.ModelSerializer):
    password = serializers.CharField(
        write_only=True,
        validators=[validate_password],
    )

    business = BusinessSerializer(write_only=True)
    location = BusinessLocationSerializer(write_only=True)

    class Meta:
        model = User
        fields = [
            "first_name",
            "last_name",
            "email",
            "password",
            "business",
            "location",
        ]
        extra_kwargs = {
            "email": {"required": True, "allow_blank": False},
            "first_name": {"required": True, "allow_blank": False},
            "last_name": {"required": True, "allow_blank": False},
        }

    def validate_email(self, value):
        email = value.strip().lower()

        if User.objects.filter(email__iexact=email).exists():
            raise serializers.ValidationError(
                "An account with this email already exists."
            )

        return email

    @transaction.atomic
    def create(self, validated_data):
        business_data = validated_data.pop("business")
        location_data = validated_data.pop("location")

        email = validated_data["email"]

        username_base = slugify(email.split("@")[0])[:130] or "user"
        username = f"{username_base}_{uuid4().hex[:8]}"

        user = User.objects.create_user(
            username=username,
            email=email,
            password=validated_data["password"],
            first_name=validated_data["first_name"],
            last_name=validated_data["last_name"],
            role=User.Role.BUSINESS_OWNER,
        )

        business = BusinessSerializer().create(
            {
                **business_data,
                "owner": user,
            }
        )

        location_data["business"] = business
        location = BusinessLocationSerializer().create(location_data)

        return user

    def to_representation(self, instance):
        # The frontend needs the new business id to upload the
        # verification document right after registration.
        data = super().to_representation(instance)
        business = instance.businesses.order_by("-id").first()
        data["business_id"] = business.id if business else None
        return data


class UserRegistrationSerializer(serializers.ModelSerializer):
    password = serializers.CharField(
        write_only=True,
        validators=[validate_password],
    )

    class Meta:
        model = User
        fields = [
            "first_name",
            "last_name",
            "email",
            "password",
        ]
        extra_kwargs = {
            "email": {"required": True, "allow_blank": False},
            "first_name": {"required": True, "allow_blank": False},
            "last_name": {"required": True, "allow_blank": False},
        }

    def validate_email(self, value):
        email = value.strip().lower()

        if User.objects.filter(email__iexact=email).exists():
            raise serializers.ValidationError(
                "An account with this email already exists."
            )

        return email

    def create(self, validated_data):
        email = validated_data["email"]

        username_base = slugify(email.split("@")[0])[:130] or "user"
        username = f"{username_base}_{uuid4().hex[:8]}"

        user = User.objects.create_user(
            username=username,
            email=email,
            password=validated_data["password"],
            first_name=validated_data["first_name"],
            last_name=validated_data["last_name"],
            role=User.Role.USER,
        )

        return user


class UserSerializer(serializers.ModelSerializer):
    """Public-to-self representation of the logged-in user."""

    is_admin = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "id",
            "email",
            "first_name",
            "last_name",
            "role",
            "is_admin",
            "date_joined",
        ]
        read_only_fields = ["id", "email", "role", "is_admin", "date_joined"]

    def get_is_admin(self, obj):
        return bool(obj.is_staff or obj.role == User.Role.ADMIN)


class EmailTokenObtainPairSerializer(TokenObtainPairSerializer):
    """
    Log in with an email address instead of the auto-generated username.

    Request body:  {"email": "...", "password": "..."}
    (A username is also accepted in the "email" field so superusers
    created with `createsuperuser` can still sign in.)

    Response: {"access": "...", "refresh": "...", "user": {...}}
    """

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields["email"] = serializers.CharField(write_only=True)
        self.fields[self.username_field].required = False

    def validate(self, attrs):
        identifier = (attrs.get("email") or "").strip()

        user = (
            User.objects.filter(email__iexact=identifier).first()
            or User.objects.filter(username__iexact=identifier).first()
        )

        # Unknown identifier -> pass it through so authentication fails
        # with the standard "No active account found" error.
        attrs[self.username_field] = (
            user.get_username() if user else identifier
        )

        data = super().validate(attrs)
        data["user"] = UserSerializer(self.user).data
        return data
