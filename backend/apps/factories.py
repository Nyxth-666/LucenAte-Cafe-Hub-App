"""Small helpers for building test data. Used only by the test suites."""

from datetime import time

from django.contrib.auth import get_user_model

from apps.businesses.models import Business, BusinessOperatingHours
from apps.locations.models import BusinessLocation

User = get_user_model()

PASSWORD = "Str0ng!Pass"


def make_user(email="user@example.com", role=None, first_name="Test", last_name="User"):
    return User.objects.create_user(
        username=email,
        email=email,
        password=PASSWORD,
        first_name=first_name,
        last_name=last_name,
        role=role or User.Role.USER,
    )


def make_owner(email="owner@example.com"):
    return make_user(email, role=User.Role.BUSINESS_OWNER, first_name="Joey", last_name="Joe")


def make_admin(email="admin@example.com"):
    return make_user(email, role=User.Role.ADMIN, first_name="Ada", last_name="Min")


def make_business(
    owner,
    name="Daily Joe",
    status=Business.Status.APPROVED,
    business_type=Business.BusinessType.CAFE,
    price_range=Business.PriceRange.MODERATE,
    barangay="Cotta",
    latitude=None,
    longitude=None,
    description="A cozy café in Lucena City.",
):
    business = Business.objects.create(
        owner=owner,
        name=name,
        business_type=business_type,
        price_range=price_range,
        phone_number="09171234567",
        email="shop@example.com",
        description=description,
        status=status,
    )

    BusinessLocation.objects.create(
        business=business,
        street_address="123 Example Street",
        barangay=barangay,
        latitude=latitude,
        longitude=longitude,
    )

    return business


def open_all_week(business, opening=time.min, closing=time.max):
    """Open every day, all day. Handy for 'open now' tests."""
    for day in range(7):
        BusinessOperatingHours.objects.create(
            business=business,
            day=day,
            opening=opening,
            closing=closing,
            is_closed=False,
        )
