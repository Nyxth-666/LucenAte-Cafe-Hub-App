from django.db import models
from django.conf import settings
from django.core.validators import FileExtensionValidator
from django.core.exceptions import ValidationError

class BusinessFeature(models.Model):
    name = models.CharField(max_length=100, unique=True)

    def __str__(self):
        return self.name

class Business(models.Model):

    class BusinessType(models.TextChoices):
        COFFEE_SHOP = "COFFEE_SHOP", "Coffee Shop"
        CAFE = "CAFE", "Café"
        RESTAURANT = "RESTAURANT", "Restaurant"
        BAKERY = "BAKERY", "Bakery"
        DESSERT = "DESSERT", "Dessert"
        FAST_FOOD = "FAST_FOOD", "Fast Food"
        TEA_SHOP = "TEA_SHOP", "Tea Shop"

    class PriceRange(models.TextChoices):
        BUDGET = "₱", "₱"
        MODERATE = "₱₱", "₱₱"
        EXPENSIVE = "₱₱₱", "₱₱₱"

    class Status(models.TextChoices):
        PENDING = "PENDING", "Pending"
        APPROVED = "APPROVED", "Approved"
        REJECTED = "REJECTED", "Rejected"
        SUSPENDED = "SUSPENDED", "Suspended"

    # No owner = a listing created and managed by LucenAte admins.
    # (If an owner's account is deleted the listing stays, as admin-managed.)
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        related_name="businesses",
        null=True,
        blank=True,
    )

    name = models.CharField(max_length=150)

    business_type = models.CharField(
        max_length=20,
        choices=BusinessType.choices,
    )

    price_range = models.CharField(
        max_length=10,
        choices=PriceRange.choices,
    )

    # Required when an owner registers (enforced in the serializers), but
    # optional for admin-created listings, which often have no contact info.
    phone_number = models.CharField(max_length=20, blank=True)
    email = models.EmailField(blank=True)

    description = models.TextField()

    status = models.CharField(
        max_length=10,
        choices=Status.choices,
        default=Status.PENDING,
    )

    # Why an admin rejected or suspended the listing (shown to the owner).
    status_reason = models.TextField(blank=True, default="")

    # When an admin last approved / rejected / suspended it.
    reviewed_at = models.DateTimeField(null=True, blank=True)

    features = models.ManyToManyField(
        BusinessFeature,
        blank=True,
        related_name="businesses",
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.name

class BusinessOperatingHours(models.Model):

    class DayOfWeek(models.IntegerChoices):
        MONDAY = 0, "Monday"
        TUESDAY = 1, "Tuesday"
        WEDNESDAY = 2, "Wednesday"
        THURSDAY = 3, "Thursday"
        FRIDAY = 4, "Friday"
        SATURDAY = 5, "Saturday"
        SUNDAY = 6, "Sunday"

    business = models.ForeignKey(
        Business,
        on_delete=models.CASCADE,
        related_name="operating_hours",
    )

    day = models.IntegerField(choices=DayOfWeek.choices)

    opening = models.TimeField(null=True, blank=True)
    closing = models.TimeField(null=True, blank=True)

    is_closed = models.BooleanField(default=False)

    class Meta:
        ordering = ["day"]
        constraints = [
            models.UniqueConstraint(
                fields=["business", "day"],
                name="unique_business_operating_day",
            )
        ]

    def __str__(self):
        return f"{self.business.name} - {self.get_day_display()}"

def validate_file_size(file):
    max_size = 5 * 1024 * 1024

    if file.size > max_size:
        raise ValidationError("File size cannot exceed 5 MB.")

class BusinessDocument(models.Model):

    business = models.ForeignKey(
        Business,
        on_delete=models.CASCADE,
        related_name="documents",
    )

    document = models.FileField(
        upload_to="business_documents/",
        validators=[
            FileExtensionValidator(
                allowed_extensions=["pdf", "jpg", "jpeg", "png"]
            ),
            validate_file_size,
        ],
    )

    uploaded_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.business.name} - Verification Document"


class BusinessImage(models.Model):
    """A photo stored on Cloudinary. We only keep its address, not the file."""

    business = models.ForeignKey(
        Business,
        on_delete=models.CASCADE,
        related_name="images",
    )

    url = models.URLField(max_length=500)
    public_id = models.CharField(max_length=255)
    is_cover = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-is_cover", "created_at", "id"]

    def __str__(self):
        return f"{self.business.name} - photo {self.pk}"
