from django.contrib import admin
from django.utils import timezone

from . import services
from .models import (
    Business,
    BusinessDocument,
    BusinessFeature,
    BusinessOperatingHours,
)

@admin.register(Business)
class BusinessAdmin(admin.ModelAdmin):

    list_display = (
        "name",
        "owner",
        "business_type",
        "price_range",
        "phone_number",
        "email",
        "status",
        "display_features",
        "created_at",
        "updated_at",
    )

    search_fields = (
        "name",
        "owner__username",
        "owner__email",
    )

    list_filter = (
        "business_type",
        "price_range",
        "status",
    )

    readonly_fields = ("reviewed_at",)

    def save_model(self, request, obj, form, change):
        """Changing the status here behaves like the admin API: the owner
        gets a notification and the review date is recorded."""
        status_changed = change and "status" in form.changed_data

        if status_changed:
            obj.reviewed_at = (
                None
                if obj.status == Business.Status.PENDING
                else timezone.now()
            )

        super().save_model(request, obj, form, change)

        if status_changed:
            services.announce_status(obj)

    @admin.display(description="Features")
    def display_features(self, obj):
        return ", ".join(
            feature.name for feature in obj.features.all()
        )


@admin.register(BusinessDocument)
class BusinessDocumentAdmin(admin.ModelAdmin):

    list_display = (
        "business",
        "document",
        "uploaded_at",
    )

    search_fields = (
        "business__name",
    )

@admin.register(BusinessFeature)
class BusinessFeatureAdmin(admin.ModelAdmin):

    list_display = ("name",)

    search_fields = ("name",)

    ordering = ("name",)

@admin.register(BusinessOperatingHours)
class BusinessOperatingHoursAdmin(admin.ModelAdmin):

    list_display = (
        "business",
        "day",
        "opening",
        "closing",
        "is_closed",
    )

    search_fields = (
        "business__name",
    )

    list_filter = (
        "day",
        "is_closed",
    )

    ordering = (
        "business",
        "day",
    )
