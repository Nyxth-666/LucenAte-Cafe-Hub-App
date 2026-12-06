from datetime import time

from rest_framework.test import APITestCase

from apps.businesses.models import Business, BusinessFeature, BusinessOperatingHours
from apps.factories import make_business, make_owner, make_user, open_all_week
from apps.menus.models import MenuItem
from apps.reviews.models import Review

URL = "/api/discovery/businesses/"
Status = Business.Status


def names(response):
    return [item["name"] for item in response.data["results"]]


class DiscoveryTests(APITestCase):
    def setUp(self):
        owner = make_owner()
        self.cafe = make_business(
            owner, name="Daily Joe", business_type="CAFE", price_range="₱₱",
            barangay="Cotta", description="Single-origin coffee and pastries.",
        )
        self.resto = make_business(
            owner, name="Kusina ni Mang Tomas", business_type="RESTAURANT",
            price_range="₱", barangay="Ibabang Dupay",
            description="Home-style Quezon cooking.",
        )
        self.bakery = make_business(
            owner, name="Pandesal Corner", business_type="BAKERY",
            price_range="₱", barangay="Cotta",
        )
        make_business(owner, name="Still Pending", status=Status.PENDING)
        make_business(owner, name="Banned Place", status=Status.SUSPENDED)
        make_business(owner, name="Turned Down", status=Status.REJECTED)

    def test_only_approved_businesses_are_listed(self):
        response = self.client.get(URL)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            sorted(names(response)),
            ["Daily Joe", "Kusina ni Mang Tomas", "Pandesal Corner"],
        )

    def test_default_order_is_alphabetical(self):
        self.assertEqual(
            names(self.client.get(URL)),
            ["Daily Joe", "Kusina ni Mang Tomas", "Pandesal Corner"],
        )

    def test_filter_by_type_price_and_barangay(self):
        self.assertEqual(names(self.client.get(URL, {"business_type": "cafe"})), ["Daily Joe"])
        self.assertEqual(
            names(self.client.get(URL, {"price_range": "₱"})),
            ["Kusina ni Mang Tomas", "Pandesal Corner"],
        )
        self.assertEqual(
            names(self.client.get(URL, {"barangay": "cotta"})),
            ["Daily Joe", "Pandesal Corner"],
        )

    def test_filter_by_several_types_at_once(self):
        response = self.client.get(URL, {"business_type": "CAFE,BAKERY"})

        self.assertEqual(names(response), ["Daily Joe", "Pandesal Corner"])

    def test_search_matches_name_description_and_barangay(self):
        self.assertEqual(names(self.client.get(URL, {"search": "joe"})), ["Daily Joe"])
        self.assertEqual(
            names(self.client.get(URL, {"search": "quezon cooking"})),
            ["Kusina ni Mang Tomas"],
        )
        self.assertEqual(
            names(self.client.get(URL, {"search": "dupay"})),
            ["Kusina ni Mang Tomas"],
        )

    def test_search_matches_available_menu_items_only(self):
        MenuItem.objects.create(
            business=self.cafe, name="Spanish Latte", price="150", is_available=True
        )
        MenuItem.objects.create(
            business=self.resto, name="Sinigang", price="200", is_available=False
        )

        self.assertEqual(names(self.client.get(URL, {"search": "latte"})), ["Daily Joe"])
        self.assertEqual(names(self.client.get(URL, {"search": "sinigang"})), [])

    def test_search_does_not_duplicate_results(self):
        feature = BusinessFeature.objects.first()
        self.cafe.features.add(feature)
        for item in ("Latte", "Latte Art", "Iced Latte"):
            MenuItem.objects.create(business=self.cafe, name=item, price="100")

        response = self.client.get(URL, {"search": "latte"})

        self.assertEqual(names(response), ["Daily Joe"])
        self.assertEqual(response.data["count"], 1)

    def test_filter_by_features_requires_all(self):
        wifi = BusinessFeature.objects.get(name="Wi-Fi")
        pets = BusinessFeature.objects.get(name="Pet-friendly")
        self.cafe.features.add(wifi, pets)
        self.resto.features.add(wifi)

        both = self.client.get(URL, {"features": "Wi-Fi,Pet-friendly"})
        one = self.client.get(URL, {"features": "wi-fi"})

        self.assertEqual(names(both), ["Daily Joe"])
        self.assertEqual(names(one), ["Daily Joe", "Kusina ni Mang Tomas"])

    def test_page_size_is_respected_and_capped(self):
        small = self.client.get(URL, {"page_size": 2})
        self.assertEqual(len(small.data["results"]), 2)
        self.assertEqual(small.data["count"], 3)
        self.assertIsNotNone(small.data["next"])

        huge = self.client.get(URL, {"page_size": 100000})
        self.assertEqual(huge.status_code, 200)

    def test_rating_and_review_count_are_exposed(self):
        Review.objects.create(user=make_user("a@example.com"), business=self.cafe, rating=5, comment="x")
        Review.objects.create(user=make_user("b@example.com"), business=self.cafe, rating=4, comment="y")

        results = {b["name"]: b for b in self.client.get(URL).data["results"]}

        self.assertEqual(results["Daily Joe"]["review_count"], 2)
        self.assertEqual(results["Daily Joe"]["average_rating"], 4.5)
        self.assertIsNone(results["Pandesal Corner"]["average_rating"])
        self.assertEqual(results["Pandesal Corner"]["review_count"], 0)

    def test_ordering_by_rating_puts_unrated_last(self):
        Review.objects.create(user=make_user("a@example.com"), business=self.resto, rating=5, comment="x")
        Review.objects.create(user=make_user("b@example.com"), business=self.cafe, rating=3, comment="y")

        response = self.client.get(URL, {"ordering": "rating"})

        self.assertEqual(
            names(response),
            ["Kusina ni Mang Tomas", "Daily Joe", "Pandesal Corner"],
        )

    def test_min_rating_filter(self):
        Review.objects.create(user=make_user("a@example.com"), business=self.resto, rating=5, comment="x")
        Review.objects.create(user=make_user("b@example.com"), business=self.cafe, rating=3, comment="y")

        self.assertEqual(
            names(self.client.get(URL, {"min_rating": "4"})), ["Kusina ni Mang Tomas"]
        )
        # junk is ignored rather than crashing
        self.assertEqual(self.client.get(URL, {"min_rating": "abc"}).status_code, 200)

    def test_hidden_gems_are_places_with_five_or_fewer_reviews(self):
        for i in range(6):
            Review.objects.create(
                user=make_user(f"fan{i}@example.com"), business=self.cafe, rating=5, comment="ok"
            )

        response = self.client.get(URL, {"hidden_gems": "true"})

        self.assertNotIn("Daily Joe", names(response))
        self.assertEqual(len(names(response)), 2)

    def test_open_now(self):
        open_all_week(self.cafe)
        for day in range(7):
            BusinessOperatingHours.objects.create(
                business=self.resto, day=day, is_closed=True
            )

        response = self.client.get(URL, {"open_now": "true"})

        self.assertEqual(names(response), ["Daily Joe"])

    def test_detail_for_approved_includes_hours_and_rating(self):
        BusinessOperatingHours.objects.create(
            business=self.cafe, day=0, opening=time(7), closing=time(21)
        )

        response = self.client.get(f"{URL}{self.cafe.id}/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["name"], "Daily Joe")
        self.assertEqual(response.data["operating_hours"][0]["day_name"], "Monday")
        self.assertIn("average_rating", response.data)
        self.assertIn("review_count", response.data)

    def test_detail_hides_non_approved_businesses(self):
        for name in ("Still Pending", "Banned Place", "Turned Down"):
            business = Business.objects.get(name=name)
            self.assertEqual(self.client.get(f"{URL}{business.id}/").status_code, 404, name)

    def test_discovery_does_not_leak_private_fields(self):
        item = self.client.get(URL).data["results"][0]

        for private in ("owner", "status", "status_reason", "documents"):
            self.assertNotIn(private, item)
