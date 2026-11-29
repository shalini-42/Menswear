
from django.urls import path

from .views import (
    AdminDashboardOverviewView,
    AdminSalesAnalyticsView,
    AdminProductAnalyticsView,
    AdminCustomerAnalyticsView,
    AdminOrderAnalyticsView,
    AdminReviewAnalyticsView,
)


urlpatterns = [
    path(
        "dashboard/",
        AdminDashboardOverviewView.as_view(),
        name="admin-dashboard-overview",
    ),
    path(
        "sales/",
        AdminSalesAnalyticsView.as_view(),
        name="admin-sales-analytics",
    ),
     path(
        "products/",
        AdminProductAnalyticsView.as_view(),
        name="admin-product-analytics",
    ),
    path("customers/", AdminCustomerAnalyticsView.as_view(), name="admin-customer-analytics"),
    path("orders/", AdminOrderAnalyticsView.as_view(), name="admin-order-analytics"),
    path("reviews/", AdminReviewAnalyticsView.as_view(), name="admin-review-analytics"),
]
