from rest_framework.test import APITestCase

from apps.factories import make_business, make_owner, make_user
from apps.reviews.models import Review

URL = "/api/discovery/businesses/"


class RecommendedOrderingTests(APITestCase):
    def setUp(self):
        owner = make_owner()
        self.a = make_business(owner, name="A Cafe")
        self.b = make_business(owner, name="B Cafe")
        self.c = make_business(owner, name="C Cafe")
        self.zed = make_business(owner, name="Zed Unrated")
        self.alpha = make_business(owner, name="Alpha Unrated")

        def review(business, rating, n):
            Review.objects.create(
                user=make_user(f"u{business.id}-{n}@example.com"),
                business=business, rating=rating, comment="ok",
            )

        review(self.a, 4, 1)          # 4.0 from 1 review
        review(self.b, 5, 1)          # 5.0
        review(self.c, 4, 1)          # 4.0 from 2 reviews
        review(self.c, 4, 2)

    def names(self, **params):
        return [b["name"] for b in self.client.get(URL, params).data["results"]]

    def test_recommended_is_best_rated_then_most_reviewed_then_unrated_a_to_z(self):
        self.assertEqual(
            self.names(ordering="recommended"),
            ["B Cafe", "C Cafe", "A Cafe", "Alpha Unrated", "Zed Unrated"],
        )

    def test_without_an_ordering_it_is_still_alphabetical(self):
        self.assertEqual(
            self.names(),
            ["A Cafe", "Alpha Unrated", "B Cafe", "C Cafe", "Zed Unrated"],
        )

    def test_the_other_orderings_are_unaffected(self):
        self.assertEqual(self.names(ordering="rating")[0], "B Cafe")
        self.assertEqual(self.names(ordering="reviews")[0], "C Cafe")
