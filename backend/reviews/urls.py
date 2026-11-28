
from django.urls import path

from .views import (
    ReviewListCreateView,
    ReviewDetailView,
    MyReviewListView,
    ReviewHelpfulView,
    ProductReviewSummaryView,
    AdminReviewListView,
    AdminReviewDetailView,
    MyReviewsView,
)

urlpatterns = [
    # Customer reviews
    path(
        "reviews/",
        ReviewListCreateView.as_view(),
        name="review-list-create",
    ),
    path(
        "reviews/<int:pk>/",
        ReviewDetailView.as_view(),
        name="review-detail",
    ),
    path(
        "reviews/<int:pk>/helpful/",
        ReviewHelpfulView.as_view(),
        name="review-helpful",
    ),
    path(
        "reviews/summary/",
        ProductReviewSummaryView.as_view(),
        name="product-review-summary",
    ),

    # Admin review management
    path(
        "admin/reviews/",
        AdminReviewListView.as_view(),
        name="admin-review-list",
    ),
    path(
        "admin/reviews/<int:pk>/",
        AdminReviewDetailView.as_view(),
        name="admin-review-detail",
    ),
    path(
    "reviews/",
    MyReviewListView.as_view(),
    name="my-review-list",
),
path("reviews/mine/", MyReviewsView.as_view(), name="my-reviews"),
path("reviews/<int:pk>/", ReviewDetailView.as_view(), name="review-detail"),

]
