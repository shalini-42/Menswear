
from rest_framework.routers import DefaultRouter

from .views import CategoryViewSet, SubCategoryViewSet

from django.urls import path
from .views import (
    CategoryListCreateView,
    CategoryDetailView,
    SubCategoryListCreateView,
    SubCategoryDetailView,
)

router = DefaultRouter()

router.register(
    "categories",
    CategoryViewSet,
    basename="categories"
)

router.register(
    "subcategories",
    SubCategoryViewSet,
    basename="subcategories"
)

urlpatterns = [
    path("", CategoryListCreateView.as_view(), name="category-list-create"),
    path("<int:pk>/", CategoryDetailView.as_view(), name="category-detail"),

    path("subcategories/", SubCategoryListCreateView.as_view(), name="subcategory-list-create"),
    path("subcategories/<int:pk>/", SubCategoryDetailView.as_view(), name="subcategory-detail"),
]

urlpatterns = router.urls
