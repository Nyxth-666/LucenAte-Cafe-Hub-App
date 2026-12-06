from .models import Notification


def notify(user, title, message="", business=None):
    """Create one notification. Safe to call from anywhere."""
    return Notification.objects.create(
        user=user,
        business=business,
        title=title,
        message=message,
    )
