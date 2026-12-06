from rest_framework.test import APITestCase

from apps.businesses.models import Business
from apps.factories import make_business, make_owner, make_user

from .models import MenuItem


class MenuTests(APITestCase):
    def setUp(self):
        self.owner = make_owner("owner@example.com")
        self.other = make_owner("other@example.com")
        self.live = make_business(self.owner, name="Live Cafe")
        self.pending = make_business(self.owner, name="Pending Cafe", status=Business.Status.PENDING)
        MenuItem.objects.create(business=self.live, name="Latte", price="120.00", category="DRINKS")
        MenuItem.objects.create(business=self.pending, name="Secret Brew", price="99.00")

    def url(self, business):
        return f"/api/menus/businesses/{business.id}/"

    def test_public_sees_an_approved_businesss_menu_as_a_plain_list(self):
        response = self.client.get(self.url(self.live))

        self.assertEqual(response.status_code, 200)
        self.assertEqual([item["name"] for item in response.data], ["Latte"])

    def test_public_cannot_see_a_pending_businesss_menu(self):
        self.assertEqual(self.client.get(self.url(self.pending)).data, [])

        self.client.force_authenticate(make_user("fan@example.com"))
        self.assertEqual(self.client.get(self.url(self.pending)).data, [])

    def test_owner_can_see_their_own_menu_while_pending(self):
        self.client.force_authenticate(self.owner)

        response = self.client.get(self.url(self.pending))

        self.assertEqual([item["name"] for item in response.data], ["Secret Brew"])

    def test_owner_can_add_items(self):
        self.client.force_authenticate(self.owner)

        response = self.client.post(
            self.url(self.pending),
            {"name": "Mocha", "category": "DRINKS", "price": "150.00"},
            format="json",
        )

        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(self.pending.menu_items.count(), 2)

    def test_other_owner_cannot_add_to_my_menu(self):
        self.client.force_authenticate(self.other)

        response = self.client.post(
            self.url(self.live), {"name": "Spam", "price": "1.00"}, format="json"
        )

        self.assertEqual(response.status_code, 404)

    def test_anonymous_cannot_add_items(self):
        response = self.client.post(
            self.url(self.live), {"name": "Spam", "price": "1.00"}, format="json"
        )

        self.assertEqual(response.status_code, 401)

    def test_negative_price_is_rejected(self):
        self.client.force_authenticate(self.owner)

        response = self.client.post(
            self.url(self.live), {"name": "Oops", "price": "-5"}, format="json"
        )

        self.assertEqual(response.status_code, 400)

    def test_owner_can_edit_and_delete_but_others_cannot(self):
        item = MenuItem.objects.get(name="Latte")

        self.client.force_authenticate(self.other)
        self.assertEqual(
            self.client.patch(f"/api/menus/{item.id}/", {"price": "1.00"}, format="json").status_code,
            404,
        )

        self.client.force_authenticate(self.owner)
        edited = self.client.patch(
            f"/api/menus/{item.id}/", {"is_available": False}, format="json"
        )
        self.assertEqual(edited.status_code, 200)
        item.refresh_from_db()
        self.assertFalse(item.is_available)

        self.assertEqual(self.client.delete(f"/api/menus/{item.id}/").status_code, 204)
