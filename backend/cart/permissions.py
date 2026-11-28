
from rest_framework.permissions import BasePermission


class IsCustomer(BasePermission):
    message = "Only customer accounts can access this feature."

    def has_permission(self, request, view):
        return (
            bool(request.user and request.user.is_authenticated)
            and request.user.role == "customer"
            and not request.user.is_staff
        )
