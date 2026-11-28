
from rest_framework.permissions import BasePermission


class IsCustomer(BasePermission):
    message = "Only customer accounts can access orders."

    def has_permission(self, request, view):
        return (
            bool(request.user and request.user.is_authenticated)
            and request.user.role == "customer"
            and not request.user.is_staff
        )
class IsCustomer(BasePermission):
    def has_permission(self, request, view):
        return (
            request.user
            and request.user.is_authenticated
            and request.user.role == "customer"
            and not request.user.is_staff
        )


class IsStoreAdmin(BasePermission):
    def has_permission(self, request, view):
        return (
            request.user
            and request.user.is_authenticated
            and request.user.is_staff
        )