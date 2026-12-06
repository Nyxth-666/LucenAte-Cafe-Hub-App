from django.contrib.auth import get_user_model
from django.core.cache import cache
from rest_framework.test import APITestCase

from apps.businesses.models import Business, BusinessFeature
from apps.factories import PASSWORD, make_user

User = get_user_model()


class LoginTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.user = make_user("joe@example.com")

    def login(self, identifier, password=PASSWORD):
        return self.client.post(
            "/api/accounts/token/",
            {"email": identifier, "password": password},
            format="json",
        )

    def test_login_with_email_returns_tokens_and_user(self):
        response = self.login("joe@example.com")

        self.assertEqual(response.status_code, 200)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)
        self.assertEqual(response.data["user"]["email"], "joe@example.com")
        self.assertEqual(response.data["user"]["role"], "USER")
        self.assertFalse(response.data["user"]["is_admin"])

    def test_email_is_case_insensitive(self):
        self.assertEqual(self.login("JOE@Example.com").status_code, 200)

    def test_wrong_password_is_rejected(self):
        self.assertEqual(self.login("joe@example.com", "nope").status_code, 401)

    def test_unknown_email_is_rejected(self):
        self.assertEqual(self.login("ghost@example.com").status_code, 401)

    def test_superuser_can_log_in_with_username(self):
        User.objects.create_superuser(
            username="boss", email="", password=PASSWORD
        )

        response = self.login("boss")

        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.data["user"]["is_admin"])

    def test_login_is_rate_limited(self):
        for _ in range(10):
            self.login("joe@example.com", "wrong")

        self.assertEqual(self.login("joe@example.com", "wrong").status_code, 429)


class SessionTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.user = make_user("joe@example.com")

    def test_me_requires_login(self):
        self.assertEqual(self.client.get("/api/accounts/me/").status_code, 401)

    def test_me_returns_current_user(self):
        self.client.force_authenticate(self.user)

        response = self.client.get("/api/accounts/me/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["email"], "joe@example.com")

    def test_me_can_update_name_but_not_role(self):
        self.client.force_authenticate(self.user)

        response = self.client.patch(
            "/api/accounts/me/",
            {"first_name": "Joseph", "role": "ADMIN"},
            format="json",
        )

        self.user.refresh_from_db()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.user.first_name, "Joseph")
        self.assertEqual(self.user.role, "USER")

    def test_logout_revokes_refresh_token(self):
        login = self.client.post(
            "/api/accounts/token/",
            {"email": "joe@example.com", "password": PASSWORD},
            format="json",
        )
        refresh = login.data["refresh"]

        logout = self.client.post(
            "/api/accounts/logout/", {"refresh": refresh}, format="json"
        )
        self.assertEqual(logout.status_code, 204)

        again = self.client.post(
            "/api/accounts/token/refresh/", {"refresh": refresh}, format="json"
        )
        self.assertEqual(again.status_code, 401)

    def test_refresh_rotates_the_refresh_token(self):
        login = self.client.post(
            "/api/accounts/token/",
            {"email": "joe@example.com", "password": PASSWORD},
            format="json",
        )

        refreshed = self.client.post(
            "/api/accounts/token/refresh/",
            {"refresh": login.data["refresh"]},
            format="json",
        )

        self.assertEqual(refreshed.status_code, 200)
        self.assertIn("refresh", refreshed.data)
        self.assertNotEqual(refreshed.data["refresh"], login.data["refresh"])

    def test_change_password(self):
        self.client.force_authenticate(self.user)

        wrong = self.client.post(
            "/api/accounts/change-password/",
            {"old_password": "wrong", "new_password": "An0ther!Pass"},
            format="json",
        )
        self.assertEqual(wrong.status_code, 400)

        weak = self.client.post(
            "/api/accounts/change-password/",
            {"old_password": PASSWORD, "new_password": "123"},
            format="json",
        )
        self.assertEqual(weak.status_code, 400)

        ok = self.client.post(
            "/api/accounts/change-password/",
            {"old_password": PASSWORD, "new_password": "An0ther!Pass"},
            format="json",
        )
        self.assertEqual(ok.status_code, 200)

        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password("An0ther!Pass"))


