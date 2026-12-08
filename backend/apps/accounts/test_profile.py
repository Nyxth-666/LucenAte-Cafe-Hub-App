"""What the user profile page needs: favorites, check-ins, my reviews."""

from rest_framework.test import APITestCase

from apps.businesses.models import BusinessImage
from apps.factories import make_business, make_owner, make_user
from apps.favorites.models import Favorite
from apps.reviews.models import Review
from apps.visits.models import Visit


class ProfileDataTests(APITestCase):
    def setUp(self):
        self.owner = make_owner()
        self.fan = make_user("fan@example.com")
        self.cafe = make_business(self.owner, name="Daily Joe", barangay="Cotta")
        self.bakery = make_business(self.owner, name="Pandesal Corner", barangay="Barra")
        BusinessImage.objects.create(
            business=self.cafe, url="https://res.cloudinary.com/d/a.jpg",
            public_id="lucenate/businesses/1/a", is_cover=True,
        )
        self.client.force_authenticate(self.fan)

    def test_me_includes_member_since(self):
        response = self.client.get("/api/accounts/me/")

        self.assertIn("date_joined", response.data)

    def test_favorites_carry_what_a_card_needs(self):
        Favorite.objects.create(user=self.fan, business=self.cafe)
        Favorite.objects.create(user=self.fan, business=self.bakery)

        response = self.client.get("/api/favorites/")

        items = {f["business_name"]: f for f in response.data["results"]}
        self.assertEqual(items["Daily Joe"]["barangay"], "Cotta")
        self.assertEqual(items["Daily Joe"]["cover_image"], "https://res.cloudinary.com/d/a.jpg")
        self.assertIsNone(items["Pandesal Corner"]["cover_image"])
        self.assertEqual(items["Daily Joe"]["business"], self.cafe.id)

    def test_favorites_can_be_filtered_to_one_business(self):
        Favorite.objects.create(user=self.fan, business=self.cafe)

        saved = self.client.get("/api/favorites/", {"business": self.cafe.id})
        not_saved = self.client.get("/api/favorites/", {"business": self.bakery.id})

        self.assertEqual(saved.data["count"], 1)
        self.assertEqual(not_saved.data["count"], 0)

    def test_visits_carry_business_details_and_can_be_filtered(self):
        Visit.objects.create(user=self.fan, business=self.cafe, note="Loved it")
        Visit.objects.create(user=self.fan, business=self.bakery)

        everything = self.client.get("/api/visits/")
        self.assertEqual(everything.data["count"], 2)

        one = self.client.get("/api/visits/", {"business": self.cafe.id})
        self.assertEqual(one.data["count"], 1)
        visit = one.data["results"][0]
        self.assertEqual(visit["business_name"], "Daily Joe")
        self.assertEqual(visit["barangay"], "Cotta")
        self.assertEqual(visit["price_range"], "₱₱")
        self.assertEqual(visit["note"], "Loved it")
        self.assertEqual(visit["cover_image"], "https://res.cloudinary.com/d/a.jpg")

    def test_my_reviews_lists_only_mine_with_business_details(self):
        Review.objects.create(user=self.fan, business=self.cafe, rating=5, comment="Great")
        Review.objects.create(
            user=make_user("other@example.com"), business=self.cafe, rating=1, comment="Meh"
        )

        response = self.client.get("/api/reviews/mine/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 1)
        review = response.data["results"][0]
        self.assertEqual(review["comment"], "Great")
        self.assertEqual(review["business_name"], "Daily Joe")
        self.assertEqual(review["business"], self.cafe.id)
        self.assertEqual(review["barangay"], "Cotta")

    def test_my_reviews_can_be_filtered_by_business(self):
        Review.objects.create(user=self.fan, business=self.cafe, rating=5, comment="Great")

        self.assertEqual(self.client.get("/api/reviews/mine/", {"business": self.cafe.id}).data["count"], 1)
        self.assertEqual(self.client.get("/api/reviews/mine/", {"business": self.bakery.id}).data["count"], 0)

    def test_my_reviews_requires_login(self):
        self.client.force_authenticate(None)

        self.assertEqual(self.client.get("/api/reviews/mine/").status_code, 401)

    def test_my_reviews_is_not_confused_with_a_review_id(self):
        # "mine/" must not be parsed as a review id
        self.assertEqual(self.client.get("/api/reviews/mine/").status_code, 200)
