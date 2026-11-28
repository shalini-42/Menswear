
from rest_framework.permissions import BasePermission


class IsCustomer(BasePermission):
    def has_permission(self, request, view):
        return (
            request.user
            and request.user.is_authenticated
            and request.user.role == "customer"
            and not request.user.is_staff
        )


class IsReviewOwner(BasePermission):
    def has_object_permission(self, request, view, obj):
        return (
            obj.user_id == request.user.id
            or request.user.is_staff
        )
