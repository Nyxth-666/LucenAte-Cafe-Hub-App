from datetime import timedelta

from django.core.cache import cache
from django.utils import timezone
from rest_framework.test import APITestCase

from apps.businesses.models import Business
from apps.factories import make_business, make_owner, make_user

from .models import Visit


class VisitTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.owner = make_owner()
        self.fan = make_user("fan@example.com")
        self.business = make_business(self.owner)
        self.url = f"/api/visits/businesses/{self.business.id}/check-in/"

    def check_in(self, user=None, url=None, note=""):
        self.client.force_authenticate(user or self.fan)
        return self.client.post(url or self.url, {"note": note}, format="json")

    def test_requires_login(self):
        self.assertEqual(self.client.post(self.url, {}, format="json").status_code, 401)

    def test_check_in_and_list(self):
        response = self.check_in(note="Loved the latte")

        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(response.data["business_name"], "Daily Joe")

        listing = self.client.get("/api/visits/")
        self.assertEqual(listing.data["count"], 1)

    def test_cannot_check_in_twice_in_a_row(self):
        self.check_in()

        self.assertEqual(self.check_in().status_code, 400)
        self.assertEqual(Visit.objects.count(), 1)

    def test_can_check_in_again_after_the_cooldown(self):
        self.check_in()
        Visit.objects.update(visited_at=timezone.now() - timedelta(hours=13))

        self.assertEqual(self.check_in().status_code, 201)

    def test_owner_cannot_check_in_to_own_business(self):
        self.assertEqual(self.check_in(user=self.owner).status_code, 403)

    def test_cannot_check_in_to_non_public_or_unknown_business(self):
        hidden = make_business(self.owner, name="Hidden", status=Business.Status.PENDING)

        self.assertEqual(
            self.check_in(url=f"/api/visits/businesses/{hidden.id}/check-in/").status_code, 404
        )
        self.assertEqual(
            self.check_in(url="/api/visits/businesses/99999/check-in/").status_code, 404
        )

    def test_only_my_own_visits_are_listed_and_deletable(self):
        self.check_in()
        visit = Visit.objects.get()

        self.client.force_authenticate(make_user("stranger@example.com"))
        self.assertEqual(self.client.get("/api/visits/").data["count"], 0)
        self.assertEqual(self.client.delete(f"/api/visits/{visit.id}/").status_code, 404)

        self.client.force_authenticate(self.fan)
        self.assertEqual(self.client.delete(f"/api/visits/{visit.id}/").status_code, 204)
