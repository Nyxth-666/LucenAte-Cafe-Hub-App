from django.db.models import Avg, FloatField, OuterRef, Subquery

from apps.reviews.models import Review


def average_rating():
    """
    Average review rating as a subquery.

    A subquery (instead of Avg across joins) means the average can't be
    skewed when a query also joins locations, features, menu items, etc.
    """
    return Subquery(
        Review.objects.filter(business=OuterRef("pk"))
        .order_by()
        .values("business")
        .annotate(avg=Avg("rating"))
        .values("avg"),
        output_field=FloatField(),
    )
