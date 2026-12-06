from rest_framework.test import APITestCase

from apps.factories import make_user

from .models import Notification
from .services import notify

URL = "/api/notifications/"


class NotificationTests(APITestCase):
    def setUp(self):
        self.user = make_user("joe@example.com")
        self.stranger = make_user("stranger@example.com")
        self.first = notify(self.user, "First", "one")
        self.second = notify(self.user, "Second", "two")
        notify(self.stranger, "Not yours")

    def test_requires_login(self):
        self.assertEqual(self.client.get(URL).status_code, 401)

    def test_lists_only_my_notifications_newest_first(self):
        self.client.force_authenticate(self.user)

        response = self.client.get(URL)

        self.assertEqual(
            [n["title"] for n in response.data["results"]], ["Second", "First"]
        )

    def test_unread_count_and_filter(self):
        self.client.force_authenticate(self.user)
        self.assertEqual(self.client.get(f"{URL}unread-count/").data, {"unread": 2})

        self.client.post(f"{URL}{self.first.id}/read/")

        self.assertEqual(self.client.get(f"{URL}unread-count/").data, {"unread": 1})
        unread = self.client.get(URL, {"unread": "true"})
        self.assertEqual([n["title"] for n in unread.data["results"]], ["Second"])

    def test_mark_all_read(self):
        self.client.force_authenticate(self.user)

        response = self.client.post(f"{URL}read-all/")

        self.assertEqual(response.data, {"marked_read": 2})
        self.assertEqual(self.client.get(f"{URL}unread-count/").data, {"unread": 0})
        # someone else's notification is untouched
        self.assertEqual(Notification.objects.filter(is_read=False).count(), 1)

    def test_cannot_mark_someone_elses_notification(self):
        self.client.force_authenticate(self.stranger)

        self.assertEqual(self.client.post(f"{URL}{self.first.id}/read/").status_code, 404)
