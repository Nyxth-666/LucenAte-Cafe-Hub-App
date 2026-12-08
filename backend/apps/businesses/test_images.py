import hashlib
from unittest import mock

from django.test import override_settings
from rest_framework.test import APITestCase

from apps.factories import make_admin, make_business, make_owner, make_user

from .models import Business, BusinessImage

CLOUD = {
    "CLOUDINARY_CLOUD_NAME": "democloud",
    "CLOUDINARY_API_KEY": "123456",
    "CLOUDINARY_API_SECRET": "topsecret",
}
NOT_CONFIGURED = {
    "CLOUDINARY_CLOUD_NAME": "",
    "CLOUDINARY_API_KEY": "",
    "CLOUDINARY_API_SECRET": "",
}


def image_payload(business_id, name="abc"):
    public_id = f"lucenate/businesses/{business_id}/{name}"
    return {
        "url": f"https://res.cloudinary.com/democloud/image/upload/v1/{public_id}.jpg",
        "public_id": public_id,
    }


@override_settings(**CLOUD)
class BusinessImageTests(APITestCase):
    def setUp(self):
        self.owner = make_owner("owner@example.com")
        self.other = make_owner("other@example.com")
        self.business = make_business(self.owner, status=Business.Status.PENDING)
        self.sig_url = f"/api/businesses/{self.business.id}/images/signature/"
        self.create_url = f"/api/businesses/{self.business.id}/images/"

    def add(self, name="abc", user=None, payload=None):
        self.client.force_authenticate(user or self.owner)
        return self.client.post(
            self.create_url, payload or image_payload(self.business.id, name), format="json"
        )

    # ---- signature ----
    def test_signature_requires_login(self):
        self.assertEqual(self.client.get(self.sig_url).status_code, 401)

    def test_only_the_owner_can_get_a_signature(self):
        self.client.force_authenticate(self.other)

        self.assertEqual(self.client.get(self.sig_url).status_code, 404)

    def test_signature_is_correct_and_never_exposes_the_secret(self):
        self.client.force_authenticate(self.owner)

        response = self.client.get(self.sig_url)

        self.assertEqual(response.status_code, 200)
        data = response.data
        folder = f"lucenate/businesses/{self.business.id}"
        expected = hashlib.sha1(
            f"folder={folder}&timestamp={data['timestamp']}topsecret".encode()
        ).hexdigest()
        self.assertEqual(data["signature"], expected)
        self.assertEqual(data["folder"], folder)
        self.assertEqual(data["cloud_name"], "democloud")
        self.assertEqual(data["api_key"], "123456")
        self.assertNotIn("topsecret", str(data))

    @override_settings(**NOT_CONFIGURED)
    def test_signature_and_create_return_503_when_cloudinary_is_not_set_up(self):
        self.client.force_authenticate(self.owner)

        self.assertEqual(self.client.get(self.sig_url).status_code, 503)
        self.assertEqual(self.add().status_code, 503)

    # ---- recording a photo ----
    def test_first_photo_becomes_the_cover(self):
        first = self.add("one")
        second = self.add("two")

        self.assertEqual(first.status_code, 201, first.data)
        self.assertTrue(first.data["is_cover"])
        self.assertFalse(second.data["is_cover"])
        self.assertEqual(self.business.images.count(), 2)

    def test_photo_must_be_on_our_cloudinary_account(self):
        payload = image_payload(self.business.id)
        payload["url"] = "https://evil.example.com/" + payload["public_id"] + ".jpg"

        self.assertEqual(self.add(payload=payload).status_code, 400)

    def test_photo_must_be_in_this_businesss_folder(self):
        payload = image_payload(self.business.id + 1)  # someone else's folder

        self.assertEqual(self.add(payload=payload).status_code, 400)

    def test_photo_url_must_match_its_public_id(self):
        payload = image_payload(self.business.id)
        payload["public_id"] = f"lucenate/businesses/{self.business.id}/other"

        self.assertEqual(self.add(payload=payload).status_code, 400)

    def test_path_tricks_are_rejected(self):
        public_id = f"lucenate/businesses/{self.business.id}/../{self.business.id + 1}/x"
        payload = {
            "url": f"https://res.cloudinary.com/democloud/image/upload/{public_id}.jpg",
            "public_id": public_id,
        }

        self.assertEqual(self.add(payload=payload).status_code, 400)

    def test_other_owner_cannot_add_photos_to_my_business(self):
        self.assertEqual(self.add(user=self.other).status_code, 404)

    def test_photo_limit(self):
        for i in range(8):
            self.assertEqual(self.add(f"p{i}").status_code, 201)

        self.assertEqual(self.add("extra").status_code, 400)

    # ---- cover + delete ----
    def test_choose_a_different_cover(self):
        self.add("one")
        second = self.add("two")
        self.client.force_authenticate(self.owner)

        response = self.client.patch(
            f"/api/businesses/images/{second.data['id']}/", {"is_cover": True}, format="json"
        )

        self.assertEqual(response.status_code, 200)
        covers = list(self.business.images.filter(is_cover=True))
        self.assertEqual([c.id for c in covers], [second.data["id"]])

    def test_cannot_unset_the_cover_directly(self):
        first = self.add("one")

        response = self.client.patch(
            f"/api/businesses/images/{first.data['id']}/", {"is_cover": False}, format="json"
        )

        self.assertEqual(response.status_code, 400)

    def test_delete_removes_the_photo_from_cloudinary_and_promotes_a_new_cover(self):
        first = self.add("one")
        second = self.add("two")
        self.client.force_authenticate(self.owner)

        with mock.patch("apps.businesses.views.cloud_images.delete_asset") as delete_asset:
            response = self.client.delete(f"/api/businesses/images/{first.data['id']}/")

        self.assertEqual(response.status_code, 204)
        delete_asset.assert_called_once_with(first.data["public_id"])
        remaining = BusinessImage.objects.get()
        self.assertEqual(remaining.id, second.data["id"])
        self.assertTrue(remaining.is_cover)

    def test_other_owner_cannot_change_or_delete_my_photos(self):
        first = self.add("one")
        self.client.force_authenticate(self.other)

        self.assertEqual(
            self.client.patch(
                f"/api/businesses/images/{first.data['id']}/", {"is_cover": True}, format="json"
            ).status_code,
            404,
        )
        self.assertEqual(
            self.client.delete(f"/api/businesses/images/{first.data['id']}/").status_code, 404
        )

    # ---- where photos show up ----
    def test_owner_sees_their_photos(self):
        self.add("one")
        self.client.force_authenticate(self.owner)

        response = self.client.get("/api/businesses/mine/")

        self.assertEqual(len(response.data[0]["images"]), 1)

    def test_public_discovery_exposes_cover_image_and_gallery(self):
        live = make_business(self.owner, name="Live Cafe")
        BusinessImage.objects.create(
            business=live, url="https://res.cloudinary.com/democloud/a.jpg",
            public_id="lucenate/businesses/x/a", is_cover=False,
        )
        BusinessImage.objects.create(
            business=live, url="https://res.cloudinary.com/democloud/b.jpg",
            public_id="lucenate/businesses/x/b", is_cover=True,
        )
        bare = make_business(self.owner, name="No Photos")
        self.client.force_authenticate(None)

        listing = {b["name"]: b for b in self.client.get("/api/discovery/businesses/").data["results"]}
        self.assertEqual(listing["Live Cafe"]["cover_image"], "https://res.cloudinary.com/democloud/b.jpg")
        self.assertIsNone(listing["No Photos"]["cover_image"])

        detail = self.client.get(f"/api/discovery/businesses/{live.id}/")
        self.assertEqual(len(detail.data["images"]), 2)
        self.assertNotIn("public_id", detail.data["images"][0])
        self.assertTrue(detail.data["images"][0]["is_cover"])  # cover sorts first
        self.assertEqual(bare.images.count(), 0)


class AdminBusinessDetailTests(APITestCase):
    def setUp(self):
        self.admin = make_admin()
        self.owner = make_owner()
        self.business = make_business(self.owner, status=Business.Status.PENDING)
        self.url = f"/api/businesses/admin/businesses/{self.business.id}/"

    def test_admin_sees_full_details_for_any_status(self):
        self.client.force_authenticate(self.admin)

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["status"], "PENDING")
        self.assertEqual(response.data["owner"]["email"], "owner@example.com")
        self.assertIn("documents", response.data)
        self.assertIn("images", response.data)
        self.assertEqual(len(response.data["locations"]), 1)

    def test_non_admins_are_refused(self):
        self.client.force_authenticate(self.owner)
        self.assertEqual(self.client.get(self.url).status_code, 403)

        self.client.force_authenticate(make_user("fan@example.com"))
        self.assertEqual(self.client.get(self.url).status_code, 403)

        self.client.force_authenticate(None)
        self.assertEqual(self.client.get(self.url).status_code, 401)

    def test_unknown_business_is_404(self):
        self.client.force_authenticate(self.admin)

        self.assertEqual(
            self.client.get("/api/businesses/admin/businesses/99999/").status_code, 404
        )
