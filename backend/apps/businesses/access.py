from django.shortcuts import get_object_or_404

from apps.accounts.permissions import is_admin_user

from .models import Business


def manageable_business(user, business_id):
    """
    The business this user may edit (menu, photos, ...), or a 404.

    Owners get their own businesses. Admins get ANY business, including
    admin-managed listings that have no owner at all.
    """
    if is_admin_user(user):
        queryset = Business.objects.all()
    else:
        queryset = Business.objects.filter(owner=user)

    return get_object_or_404(queryset, id=business_id)
