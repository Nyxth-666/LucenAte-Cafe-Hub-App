"""
Business status rules in ONE place.

Every status change (admin API, owner resubmit, Django admin) goes through
here so the rules and the owner notifications can never get out of sync.
"""

from django.utils import timezone

from apps.notifications.services import notify

from .models import Business

Status = Business.Status

PENDING = Status.PENDING.value
APPROVED = Status.APPROVED.value
REJECTED = Status.REJECTED.value
SUSPENDED = Status.SUSPENDED.value

# current status -> statuses it may move to (plain strings, as stored in the DB)
ALLOWED_TRANSITIONS = {
    PENDING: {APPROVED, REJECTED},
    REJECTED: {PENDING},   # owner fixes things and resubmits
    APPROVED: {SUSPENDED},
    SUSPENDED: {APPROVED},  # admin reinstates
}


class InvalidTransition(Exception):
    pass


def announce_status(business):
    """Tell the owner about the business's CURRENT status."""
    if business.owner is None:
        return  # admin-managed listing: there's nobody to notify

    name = business.name
    reason = business.status_reason

    if business.status == APPROVED:
        notify(
            business.owner,
            "Your listing is live",
            f"{name} has been approved and is now visible on LucenAte.",
            business,
        )
    elif business.status == REJECTED:
        notify(
            business.owner,
            f"{name} wasn’t approved",
            f"Reason: {reason}" if reason else "Please review your details and resubmit.",
            business,
        )
    elif business.status == SUSPENDED:
        notify(
            business.owner,
            f"{name} was suspended",
            f"Reason: {reason}" if reason else "Contact lucenate@gmail.com for help.",
            business,
        )


def transition(business, new_status, reason=""):
    """
    Move a business to `new_status` if the rules allow it.
    Raises InvalidTransition otherwise.
    """
    allowed = ALLOWED_TRANSITIONS.get(business.status, set())

    if new_status not in allowed:
        raise InvalidTransition(
            f"A {business.get_status_display().lower()} business "
            f"can\u2019t be changed to {Status(new_status).label.lower()}."
        )

    business.status = new_status
    business.status_reason = (
        reason.strip() if new_status in (REJECTED, SUSPENDED) else ""
    )
    # Resubmitting puts it back in the queue, so it has no review date yet.
    business.reviewed_at = None if new_status == PENDING else timezone.now()

    business.save(update_fields=["status", "status_reason", "reviewed_at", "updated_at"])

    announce_status(business)
    return business
