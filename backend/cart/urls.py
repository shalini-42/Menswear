
from django.urls import path

from .views import (
    CartListCreateView,
    CartItemDetailView,
    WishlistListCreateView,
    WishlistItemDetailView,
)

urlpatterns = [
    path("cart/", CartListCreateView.as_view(), name="cart-list-create"),
    path("cart/<int:pk>/", CartItemDetailView.as_view(), name="cart-detail"),

    path("wishlist/", WishlistListCreateView.as_view(), name="wishlist-list-create"),
    path(
        "wishlist/<int:pk>/",
        WishlistItemDetailView.as_view(),
        name="wishlist-detail"
    ),
]
