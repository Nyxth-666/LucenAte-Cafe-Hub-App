import shutil
import tempfile

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from rest_framework.test import APITestCase

from apps.factories import make_admin, make_business, make_owner, make_user
from apps.favorites.models import Favorite
from apps.notifications.models import Notification
from apps.reviews.models import Review

from .models import Business, BusinessDocument, BusinessFeature

Status = Business.Status

TEMP_MEDIA = tempfile.mkdtemp()


def tearDownModule():
    shutil.rmtree(TEMP_MEDIA, ignore_errors=True)


def pdf(name="permit.pdf", content=b"%PDF-1.4 test"):
    return SimpleUploadedFile(name, content, content_type="application/pdf")


class FeatureListTests(APITestCase):
    def test_features_are_public_and_seeded(self):
        response = self.client.get("/api/businesses/features/")

        self.assertEqual(response.status_code, 200)
        names = [item["name"] for item in response.data]
        self.assertIn("Wi-Fi", names)
        self.assertIn("id", response.data[0])


class OwnerBusinessTests(APITestCase):
    def setUp(self):
        self.owner = make_owner("owner@example.com")
        self.other = make_owner("other@example.com")
        self.business = make_business(self.owner, status=Status.PENDING)
        make_business(self.other, name="Not Mine")

    def test_requires_login(self):
        self.assertEqual(self.client.get("/api/businesses/mine/").status_code, 401)

    def test_lists_only_my_businesses_with_any_status(self):
        self.client.force_authenticate(self.owner)

        response = self.client.get("/api/businesses/mine/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual([b["name"] for b in response.data], ["Daily Joe"])
        self.assertEqual(response.data[0]["status"], "PENDING")

    def test_stats_are_included(self):
        approved = make_business(self.owner, name="Second Cup")
        fan = make_user("fan@example.com")
        Review.objects.create(user=fan, business=approved, rating=4, comment="Good")
        Review.objects.create(
            user=make_user("fan2@example.com"), business=approved, rating=5, comment="Great"
        )
        Favorite.objects.create(user=fan, business=approved)
        self.client.force_authenticate(self.owner)

        response = self.client.get("/api/businesses/mine/")

        second = next(b for b in response.data if b["name"] == "Second Cup")
        self.assertEqual(second["review_count"], 2)
        self.assertEqual(second["average_rating"], 4.5)
        self.assertEqual(second["favorite_count"], 1)

    def test_owner_can_update_details_hours_features_and_location(self):
        feature = BusinessFeature.objects.first()
        self.client.force_authenticate(self.owner)

        response = self.client.patch(
            f"/api/businesses/mine/{self.business.id}/",
            {
                "name": "Daily Joe Roasters",
                "features": [feature.id],
                "operating_hours": [
                    {"day": 0, "opening": "08:00", "closing": "18:00", "is_closed": False},
                    {"day": 1, "opening": None, "closing": None, "is_closed": True},
                ],
                "location": {
                    "street_address": "456 New Street",
                    "barangay": "Barra",
                    "city": "Lucena City",
                    "province": "Quezon",
                    "latitude": "13.941100",
                    "longitude": "121.623400",
                },
            },
            format="json",
        )

        self.assertEqual(response.status_code, 200, response.data)
        self.business.refresh_from_db()
        self.assertEqual(self.business.name, "Daily Joe Roasters")
        self.assertEqual(self.business.operating_hours.count(), 2)
        self.assertEqual(list(self.business.features.all()), [feature])
        location = self.business.locations.get()
        self.assertEqual(location.street_address, "456 New Street")
        self.assertEqual(str(location.latitude), "13.941100")

    def test_owner_cannot_change_status_directly(self):
        self.client.force_authenticate(self.owner)

        self.client.patch(
            f"/api/businesses/mine/{self.business.id}/",
            {"status": "APPROVED"},
            format="json",
        )

        self.business.refresh_from_db()
        self.assertEqual(self.business.status, Status.PENDING)

    def test_cannot_edit_someone_elses_business(self):
        self.client.force_authenticate(self.other)

        response = self.client.patch(
            f"/api/businesses/mine/{self.business.id}/",
            {"name": "Hijacked"},
            format="json",
        )

        self.assertEqual(response.status_code, 404)

    def test_invalid_hours_are_rejected(self):
        self.client.force_authenticate(self.owner)

        response = self.client.patch(
            f"/api/businesses/mine/{self.business.id}/",
            {
                "operating_hours": [
                    {"day": 0, "opening": "18:00", "closing": "08:00", "is_closed": False}
                ]
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)

    def test_resubmit_only_works_for_rejected_businesses(self):
        self.client.force_authenticate(self.owner)

        pending = self.client.post(f"/api/businesses/{self.business.id}/resubmit/")
        self.assertEqual(pending.status_code, 400)

        self.business.status = Status.REJECTED
        self.business.status_reason = "Blurry permit"
        self.business.save()

        response = self.client.post(f"/api/businesses/{self.business.id}/resubmit/")

        self.assertEqual(response.status_code, 200)
        self.business.refresh_from_db()
        self.assertEqual(self.business.status, Status.PENDING)
        self.assertEqual(self.business.status_reason, "")


@override_settings(MEDIA_ROOT=TEMP_MEDIA)
class DocumentTests(APITestCase):
    def setUp(self):
        self.owner = make_owner("owner@example.com")
        self.other = make_owner("other@example.com")
        self.admin = make_admin()
        self.business = make_business(self.owner, status=Status.PENDING)
        self.upload_url = f"/api/businesses/{self.business.id}/documents/upload/"

    def upload(self, user, file=None):
        self.client.force_authenticate(user)
        return self.client.post(
            self.upload_url, {"document": file or pdf()}, format="multipart"
        )

    def test_owner_can_upload_a_document(self):
        response = self.upload(self.owner)

        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(self.business.documents.count(), 1)

    def test_anonymous_cannot_upload(self):
        response = self.client.post(
            self.upload_url, {"document": pdf()}, format="multipart"
        )

        self.assertEqual(response.status_code, 401)

    def test_other_owner_cannot_upload_to_my_business(self):
        self.assertEqual(self.upload(self.other).status_code, 404)

    def test_wrong_file_type_is_rejected(self):
        bad = SimpleUploadedFile("virus.exe", b"MZ", content_type="application/octet-stream")

        self.assertEqual(self.upload(self.owner, bad).status_code, 400)

    def test_file_over_5mb_is_rejected(self):
        big = SimpleUploadedFile("big.pdf", b"0" * (5 * 1024 * 1024 + 1))

        self.assertEqual(self.upload(self.owner, big).status_code, 400)

    def test_document_limit(self):
        for _ in range(5):
            self.assertEqual(self.upload(self.owner).status_code, 201)

        self.assertEqual(self.upload(self.owner).status_code, 400)

    def test_download_permissions(self):
        self.upload(self.owner)
        document = BusinessDocument.objects.get()
        url = f"/api/businesses/documents/{document.id}/download/"

        self.client.force_authenticate(None)
        self.assertEqual(self.client.get(url).status_code, 401)

        self.client.force_authenticate(self.other)
        self.assertEqual(self.client.get(url).status_code, 404)

        self.client.force_authenticate(make_user("fan@example.com"))
        self.assertEqual(self.client.get(url).status_code, 404)

        for allowed in (self.owner, self.admin):
            self.client.force_authenticate(allowed)
            response = self.client.get(url)
            self.assertEqual(response.status_code, 200)
            self.assertEqual(b"".join(response.streaming_content), b"%PDF-1.4 test")


class AdminWorkflowTests(APITestCase):
    def setUp(self):
        self.admin = make_admin()
        self.owner = make_owner()
        self.pending = make_business(self.owner, status=Status.PENDING)

    def post(self, action, data=None, user=None):
        self.client.force_authenticate(user or self.admin)
        return self.client.post(
            f"/api/businesses/{self.pending.id}/{action}/", data or {}, format="json"
        )

    def test_normal_users_and_owners_cannot_use_admin_endpoints(self):
        for user in (make_user("fan@example.com"), self.owner):
            self.client.force_authenticate(user)
            for url in (
                "/api/businesses/admin/businesses/",
                "/api/businesses/admin/stats/",
                "/api/businesses/applications/pending/",
            ):
                self.assertEqual(self.client.get(url).status_code, 403, url)
            self.assertEqual(self.post("approve", user=user).status_code, 403)

    def test_anonymous_gets_401(self):
        self.assertEqual(self.client.get("/api/businesses/admin/stats/").status_code, 401)

    def test_django_staff_count_as_admins(self):
        staff = make_user("staff@example.com")
        staff.is_staff = True
        staff.save()
        self.client.force_authenticate(staff)

        self.assertEqual(self.client.get("/api/businesses/admin/stats/").status_code, 200)

    def test_approve_makes_it_public_and_notifies_owner(self):
        response = self.post("approve")

        self.assertEqual(response.status_code, 200)
        self.pending.refresh_from_db()
        self.assertEqual(self.pending.status, Status.APPROVED)
        self.assertIsNotNone(self.pending.reviewed_at)

        note = Notification.objects.get(user=self.owner)
        self.assertEqual(note.title, "Your listing is live")

        self.client.force_authenticate(None)
        public = self.client.get("/api/discovery/businesses/")
        self.assertEqual(public.data["count"], 1)

    def test_reject_requires_a_reason_and_tells_the_owner(self):
        self.assertEqual(self.post("reject").status_code, 400)
        self.assertEqual(self.post("reject", {"reason": "no"}).status_code, 400)

        response = self.post("reject", {"reason": "The permit photo is unreadable."})

        self.assertEqual(response.status_code, 200)
        self.pending.refresh_from_db()
        self.assertEqual(self.pending.status, Status.REJECTED)
        self.assertEqual(self.pending.status_reason, "The permit photo is unreadable.")
        self.assertIn("unreadable", Notification.objects.get(user=self.owner).message)

    def test_owner_sees_the_rejection_reason(self):
        self.post("reject", {"reason": "Please add a clearer permit."})

        self.client.force_authenticate(self.owner)
        response = self.client.get("/api/businesses/mine/")

        self.assertEqual(response.data[0]["status_reason"], "Please add a clearer permit.")

    def test_full_cycle_reject_resubmit_approve_suspend_reinstate(self):
        self.assertEqual(self.post("reject", {"reason": "Missing document."}).status_code, 200)

        self.client.force_authenticate(self.owner)
        self.assertEqual(
            self.client.post(f"/api/businesses/{self.pending.id}/resubmit/").status_code, 200
        )

        self.assertEqual(self.post("approve").status_code, 200)
        self.assertEqual(self.post("suspend", {"reason": "Reported closed."}).status_code, 200)

        self.client.force_authenticate(None)
        self.assertEqual(self.client.get("/api/discovery/businesses/").data["count"], 0)

        self.assertEqual(self.post("reinstate").status_code, 200)
        self.pending.refresh_from_db()
        self.assertEqual(self.pending.status, Status.APPROVED)
        self.assertEqual(self.pending.status_reason, "")

    def test_invalid_transitions_are_rejected(self):
        # pending -> suspend / reinstate make no sense
        self.assertEqual(self.post("suspend", {"reason": "Because."}).status_code, 400)
        self.assertEqual(self.post("reinstate").status_code, 400)

        self.post("approve")
        # approved -> approve / reject / reinstate make no sense
        self.assertEqual(self.post("approve").status_code, 400)
        self.assertEqual(self.post("reject", {"reason": "Too late."}).status_code, 400)
        self.assertEqual(self.post("reinstate").status_code, 400)

        # suspended -> approve / reject / suspend make no sense (only reinstate)
        self.assertEqual(self.post("suspend", {"reason": "Reported closed."}).status_code, 200)
        self.assertEqual(self.post("approve").status_code, 400)
        self.assertEqual(self.post("reject", {"reason": "Too late."}).status_code, 400)
        self.assertEqual(self.post("suspend", {"reason": "Again."}).status_code, 400)

    def test_wrong_state_actions_change_nothing(self):
        self.post("reinstate")  # pending business: must be refused

        self.pending.refresh_from_db()
        self.assertEqual(self.pending.status, Status.PENDING)
        self.assertEqual(Notification.objects.count(), 0)

    def test_unknown_business_returns_404(self):
        self.client.force_authenticate(self.admin)

        response = self.client.post("/api/businesses/99999/approve/", {}, format="json")

        self.assertEqual(response.status_code, 404)

    def test_admin_list_filters_by_status_and_search(self):
        approved = make_business(make_owner("second@example.com"), name="Brew Lab")
        self.client.force_authenticate(self.admin)

        everything = self.client.get("/api/businesses/admin/businesses/")
        self.assertEqual(everything.data["count"], 2)

        only_pending = self.client.get("/api/businesses/admin/businesses/?status=PENDING")
        self.assertEqual([b["id"] for b in only_pending.data["results"]], [self.pending.id])

        by_name = self.client.get("/api/businesses/admin/businesses/?q=brew")
        self.assertEqual([b["id"] for b in by_name.data["results"]], [approved.id])

        by_owner = self.client.get("/api/businesses/admin/businesses/?q=second@")
        self.assertEqual([b["id"] for b in by_owner.data["results"]], [approved.id])

    def test_admin_list_shows_owner_details(self):
        self.client.force_authenticate(self.admin)

        response = self.client.get("/api/businesses/admin/businesses/?status=PENDING")

        owner = response.data["results"][0]["owner"]
        self.assertEqual(owner["email"], "owner@example.com")

    def test_stats(self):
        make_business(make_owner("second@example.com"), name="Brew Lab")
        self.client.force_authenticate(self.admin)

        response = self.client.get("/api/businesses/admin/stats/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["businesses"]["PENDING"], 1)
        self.assertEqual(response.data["businesses"]["APPROVED"], 1)
        self.assertEqual(response.data["businesses"]["SUSPENDED"], 0)
        self.assertEqual(response.data["users"]["business_owners"], 2)
