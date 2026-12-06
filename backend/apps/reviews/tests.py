from django.core.cache import cache
from rest_framework.test import APITestCase

from apps.businesses.models import Business
from apps.factories import make_business, make_owner, make_user
from apps.notifications.models import Notification

from .models import Review


class ReviewTests(APITestCase):
    def setUp(self):
        cache.clear()
        self.owner = make_owner()
        self.fan = make_user("fan@example.com", first_name="Juan", last_name="Dela Cruz")
        self.business = make_business(self.owner)
        self.url = f"/api/reviews/businesses/{self.business.id}/"

    def review(self, user=None, rating=5, comment="Great coffee!", url=None):
        self.client.force_authenticate(user or self.fan)
        return self.client.post(
            url or self.url, {"rating": rating, "comment": comment}, format="json"
        )

    def test_reviews_are_public_to_read(self):
        Review.objects.create(user=self.fan, business=self.business, rating=5, comment="Nice")

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 1)
        self.assertEqual(response.data["results"][0]["reviewer_name"], "Juan D.")

    def test_must_be_logged_in_to_review(self):
        response = self.client.post(self.url, {"rating": 5, "comment": "x"}, format="json")

        self.assertEqual(response.status_code, 401)

    def test_user_can_review_and_owner_is_notified(self):
        response = self.review()

        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(Review.objects.get().user, self.fan)

        note = Notification.objects.get(user=self.owner)
        self.assertIn("Daily Joe", note.title)
        self.assertIn("5/5", note.message)

    def test_second_review_for_same_business_is_a_clean_400_not_a_crash(self):
        self.review()

        response = self.review(rating=1)

        self.assertEqual(response.status_code, 400)
        self.assertEqual(Review.objects.count(), 1)

    def test_owner_cannot_review_their_own_business(self):
        self.assertEqual(self.review(user=self.owner).status_code, 403)

    def test_unknown_business_is_404_not_500(self):
        response = self.review(url="/api/reviews/businesses/99999/")

        self.assertEqual(response.status_code, 404)

    def test_cannot_review_a_business_that_is_not_public(self):
        for status in (Business.Status.PENDING, Business.Status.SUSPENDED, Business.Status.REJECTED):
            hidden = make_business(self.owner, name=f"Hidden {status}", status=status)

            response = self.review(url=f"/api/reviews/businesses/{hidden.id}/")

            self.assertEqual(response.status_code, 404, status)

    def test_rating_must_be_between_1_and_5(self):
        for bad in (0, 6, -1):
            self.assertEqual(self.review(rating=bad).status_code, 400, bad)

    def test_comment_is_required(self):
        response = self.review(comment="")

        self.assertEqual(response.status_code, 400)

    def test_user_can_edit_and_delete_their_own_review(self):
        self.review()
        review = Review.objects.get()
        self.client.force_authenticate(self.fan)

        edited = self.client.patch(
            f"/api/reviews/{review.id}/", {"rating": 3}, format="json"
        )
        self.assertEqual(edited.status_code, 200)
        review.refresh_from_db()
        self.assertEqual(review.rating, 3)

        deleted = self.client.delete(f"/api/reviews/{review.id}/")
        self.assertEqual(deleted.status_code, 204)
        self.assertEqual(Review.objects.count(), 0)

    def test_user_cannot_touch_someone_elses_review(self):
        self.review()
        review = Review.objects.get()
        self.client.force_authenticate(make_user("stranger@example.com"))

        self.assertEqual(
            self.client.patch(f"/api/reviews/{review.id}/", {"rating": 1}, format="json").status_code,
            404,
        )
        self.assertEqual(self.client.delete(f"/api/reviews/{review.id}/").status_code, 404)

    def test_reviews_of_non_public_businesses_are_hidden(self):
        hidden = make_business(self.owner, name="Hidden", status=Business.Status.PENDING)
        Review.objects.create(user=self.fan, business=hidden, rating=5, comment="x")

        response = self.client.get(f"/api/reviews/businesses/{hidden.id}/")

        self.assertEqual(response.data["count"], 0)
