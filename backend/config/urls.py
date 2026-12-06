from django.contrib import admin
from django.http import JsonResponse
from django.urls import path, include
from drf_spectacular.views import (
    SpectacularAPIView,
    SpectacularSwaggerView,
)


def health(request):
    """Cheap check for hosting platforms and uptime monitors."""
    return JsonResponse({"status": "ok"})


urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/health/", health, name="health"),

    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path(
        "api/docs/",
        SpectacularSwaggerView.as_view(url_name="schema"),
        name="docs",
    ),

    path("api/accounts/", include("apps.accounts.urls")),
    path("api/businesses/", include("apps.businesses.urls")),
    path("api/discovery/", include("apps.discovery.urls")),
    path("api/favorites/", include("apps.favorites.urls")),
    path("api/reviews/", include("apps.reviews.urls")),
    path("api/menus/", include("apps.menus.urls")),
    path("api/visits/", include("apps.visits.urls")),
    path("api/notifications/", include("apps.notifications.urls")),
]
