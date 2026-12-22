"""Contact number and email: required for owners, optional for admin-made listings."""

from rest_framework.test import APITestCase

from apps.factories import PASSWORD, make_admin, make_business, make_owner

from .models import Business, BusinessFeature

LIST_URL = "/api/businesses/admin/businesses/"


def admin_payload(**overrides):
    data = {
        "name": "Mang Tomas Eatery",
        "business_type": "RESTAURANT",
        "price_range": "₱",
        "description": "Home-style Quezon cooking since 1985.",
        "operating_hours": [],
        "location": {
            "street_address": "Block 1",
            "barangay": "Cotta",
            "city": "Lucena City",
            "province": "Quezon",
            "latitude": None,
            "longitude": None,
        },
    }
    data.update(overrides)
    return data


class AdminContactOptionalTests(APITestCase):
    def setUp(self):
        self.client.force_authenticate(make_admin())

    def test_admin_can_create_a_listing_with_no_contact_info_at_all(self):
        response = self.client.post(LIST_URL, admin_payload(), format="json")

        self.assertEqual(response.status_code, 201, response.data)
        business = Business.objects.get()
        self.assertEqual((business.phone_number, business.email), ("", ""))
        self.assertEqual(response.data["phone_number"], "")
        self.assertEqual(response.data["email"], "")

    def test_blank_strings_are_fine_too(self):
        response = self.client.post(
            LIST_URL, admin_payload(phone_number="", email=""), format="json"
        )

        self.assertEqual(response.status_code, 201, response.data)

    def test_one_of_them_is_enough(self):
        response = self.client.post(
            LIST_URL, admin_payload(phone_number="0917 123 4567"), format="json"
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(Business.objects.get().phone_number, "0917 123 4567")

    def test_what_is_typed_must_still_be_valid(self):
        self.assertEqual(
            self.client.post(LIST_URL, admin_payload(phone_number="abc"), format="json").status_code, 400
        )
        self.assertEqual(
            self.client.post(LIST_URL, admin_payload(email="not-an-email"), format="json").status_code, 400
        )
        self.assertEqual(Business.objects.count(), 0)

    def test_admin_can_clear_contact_info_later(self):
        business = make_business(make_owner(), name="Owned")

        response = self.client.patch(
            f"{LIST_URL}{business.id}/", {"phone_number": "", "email": ""}, format="json"
        )

        self.assertEqual(response.status_code, 200, response.data)
        business.refresh_from_db()
        self.assertEqual((business.phone_number, business.email), ("", ""))

    def test_such_a_listing_is_still_public(self):
        self.client.post(LIST_URL, admin_payload(), format="json")
        self.client.force_authenticate(None)

        response = self.client.get("/api/discovery/businesses/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["results"][0]["phone_number"], "")


class OwnersStillNeedContactInfoTests(APITestCase):
    def registration(self, **business_overrides):
        business = {
            "name": "Daily Joe",
            "business_type": "CAFE",
            "price_range": "₱₱",
            "phone_number": "0917 123 4567",
            "email": "dailyjoe@example.com",
            "description": "A cozy corner café serving coffee.",
            "features": [BusinessFeature.objects.first().id],
            "operating_hours": [],
        }
        business.update(business_overrides)
        return {
            "first_name": "Joey",
            "last_name": "Joe",
            "email": "joey@example.com",
            "password": PASSWORD,
            "business": business,
            "location": {
                "street_address": "Block 1",
                "barangay": "Cotta",
                "city": "Lucena City",
                "province": "Quezon",
            },
        }

    def register(self, **overrides):
        return self.client.post(
            "/api/accounts/register/business-owner/", self.registration(**overrides), format="json"
        )

    def test_registering_without_a_phone_number_is_refused(self):
        data = self.registration()
        del data["business"]["phone_number"]

        response = self.client.post("/api/accounts/register/business-owner/", data, format="json")

        self.assertEqual(response.status_code, 400)

    def test_registering_without_a_business_email_is_refused(self):
        data = self.registration()
        del data["business"]["email"]

        response = self.client.post("/api/accounts/register/business-owner/", data, format="json")

        self.assertEqual(response.status_code, 400)

    def test_blank_contact_info_is_refused_at_registration(self):
        self.assertEqual(self.register(phone_number="").status_code, 400)
        self.assertEqual(self.register(email="").status_code, 400)

    def test_nothing_is_created_when_registration_is_refused(self):
        self.register(phone_number="")

        self.assertEqual(Business.objects.count(), 0)

    def test_a_normal_registration_still_works(self):
        self.assertEqual(self.register().status_code, 201)

    def test_owners_cannot_blank_their_own_contact_info(self):
        owner = make_owner()
        business = make_business(owner)
        self.client.force_authenticate(owner)

        for field in ("phone_number", "email"):
            response = self.client.patch(
                f"/api/businesses/mine/{business.id}/", {field: ""}, format="json"
            )
            self.assertEqual(response.status_code, 400, field)

        business.refresh_from_db()
        self.assertEqual(business.phone_number, "09171234567")
