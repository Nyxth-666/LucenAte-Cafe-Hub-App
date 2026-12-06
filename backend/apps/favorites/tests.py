from rest_framework.test import APITestCase

from apps.businesses.models import Business
from apps.factories import make_business, make_owner, make_user

from .models import Favorite

URL = "/api/favorites/"


class FavoriteTests(APITestCase):
    def setUp(self):
        self.owner = make_owner()
        self.fan = make_user("fan@example.com")
        self.business = make_business(self.owner)

    def save_place(self, business=None, user=None):
        self.client.force_authenticate(user or self.fan)
        return self.client.post(
            URL, {"business": (business or self.business).id}, format="json"
        )

    def test_requires_login(self):
        self.assertEqual(self.client.get(URL).status_code, 401)
        self.assertEqual(
            self.client.post(URL, {"business": self.business.id}, format="json").status_code,
            401,
        )

    def test_save_and_list(self):
        response = self.save_place()

        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(response.data["business_name"], "Daily Joe")

        listing = self.client.get(URL)
        self.assertEqual(listing.data["count"], 1)

    def test_saving_twice_is_a_clean_400_not_a_crash(self):
        self.save_place()

        response = self.save_place()

        self.assertEqual(response.status_code, 400)
        self.assertEqual(Favorite.objects.count(), 1)

    def test_cannot_save_a_business_that_is_not_public(self):
        for status in (Business.Status.PENDING, Business.Status.REJECTED, Business.Status.SUSPENDED):
            hidden = make_business(self.owner, name=f"Hidden {status}", status=status)

            self.assertEqual(self.save_place(hidden).status_code, 400, status)

        self.assertEqual(Favorite.objects.count(), 0)

    def test_unknown_business_is_400(self):
        self.client.force_authenticate(self.fan)

        response = self.client.post(URL, {"business": 99999}, format="json")

        self.assertEqual(response.status_code, 400)

    def test_list_only_shows_my_favorites(self):
        self.save_place()
        other = make_user("other@example.com")
        Favorite.objects.create(user=other, business=make_business(self.owner, name="Other Pick"))

        self.client.force_authenticate(self.fan)

        self.assertEqual(self.client.get(URL).data["count"], 1)

    def test_suspended_places_disappear_from_my_list(self):
        self.save_place()
        self.business.status = Business.Status.SUSPENDED
        self.business.save()

        self.client.force_authenticate(self.fan)

        self.assertEqual(self.client.get(URL).data["count"], 0)

    def test_remove_my_favorite_but_not_someone_elses(self):
        self.save_place()
        favorite = Favorite.objects.get()

        self.client.force_authenticate(make_user("stranger@example.com"))
        self.assertEqual(self.client.delete(f"{URL}{favorite.id}/").status_code, 404)

        self.client.force_authenticate(self.fan)
        self.assertEqual(self.client.delete(f"{URL}{favorite.id}/").status_code, 204)
        self.assertEqual(Favorite.objects.count(), 0)
