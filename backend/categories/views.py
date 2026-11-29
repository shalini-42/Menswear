
from rest_framework import viewsets, generics
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser

from .models import Category, SubCategory
from .serializers import CategorySerializer, SubCategorySerializer
from .permissions import IsAdminUserOrReadOnly, IsAdminOrReadOnly

from django.db.models import ProtectedError
from rest_framework.response import Response
from rest_framework import status
# ==========================================
# CATEGORY VIEWSET
# ==========================================


class CategoryViewSet(viewsets.ModelViewSet):
    serializer_class = CategorySerializer
    permission_classes = [IsAdminUserOrReadOnly]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_queryset(self):
        queryset = Category.objects.prefetch_related(
            "subcategories"
        )

        if (
            self.request.user.is_authenticated
            and self.request.user.is_staff
        ):
            return queryset.order_by("-created_at")

        return queryset.filter(
            is_active=True
        ).order_by("name")

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()

        try:
            instance.delete()
        except ProtectedError:
            return Response(
                {
                    "success": False,
                    "message": (
                        "This category cannot be deleted because "
                        "it is assigned to one or more products. "
                        "Please reassign those products to another "
                        "category before deleting this category."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        return Response(
            {
                "success": True,
                "message": "Category deleted successfully."
            },
            status=status.HTTP_200_OK
        )


# ==========================================
# SUBCATEGORY VIEWSET
# ==========================================

class SubCategoryViewSet(viewsets.ModelViewSet):
    serializer_class = SubCategorySerializer
    permission_classes = [IsAdminUserOrReadOnly]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_queryset(self):
        queryset = SubCategory.objects.select_related(
            "category"
        )

        category_slug = self.request.query_params.get("category")

        if (
            self.request.user.is_authenticated
            and self.request.user.is_staff
        ):
            if category_slug:
                queryset = queryset.filter(
                    category__slug=category_slug
                )

            return queryset.order_by("-created_at")

        queryset = queryset.filter(
            is_active=True,
            category__is_active=True
        )

        if category_slug:
            queryset = queryset.filter(
                category__slug=category_slug
            )

        return queryset.order_by("name")


# ==========================================
# CATEGORY GENERIC API VIEWS
# ==========================================

class CategoryListCreateView(generics.ListCreateAPIView):
    serializer_class = CategorySerializer
    permission_classes = [IsAdminOrReadOnly]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_queryset(self):
        queryset = Category.objects.prefetch_related(
            "subcategories"
        )

        if (
            self.request.user.is_authenticated
            and self.request.user.is_staff
        ):
            return queryset.order_by("-created_at")

        return queryset.filter(
            is_active=True
        ).order_by("name")


class CategoryDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    permission_classes = [IsAdminOrReadOnly]
    parser_classes = [MultiPartParser, FormParser, JSONParser]


# ==========================================
# SUBCATEGORY GENERIC API VIEWS
# ==========================================

class SubCategoryListCreateView(generics.ListCreateAPIView):
    serializer_class = SubCategorySerializer
    permission_classes = [IsAdminOrReadOnly]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_queryset(self):
        queryset = SubCategory.objects.select_related(
            "category"
        )

        if not (
            self.request.user.is_authenticated
            and self.request.user.is_staff
        ):
            queryset = queryset.filter(
                is_active=True,
                category__is_active=True
            )

        category_id = self.request.query_params.get("category")
        category_slug = self.request.query_params.get("category_slug")

        if category_id:
            queryset = queryset.filter(category_id=category_id)

        if category_slug:
            queryset = queryset.filter(
                category__slug=category_slug
            )

        return queryset.order_by("name")


class SubCategoryDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = SubCategory.objects.select_related("category")
    serializer_class = SubCategorySerializer
    permission_classes = [IsAdminOrReadOnly]
    parser_classes = [MultiPartParser, FormParser, JSONParser]
