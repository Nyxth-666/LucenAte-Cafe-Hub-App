from django.db import models


class MenuItem(models.Model):
    class Category(models.TextChoices):
        # The order here is the order menus are shown in.
        COFFEE = "COFFEE", "Coffee"
        NON_COFFEE = "NON_COFFEE", "Non-Coffee"
        TEA = "TEA", "Tea"
        BEVERAGES = "BEVERAGES", "Beverages"
        MEAL = "MEAL", "Meals"
        FOOD = "FOOD", "Food"
        SNACKS = "SNACKS", "Snacks"
        PASTRIES = "PASTRIES", "Pastries & Bread"
        DESSERTS = "DESSERTS", "Desserts"
        OTHERS = "OTHERS", "Others"

    business = models.ForeignKey(
        "businesses.Business",
        on_delete=models.CASCADE,
        related_name="menu_items",
    )

    name = models.CharField(max_length=150)
    description = models.TextField(blank=True)
    category = models.CharField(
        max_length=20,
        choices=Category.choices,
        default=Category.OTHERS,
    )

    # With sizes, this is the LOWEST size price ("from \u20b155").
    price = models.DecimalField(
        max_digits=10,
        decimal_places=2,
    )

    # Old local-disk upload. Kept so existing data isn't touched, but unused:
    # photos now live on Cloudinary (image_url below).
    image = models.ImageField(
        upload_to="menu_items/",
        blank=True,
        null=True,
    )

    # The product photo on Cloudinary.
    image_url = models.URLField(max_length=500, blank=True, default="")
    image_public_id = models.CharField(max_length=255, blank=True, default="")

    is_available = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["category", "name"]

    def __str__(self):
        return f"{self.name} - {self.business.name}"


class MenuItemSize(models.Model):
    """One size/variant of a menu item and its price (Small 55, Large 105)."""

    item = models.ForeignKey(
        MenuItem,
        on_delete=models.CASCADE,
        related_name="sizes",
    )

    label = models.CharField(max_length=40)
    price = models.DecimalField(max_digits=10, decimal_places=2)

    class Meta:
        ordering = ["price", "id"]
        constraints = [
            models.UniqueConstraint(
                fields=["item", "label"],
                name="unique_menu_item_size_label",
            )
        ]

    def __str__(self):
        return f"{self.item.name} ({self.label})"
