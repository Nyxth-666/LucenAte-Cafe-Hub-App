"""Admin-managed listings: businesses with no owner account."""

from unittest import mock

from django.test import override_settings
from rest_framework.test import APITestCase

from apps.factories import make_admin, make_business, make_owner, make_user
from apps.menus.models import MenuItem
from apps.notifications.models import Notification

from .models import Business, BusinessFeature, BusinessImage

LIST_URL = "/api/businesses/admin/businesses/"

CLOUD = {
    "CLOUDINARY_CLOUD_NAME": "democloud",
    "CLOUDINARY_API_KEY": "123456",
    "CLOUDINARY_API_SECRET": "topsecret",
}


def payload(feature_id, **overrides):
    data = {
        "name": "Mang Tomas Eatery",
        "business_type": "RESTAURANT",
        "price_range": "₱",
        "phone_number": "0917 123 4567",
        "email": "tomas@example.com",
        "description": "Home-style Quezon cooking since 1985.",
        "features": [feature_id],
        "operating_hours": [
            {"day": 0, "opening": "07:00", "closing": "21:00", "is_closed": False},
            {"day": 6, "opening": None, "closing": None, "is_closed": True},
        ],
        "location": {
            "street_address": "Block 1, Purok 3",
            "barangay": "Cotta",
            "city": "Lucena City",
            "province": "Quezon",
            "latitude": "13.941100",
            "longitude": "121.623400",
        },
    }
    data.update(overrides)
    return data


class AdminCreateTests(APITestCase):
    def setUp(self):
        self.admin = make_admin()
        self.feature = BusinessFeature.objects.first()
        self.client.force_authenticate(self.admin)

    def create(self, **overrides):
        return self.client.post(
            LIST_URL, payload(self.feature.id, **overrides), format="json"
        )

    def test_creates_a_live_listing_with_no_owner(self):
        response = self.create()

        self.assertEqual(response.status_code, 201, response.data)
        business = Business.objects.get()
        self.assertIsNone(business.owner)
        self.assertEqual(business.status, Business.Status.APPROVED)
        self.assertIsNotNone(business.reviewed_at)
        self.assertEqual(list(business.features.all()), [self.feature])
        self.assertEqual(business.operating_hours.count(), 2)
        location = business.locations.get()
        self.assertEqual(location.barangay, "Cotta")
        self.assertEqual(str(location.latitude), "13.941100")

    def test_response_is_the_full_admin_view(self):
        response = self.create()

        self.assertIsNone(response.data["owner"])
        self.assertTrue(response.data["listed_by_admin"])
        self.assertEqual(response.data["feature_ids"], [self.feature.id])
        self.assertEqual(response.data["features"], [self.feature.name])
        self.assertEqual(response.data["status"], "APPROVED")

    def test_it_is_public_straight_away_and_labelled(self):
        self.create()
        self.client.force_authenticate(None)

        listing = self.client.get("/api/discovery/businesses/")

        self.assertEqual(listing.data["count"], 1)
        self.assertTrue(listing.data["results"][0]["listed_by_admin"])
        detail = self.client.get(f"/api/discovery/businesses/{Business.objects.get().id}/")
        self.assertEqual(detail.status_code, 200)

    def test_owned_businesses_are_not_labelled_as_admin_listed(self):
        make_business(make_owner(), name="Owned Cafe")
        self.client.force_authenticate(None)

        item = self.client.get("/api/discovery/businesses/").data["results"][0]

        self.assertFalse(item["listed_by_admin"])

    def test_no_notifications_are_created(self):
        self.create()

        self.assertEqual(Notification.objects.count(), 0)

    def test_only_admins_can_create(self):
        for user in (make_user("fan@example.com"), make_owner()):
            self.client.force_authenticate(user)
            self.assertEqual(self.create().status_code, 403)

        self.client.force_authenticate(None)
        self.assertEqual(self.create().status_code, 401)
        self.assertEqual(Business.objects.count(), 0)

    def test_status_cannot_be_chosen_by_the_request(self):
        self.create(status="PENDING")

        self.assertEqual(Business.objects.get().status, Business.Status.APPROVED)

    def test_invalid_data_creates_nothing(self):
        bad_location = payload(self.feature.id)["location"] | {"latitude": "40.000000"}
        no_location = payload(self.feature.id)
        del no_location["location"]

        cases = [
            self.create(location=bad_location),
            self.client.post(LIST_URL, no_location, format="json"),
            self.create(phone_number="abc"),
            self.create(name=""),
            self.create(
                operating_hours=[
                    {"day": 0, "opening": "07:00", "closing": "21:00", "is_closed": False},
                    {"day": 0, "opening": "08:00", "closing": "20:00", "is_closed": False},
                ]
            ),
            self.create(
                operating_hours=[
                    {"day": 0, "opening": "21:00", "closing": "07:00", "is_closed": False},
                ]
            ),
        ]

        for response in cases:
            self.assertEqual(response.status_code, 400, response.data)
        self.assertEqual(Business.objects.count(), 0)

    def test_list_can_be_filtered_to_admin_managed_and_searched(self):
        self.create()
        owned = make_business(make_owner(), name="Owned Cafe")

        everything = self.client.get(LIST_URL)
        managed = self.client.get(LIST_URL, {"managed": "true"})
        has_owner = self.client.get(LIST_URL, {"managed": "false"})
        searched = self.client.get(LIST_URL, {"q": "tomas"})

        self.assertEqual(everything.status_code, 200)
        self.assertEqual(everything.data["count"], 2)
        self.assertEqual([b["name"] for b in managed.data["results"]], ["Mang Tomas Eatery"])
        self.assertIsNone(managed.data["results"][0]["owner"])
        self.assertEqual([b["id"] for b in has_owner.data["results"]], [owned.id])
        self.assertEqual([b["name"] for b in searched.data["results"]], ["Mang Tomas Eatery"])