class UserRegistrationTests(APITestCase):
    def setUp(self):
        cache.clear()

    def payload(self, **overrides):
        data = {
            "first_name": "Maria",
            "last_name": "Cruz",
            "email": "Maria@Example.com",
            "password": PASSWORD,
        }
        data.update(overrides)
        return data

    def test_creates_a_normal_user(self):
        response = self.client.post(
            "/api/accounts/register/", self.payload(), format="json"
        )

        self.assertEqual(response.status_code, 201)
        user = User.objects.get(email="maria@example.com")  # stored lowercase
        self.assertEqual(user.role, "USER")
        self.assertTrue(user.check_password(PASSWORD))

    def test_duplicate_email_is_rejected_case_insensitively(self):
        make_user("maria@example.com")

        response = self.client.post(
            "/api/accounts/register/", self.payload(), format="json"
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn("email", response.data)

    def test_email_and_names_are_required(self):
        for field in ("email", "first_name", "last_name"):
            data = self.payload()
            data.pop(field)

            response = self.client.post(
                "/api/accounts/register/", data, format="json"
            )

            self.assertEqual(response.status_code, 400, field)

    def test_weak_password_is_rejected(self):
        response = self.client.post(
            "/api/accounts/register/",
            self.payload(password="12345678"),
            format="json",
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn("password", response.data)

    def test_role_cannot_be_chosen_by_the_client(self):
        response = self.client.post(
            "/api/accounts/register/",
            self.payload(role="ADMIN"),
            format="json",
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(User.objects.get(email="maria@example.com").role, "USER")


class BusinessOwnerRegistrationTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.feature = BusinessFeature.objects.first()  # seeded by migration

    def payload(self):
        return {
            "first_name": "Joey",
            "last_name": "Joe",
            "email": "joey@example.com",
            "password": PASSWORD,
            "business": {
                "name": "Daily Joe",
                "business_type": "CAFE",
                "price_range": "₱₱",
                "phone_number": "0917 123 4567",
                "email": "dailyjoe@example.com",
                "description": "A cozy corner café serving single-origin coffee.",
                "features": [self.feature.id],
                "operating_hours": [
                    {"day": 0, "opening": "07:00", "closing": "21:00", "is_closed": False},
                    {"day": 6, "opening": None, "closing": None, "is_closed": True},
                ],
            },
            "location": {
                "street_address": "Block 1, Purok 3",
                "barangay": "Ibabang Dupay",
                "city": "Lucena City",
                "province": "Quezon",
                "latitude": "13.941100",
                "longitude": "121.623400",
            },
        }

    def test_creates_owner_pending_business_location_and_hours(self):
        response = self.client.post(
            "/api/accounts/register/business-owner/",
            self.payload(),
            format="json",
        )

        self.assertEqual(response.status_code, 201, response.data)

        owner = User.objects.get(email="joey@example.com")
        self.assertEqual(owner.role, "BUSINESS_OWNER")

        business = owner.businesses.get()
        self.assertEqual(response.data["business_id"], business.id)
        self.assertEqual(business.status, Business.Status.PENDING)
        self.assertEqual(business.locations.count(), 1)
        self.assertEqual(business.operating_hours.count(), 2)
        self.assertEqual(list(business.features.all()), [self.feature])

    def test_pending_business_is_not_public(self):
        self.client.post(
            "/api/accounts/register/business-owner/",
            self.payload(),
            format="json",
        )

        response = self.client.get("/api/discovery/businesses/")

        self.assertEqual(response.data["count"], 0)

    def test_nothing_is_created_if_part_of_it_is_invalid(self):
        data = self.payload()
        data["location"]["latitude"] = "40.000000"  
        response = self.client.post(
            "/api/accounts/register/business-owner/", data, format="json"
        )

        self.assertEqual(response.status_code, 400)
        self.assertFalse(User.objects.filter(email="joey@example.com").exists())
        self.assertEqual(Business.objects.count(), 0)

    def test_bad_phone_number_is_rejected(self):
        data = self.payload()
        data["business"]["phone_number"] = "abc"

        response = self.client.post(
            "/api/accounts/register/business-owner/", data, format="json"
        )

        self.assertEqual(response.status_code, 400)

    def test_duplicate_hours_for_a_day_are_rejected(self):
        data = self.payload()
        data["business"]["operating_hours"].append(
            {"day": 0, "opening": "08:00", "closing": "20:00", "is_closed": False}
        )

        response = self.client.post(
            "/api/accounts/register/business-owner/", data, format="json"
        )

        self.assertEqual(response.status_code, 400)
