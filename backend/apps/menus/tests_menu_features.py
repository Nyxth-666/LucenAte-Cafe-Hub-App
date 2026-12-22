"""Menu categories, size prices and product photos."""

import hashlib
from unittest import mock

from django.test import override_settings
from rest_framework.test import APITestCase

from apps.businesses.models import Business
from apps.factories import make_admin, make_business, make_owner, make_user

from .models import MenuItem, MenuItemSize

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


class MenuTestBase(APITestCase):
    def setUp(self):
        self.owner = make_owner()
        self.business = make_business(self.owner, name="Brew Lab")
        self.url = f"/api/menus/businesses/{self.business.id}/"
        self.client.force_authenticate(self.owner)

    def post(self, **overrides):
        data = {"name": "Iced Latte", "category": "COFFEE", "price": "120"}
        data.update(overrides)
        # None means "leave it out", like a real client would.
        data = {key: value for key, value in data.items() if value is not None}
        return self.client.post(self.url, data, format="json")


class MenuCategoryTests(MenuTestBase):
    def test_the_requested_categories_exist(self):
        wanted = {"COFFEE", "NON_COFFEE", "BEVERAGES", "FOOD", "SNACKS", "DESSERTS", "MEAL"}

        self.assertTrue(wanted <= set(MenuItem.Category.values))

    def test_every_category_can_be_used(self):
        for value in MenuItem.Category.values:
            self.assertEqual(self.post(name=f"Item {value}", category=value).status_code, 201, value)

        self.assertEqual(MenuItem.objects.count(), len(MenuItem.Category.values))

    def test_the_old_drinks_category_is_gone(self):
        self.assertEqual(self.post(category="DRINKS").status_code, 400)

    def test_unknown_categories_are_rejected(self):
        self.assertEqual(self.post(category="PIZZA").status_code, 400)

    def test_category_defaults_to_others(self):
        response = self.client.post(self.url, {"name": "Mystery", "price": "10"}, format="json")

        self.assertEqual(response.data["category"], "OTHERS")

    def test_category_can_be_changed(self):
        item_id = self.post(category="FOOD").data["id"]

        response = self.client.patch(f"/api/menus/{item_id}/", {"category": "MEAL"}, format="json")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(MenuItem.objects.get().category, "MEAL")