class AdminEditTests(APITestCase):
    def setUp(self):
        self.admin = make_admin()
        self.owner = make_owner()
        self.feature = BusinessFeature.objects.first()
        self.managed = make_business(None, name="Admin Listed")
        self.owned = make_business(self.owner, name="Owner Listed")
        self.client.force_authenticate(self.admin)

    def url(self, business):
        return f"{LIST_URL}{business.id}/"

    def test_admin_can_open_an_admin_managed_listing(self):
        response = self.client.get(self.url(self.managed))

        self.assertEqual(response.status_code, 200)
        self.assertIsNone(response.data["owner"])
        self.assertTrue(response.data["listed_by_admin"])

    def test_admin_can_edit_details_hours_features_and_location(self):
        response = self.client.patch(
            self.url(self.managed),
            {
                "name": "Admin Listed Renamed",
                "features": [self.feature.id],
                "operating_hours": [
                    {"day": 2, "opening": "09:00", "closing": "17:00", "is_closed": False}
                ],
                "location": {
                    "street_address": "456 New Street",
                    "barangay": "Barra",
                    "city": "Lucena City",
                    "province": "Quezon",
                    "latitude": "13.945000",
                    "longitude": "121.630000",
                },
            },
            format="json",
        )

        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.data["name"], "Admin Listed Renamed")
        self.assertEqual(response.data["locations"][0]["barangay"], "Barra")
        self.managed.refresh_from_db()
        self.assertEqual(self.managed.operating_hours.count(), 1)
        self.assertEqual(list(self.managed.features.all()), [self.feature])
        self.assertIsNone(self.managed.owner)

    def test_admin_can_also_fix_a_business_that_has_an_owner(self):
        response = self.client.patch(
            self.url(self.owned), {"description": "Fixed a typo for you."}, format="json"
        )

        self.assertEqual(response.status_code, 200)
        self.owned.refresh_from_db()
        self.assertEqual(self.owned.description, "Fixed a typo for you.")
        self.assertEqual(self.owned.owner, self.owner)

    def test_status_cannot_be_changed_through_edit(self):
        self.client.patch(self.url(self.managed), {"status": "SUSPENDED"}, format="json")

        self.managed.refresh_from_db()
        self.assertEqual(self.managed.status, Business.Status.APPROVED)

    def test_invalid_edit_is_rejected(self):
        response = self.client.patch(
            self.url(self.managed), {"phone_number": "nope"}, format="json"
        )

        self.assertEqual(response.status_code, 400)

    def test_the_owner_cannot_use_the_admin_edit_endpoint(self):
        self.client.force_authenticate(self.owner)

        response = self.client.patch(self.url(self.owned), {"name": "Mine"}, format="json")

        self.assertEqual(response.status_code, 403)

    def test_suspend_and_reinstate_work_without_an_owner(self):
        suspended = self.client.post(
            f"/api/businesses/{self.managed.id}/suspend/", {"reason": "Closed down."}, format="json"
        )
        reinstated = self.client.post(f"/api/businesses/{self.managed.id}/reinstate/")

        self.assertEqual(suspended.status_code, 200)
        self.assertEqual(reinstated.status_code, 200)
        self.assertEqual(Notification.objects.count(), 0)

    def test_deleting_an_owner_account_keeps_their_listing_as_admin_managed(self):
        doomed = make_owner("doomed@example.com")
        business = make_business(doomed, name="Survivor")

        doomed.delete()

        business.refresh_from_db()
        self.assertIsNone(business.owner)
        self.client.force_authenticate(None)
        self.assertEqual(self.client.get(f"/api/discovery/businesses/{business.id}/").status_code, 200)


