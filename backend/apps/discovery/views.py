from django.db.models import Count, F, Q
from django.utils import timezone
from rest_framework import generics
from rest_framework.pagination import PageNumberPagination
from rest_framework.permissions import AllowAny

from apps.businesses.annotations import average_rating
from apps.businesses.models import Business

from .serializers import (
    BusinessDetailSerializer,
    BusinessDiscoverySerializer,
)


class DiscoveryPagination(PageNumberPagination):
    """Lets the frontend ask for ?page_size=N (e.g. 3 for the home preview,
    100 for the map). Without this, DRF ignores page_size."""

    page_size = 12
    page_size_query_param = "page_size"
    max_page_size = 100


def split_values(raw, upper=False):
    """'a, b,,c' -> ['a', 'b', 'c']"""
    values = [item.strip() for item in raw.split(",") if item.strip()]
    return [item.upper() for item in values] if upper else values


def public_businesses():
    """Approved businesses with their review count and average rating."""
    return Business.objects.filter(
        status=Business.Status.APPROVED
    ).annotate(
        review_count=Count("reviews", distinct=True),
        average_rating=average_rating(),
    )


class BusinessDiscoveryView(generics.ListAPIView):
    """
    GET /api/discovery/businesses/

    ?search=       name, description, street, barangay, feature or menu item
    ?business_type=CAFE or CAFE,BAKERY      (comma-separated = any of)
    ?price_range=₱ or ₱,₱₱                  (comma-separated = any of)
    ?barangay=
    ?features=Wi-Fi,Pet-friendly            (must have ALL of them)
    ?min_rating=4                           average rating of 4 or more
    ?open_now=true                          open right now (Lucena time)
    ?hidden_gems=true   places with 5 or fewer reviews
    ?ordering=recommended | name | newest | rating | reviews
    ?page=  ?page_size= (max 100)
    """

    serializer_class = BusinessDiscoverySerializer
    permission_classes = [AllowAny]
    pagination_class = DiscoveryPagination

    ORDERINGS = {
        # Best rated first, then the most reviewed, then A-Z. Unrated last.
        "recommended": (
            F("average_rating").desc(nulls_last=True),
            "-review_count",
            "name",
        ),
        "name": ("name",),
        "newest": ("-created_at", "name"),
        "rating": (F("average_rating").desc(nulls_last=True), "name"),
        "reviews": ("-review_count", "name"),
    }

    def get_queryset(self):
        queryset = public_businesses().prefetch_related(
            "features",
            "locations",
            "images",
        )

        params = self.request.query_params

        search = params.get("search", "").strip()
        business_type = params.get("business_type")
        price_range = params.get("price_range")
        barangay = params.get("barangay")
        hidden_gems = params.get("hidden_gems")

        if search:
            queryset = queryset.filter(
                Q(name__icontains=search)
                | Q(description__icontains=search)
                | Q(locations__barangay__icontains=search)
                | Q(locations__street_address__icontains=search)
                | Q(features__name__icontains=search)
                | Q(
                    menu_items__name__icontains=search,
                    menu_items__is_available=True,
                )
            )

        if business_type:
            queryset = queryset.filter(
                business_type__in=split_values(business_type, upper=True)
            )

        if price_range:
            queryset = queryset.filter(
                price_range__in=split_values(price_range)
            )

        # One filter() per feature, so a place needs every feature asked for.
        for feature in split_values(params.get("features", "")):
            queryset = queryset.filter(features__name__iexact=feature)

        min_rating = params.get("min_rating")
        if min_rating:
            try:
                queryset = queryset.filter(
                    average_rating__gte=float(min_rating)
                )
            except ValueError:
                pass  # ignore a malformed value instead of erroring

        if params.get("open_now") == "true":
            now = timezone.localtime()
            queryset = queryset.filter(
                operating_hours__day=now.weekday(),  # Monday = 0, like the DB
                operating_hours__is_closed=False,
                operating_hours__opening__lte=now.time(),
                operating_hours__closing__gte=now.time(),
            )

        if barangay:
            queryset = queryset.filter(
                locations__barangay__icontains=barangay
            )

        if hidden_gems == "true":
            return (
                queryset
                .filter(review_count__lte=5)
                .order_by("review_count", "-created_at")
                .distinct()
            )

        ordering = self.ORDERINGS.get(
            params.get("ordering", ""),
            self.ORDERINGS["name"],
        )

        return queryset.order_by(*ordering).distinct()


class BusinessDetailView(generics.RetrieveAPIView):
    serializer_class = BusinessDetailSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        return public_businesses().prefetch_related(
            "features",
            "locations",
            "operating_hours",
            "images",
        )
