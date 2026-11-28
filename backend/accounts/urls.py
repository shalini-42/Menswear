
from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView

from .views import (
    CustomerRegisterView,
    CustomerLoginView,
    CustomerProfileView,
    AdminLoginView,
    AdminCustomerListView,
    AdminCustomerDetailView,
)

urlpatterns = [
    path("register/", CustomerRegisterView.as_view(), name="customer-register"),
    path("login/", CustomerLoginView.as_view(), name="customer-login"),
    path("token/refresh/", TokenRefreshView.as_view(), name="token-refresh"),
    path("profile/", CustomerProfileView.as_view(), name="customer-profile"),
    path("admin/login/", AdminLoginView.as_view(), name="admin-login"),

    # Admin customer management
    path(
        "admin/customers/",
        AdminCustomerListView.as_view(),
        name="admin-customer-list"
    ),
    path(
        "admin/customers/<int:pk>/",
        AdminCustomerDetailView.as_view(),
        name="admin-customer-detail"
    ),
]