class MenuSizeTests(MenuTestBase):
    SIZES = [{"label": "Large", "price": "105"}, {"label": "Small", "price": "55"}]

    def test_sizes_are_saved_cheapest_first_and_price_is_the_lowest(self):
        response = self.post(name="Spanish Latte", sizes=self.SIZES, price=None)

        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual([s["label"] for s in response.data["sizes"]], ["Small", "Large"])
        self.assertEqual(response.data["price"], "55.00")

    def test_a_typed_price_is_ignored_when_sizes_are_given(self):
        response = self.post(sizes=self.SIZES, price="999")

        self.assertEqual(response.data["price"], "55.00")

    def test_price_or_sizes_is_required(self):
        response = self.client.post(self.url, {"name": "Free?", "category": "FOOD"}, format="json")

        self.assertEqual(response.status_code, 400)
        self.assertIn("price", response.data)

    def test_an_item_without_sizes_still_works(self):
        response = self.post()

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["sizes"], [])

    def test_sending_sizes_on_update_replaces_them(self):
        item_id = self.post(sizes=self.SIZES).data["id"]

        response = self.client.patch(
            f"/api/menus/{item_id}/",
            {"sizes": [{"label": "Regular", "price": "70"}, {"label": "Grande", "price": "90"}]},
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual([s["label"] for s in response.data["sizes"]], ["Regular", "Grande"])
        self.assertEqual(response.data["price"], "70.00")
        self.assertEqual(MenuItemSize.objects.count(), 2)

    def test_updating_without_sizes_keeps_them(self):
        item_id = self.post(sizes=self.SIZES).data["id"]

        self.client.patch(f"/api/menus/{item_id}/", {"is_available": False}, format="json")

        self.assertEqual(MenuItemSize.objects.count(), 2)

    def test_sizes_can_be_removed(self):
        item_id = self.post(sizes=self.SIZES).data["id"]

        response = self.client.patch(
            f"/api/menus/{item_id}/", {"sizes": [], "price": "80"}, format="json"
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(MenuItemSize.objects.count(), 0)
        self.assertEqual(response.data["price"], "80.00")

    def test_bad_sizes_are_rejected(self):
        cases = {
            "duplicate name": [{"label": "Small", "price": "50"}, {"label": "small", "price": "60"}],
            "blank name": [{"label": "  ", "price": "50"}],
            "negative price": [{"label": "Small", "price": "-5"}],
            "too many": [{"label": f"Size {i}", "price": "10"} for i in range(7)],
        }

        for name, sizes in cases.items():
            self.assertEqual(self.post(sizes=sizes).status_code, 400, name)

        self.assertEqual(MenuItem.objects.count(), 0)

    def test_visitors_see_the_sizes(self):
        self.post(name="Spanish Latte", sizes=self.SIZES)
        self.client.force_authenticate(None)

        response = self.client.get(self.url)

        self.assertEqual(response.data[0]["sizes"][1], {"id": mock.ANY, "label": "Large", "price": "105.00"})

    def test_deleting_an_item_deletes_its_sizes(self):
        item_id = self.post(sizes=self.SIZES).data["id"]

        self.client.delete(f"/api/menus/{item_id}/")

        self.assertEqual(MenuItemSize.objects.count(), 0)


@override_settings(**CLOUD)
class MenuPhotoTests(MenuTestBase):
    def photo(self, name="latte", business=None, folder="menu"):
        business = business or self.business
        public_id = f"lucenate/businesses/{business.id}/{folder}/{name}" if folder else f"lucenate/businesses/{business.id}/{name}"
        return {
            "image_url": f"https://res.cloudinary.com/democloud/image/upload/v1/{public_id}.jpg",
            "image_public_id": public_id,
        }

    def test_signature_for_menu_photos_uses_the_menu_folder(self):
        response = self.client.get(f"/api/businesses/{self.business.id}/images/signature/", {"folder": "menu"})

        self.assertEqual(response.status_code, 200)
        folder = f"lucenate/businesses/{self.business.id}/menu"
        expected = hashlib.sha1(
            f"folder={folder}&timestamp={response.data['timestamp']}topsecret".encode()
        ).hexdigest()
        self.assertEqual(response.data["folder"], folder)
        self.assertEqual(response.data["signature"], expected)

    def test_signature_without_a_folder_is_unchanged(self):
        response = self.client.get(f"/api/businesses/{self.business.id}/images/signature/")

        self.assertEqual(response.data["folder"], f"lucenate/businesses/{self.business.id}")

    def test_unknown_signature_folder_is_refused(self):
        response = self.client.get(f"/api/businesses/{self.business.id}/images/signature/", {"folder": "../x"})

        self.assertEqual(response.status_code, 400)

    def test_item_can_be_created_with_a_photo(self):
        response = self.post(**self.photo())

        self.assertEqual(response.status_code, 201, response.data)
        item = MenuItem.objects.get()
        self.assertTrue(item.image_url.endswith("latte.jpg"))
        self.assertEqual(item.image_public_id, f"lucenate/businesses/{self.business.id}/menu/latte")
        self.assertEqual(response.data["image_url"], item.image_url)

    def test_the_photo_must_come_from_this_businesss_menu_folder(self):
        other = make_business(make_owner("other@example.com"), name="Other")
        bad = {
            "the business photo folder": self.photo(folder=""),
            "another business": self.photo(business=other),
            "path trick": {
                "image_url": "https://res.cloudinary.com/democloud/image/upload/v1/lucenate/businesses/1/menu/../../x.jpg",
                "image_public_id": f"lucenate/businesses/{self.business.id}/menu/../../x",
            },
            "another host": {
                "image_url": "https://evil.example.com/x.jpg",
                "image_public_id": f"lucenate/businesses/{self.business.id}/menu/x",
            },
        }

        for name, photo in bad.items():
            self.assertEqual(self.post(**photo).status_code, 400, name)

        self.assertEqual(MenuItem.objects.count(), 0)

    def test_url_and_public_id_must_come_together(self):
        self.assertEqual(self.post(image_url=self.photo()["image_url"]).status_code, 400)
        self.assertEqual(self.post(image_public_id="lucenate/x").status_code, 400)

    @override_settings(**NOT_CONFIGURED)
    def test_photos_return_503_when_cloudinary_is_not_set_up_but_plain_items_still_work(self):
        self.assertEqual(self.post(**self.photo()).status_code, 503)
        self.assertEqual(self.post().status_code, 201)

    def test_replacing_a_photo_deletes_the_old_one(self):
        item_id = self.post(**self.photo("old")).data["id"]

        with mock.patch("apps.menus.views.cloud_images.delete_asset") as delete_asset:
            response = self.client.patch(f"/api/menus/{item_id}/", self.photo("new"), format="json")

        self.assertEqual(response.status_code, 200, response.data)
        delete_asset.assert_called_once_with(f"lucenate/businesses/{self.business.id}/menu/old")
        self.assertTrue(MenuItem.objects.get().image_url.endswith("new.jpg"))

    def test_removing_a_photo_deletes_it_and_clears_the_fields(self):
        item_id = self.post(**self.photo("old")).data["id"]

        with mock.patch("apps.menus.views.cloud_images.delete_asset") as delete_asset:
            response = self.client.patch(
                f"/api/menus/{item_id}/", {"image_url": "", "image_public_id": ""}, format="json"
            )

        self.assertEqual(response.status_code, 200, response.data)
        delete_asset.assert_called_once()
        item = MenuItem.objects.get()
        self.assertEqual((item.image_url, item.image_public_id), ("", ""))

    def test_editing_something_else_does_not_touch_the_photo(self):
        item_id = self.post(**self.photo("keep")).data["id"]

        with mock.patch("apps.menus.views.cloud_images.delete_asset") as delete_asset:
            self.client.patch(f"/api/menus/{item_id}/", {"name": "Renamed"}, format="json")

        delete_asset.assert_not_called()
        self.assertTrue(MenuItem.objects.get().image_url.endswith("keep.jpg"))

    def test_deleting_an_item_deletes_its_photo_but_only_if_it_has_one(self):
        with_photo = self.post(name="A", **self.photo("a")).data["id"]
        without = self.post(name="B").data["id"]

        with mock.patch("apps.menus.views.cloud_images.delete_asset") as delete_asset:
            self.client.delete(f"/api/menus/{without}/")
            delete_asset.assert_not_called()
            self.client.delete(f"/api/menus/{with_photo}/")

        delete_asset.assert_called_once_with(f"lucenate/businesses/{self.business.id}/menu/a")

    def test_public_menu_exposes_photo_urls_but_the_item_still_lists(self):
        self.post(**self.photo())
        self.client.force_authenticate(None)

        item = self.client.get(self.url).data[0]

        self.assertTrue(item["image_url"].startswith("https://res.cloudinary.com/democloud/"))

    def test_admin_can_add_menu_photos_to_a_listing_with_no_owner(self):
        managed = make_business(None, name="Admin Listed")
        self.client.force_authenticate(make_admin())
        public_id = f"lucenate/businesses/{managed.id}/menu/sinigang"

        response = self.client.post(
            f"/api/menus/businesses/{managed.id}/",
            {
                "name": "Sinigang",
                "category": "MEAL",
                "price": "180",
                "image_url": f"https://res.cloudinary.com/democloud/image/upload/v1/{public_id}.jpg",
                "image_public_id": public_id,
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201, response.data)

    def test_other_owners_cannot_set_photos_on_my_items(self):
        item_id = self.post().data["id"]
        self.client.force_authenticate(make_owner("other@example.com"))

        response = self.client.patch(f"/api/menus/{item_id}/", self.photo(), format="json")

        self.assertEqual(response.status_code, 404)
