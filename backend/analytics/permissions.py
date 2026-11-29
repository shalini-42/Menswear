
from rest_framework.permissions import BasePermission


class IsStoreAdmin(BasePermission):
    """
    Allows access only to authenticated staff administrators.
    """

    def has_permission(self, request, view):
        return (
            request.user
            and request.user.is_authenticated
            and request.user.is_staff
        )