class AdminManagedContentTests(APITestCase):
    """Menus, photos and visitor features on a listing with no owner."""

    def setUp(self):
        self.admin = make_admin()
        self.owner = make_owner()
        self.managed = make_business(None, name="Admin Listed")
        self.menu_url = f"/api/menus/businesses/{self.managed.id}/"

    # ---- menu ----
    def test_admin_can_add_edit_and_delete_menu_items(self):
        self.client.force_authenticate(self.admin)

        created = self.client.post(
            self.menu_url,
            {"name": "Sinigang", "category": "FOOD", "price": "180.00"},
            format="json",
        )
        self.assertEqual(created.status_code, 201, created.data)
        item_id = created.data["id"]

        edited = self.client.patch(
            f"/api/menus/{item_id}/", {"price": "200.00"}, format="json"
        )
        self.assertEqual(edited.status_code, 200)
        self.assertEqual(MenuItem.objects.get().price, 200)

        self.assertEqual(self.client.delete(f"/api/menus/{item_id}/").status_code, 204)
        self.assertEqual(MenuItem.objects.count(), 0)

    def test_visitors_see_the_menu_of_an_admin_managed_listing(self):
        MenuItem.objects.create(business=self.managed, name="Sinigang", price="180.00")

        response = self.client.get(self.menu_url)

        self.assertEqual([i["name"] for i in response.data], ["Sinigang"])

    def test_admin_can_see_and_edit_the_menu_of_a_hidden_business(self):
        hidden = make_business(self.owner, name="Pending", status=Business.Status.PENDING)
        MenuItem.objects.create(business=hidden, name="Secret", price="1.00")
        self.client.force_authenticate(self.admin)

        listing = self.client.get(f"/api/menus/businesses/{hidden.id}/")
        added = self.client.post(
            f"/api/menus/businesses/{hidden.id}/", {"name": "Latte", "price": "100"}, format="json"
        )

        self.assertEqual([i["name"] for i in listing.data], ["Secret"])
        self.assertEqual(added.status_code, 201)

    def test_owners_and_users_still_cannot_edit_an_admin_managed_menu(self):
        item = MenuItem.objects.create(business=self.managed, name="Sinigang", price="180.00")

        for user in (self.owner, make_user("fan@example.com")):
            self.client.force_authenticate(user)
            self.assertEqual(
                self.client.post(self.menu_url, {"name": "Spam", "price": "1"}, format="json").status_code,
                404,
            )
            self.assertEqual(
                self.client.patch(f"/api/menus/{item.id}/", {"price": "1"}, format="json").status_code,
                404,
            )
            self.assertEqual(self.client.delete(f"/api/menus/{item.id}/").status_code, 404)

    # ---- photos ----
    @override_settings(**CLOUD)
    def test_admin_can_manage_photos_of_an_admin_managed_listing(self):
        self.client.force_authenticate(self.admin)
        base = f"/api/businesses/{self.managed.id}/images"

        signature = self.client.get(f"{base}/signature/")
        self.assertEqual(signature.status_code, 200)
        self.assertEqual(signature.data["folder"], f"lucenate/businesses/{self.managed.id}")

        def photo(name):
            public_id = f"lucenate/businesses/{self.managed.id}/{name}"
            return {
                "url": f"https://res.cloudinary.com/democloud/image/upload/v1/{public_id}.jpg",
                "public_id": public_id,
            }

        first = self.client.post(f"{base}/", photo("one"), format="json")
        second = self.client.post(f"{base}/", photo("two"), format="json")
        self.assertEqual(first.status_code, 201, first.data)
        self.assertTrue(first.data["is_cover"])

        cover = self.client.patch(
            f"/api/businesses/images/{second.data['id']}/", {"is_cover": True}, format="json"
        )
        self.assertEqual(cover.status_code, 200)

        with mock.patch("apps.businesses.views.cloud_images.delete_asset") as delete_asset:
            removed = self.client.delete(f"/api/businesses/images/{first.data['id']}/")
        self.assertEqual(removed.status_code, 204)
        delete_asset.assert_called_once()
        self.assertEqual(BusinessImage.objects.get().id, second.data["id"])

    @override_settings(**CLOUD)
    def test_non_admins_cannot_touch_photos_of_an_admin_managed_listing(self):
        for user in (self.owner, make_user("fan@example.com")):
            self.client.force_authenticate(user)
            self.assertEqual(
                self.client.get(f"/api/businesses/{self.managed.id}/images/signature/").status_code, 404
            )

    # ---- visitors ----
    def test_visitors_can_review_save_and_check_in(self):
        fan = make_user("fan@example.com")
        self.client.force_authenticate(fan)

        review = self.client.post(
            f"/api/reviews/businesses/{self.managed.id}/",
            {"rating": 5, "comment": "Lovely!"},
            format="json",
        )
        favorite = self.client.post("/api/favorites/", {"business": self.managed.id}, format="json")
        visit = self.client.post(
            f"/api/visits/businesses/{self.managed.id}/check-in/", {"note": ""}, format="json"
        )

        self.assertEqual(review.status_code, 201, review.data)
        self.assertEqual(favorite.status_code, 201)
        self.assertEqual(visit.status_code, 201)
        # nobody owns it, so nobody is notified
        self.assertEqual(Notification.objects.count(), 0)
