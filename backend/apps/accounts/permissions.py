from rest_framework.permissions import BasePermission


def is_admin_user(user):
    """Staff/superusers and users with the ADMIN role count as admins."""
    return bool(
        user
        and user.is_authenticated
        and (user.is_staff or getattr(user, "role", None) == "ADMIN")
    )


class IsAdministrator(BasePermission):
    """
    Allows access to authenticated staff members
    or users with the ADMIN role.
    """

    message = "Only administrators can perform this action."

    def has_permission(self, request, view):
        return is_admin_user(request.user)
