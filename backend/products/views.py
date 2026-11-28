
from decimal import Decimal, InvalidOperation

from rest_framework import viewsets
from rest_framework.permissions import AllowAny, IsAdminUser

from .models import Product
from .serializers import ProductSerializer

from .pagination import ProductPagination


class ProductViewSet(viewsets.ModelViewSet):
    pagination_class = ProductPagination
    serializer_class = ProductSerializer
    lookup_field = "slug"

    def get_queryset(self):
        queryset = Product.objects.select_related(
            "category",
            "subcategory"
        ).prefetch_related("images")

        if not self.request.user.is_staff:
            queryset = queryset.filter(
                is_active=True,
                category__is_active=True
            )

        params = self.request.query_params

        # Search by product name, description or SKU
        search = params.get("search")
        if search:
            queryset = queryset.filter(
                name__icontains=search
            ) | queryset.filter(
                description__icontains=search
            ) | queryset.filter(
                sku__icontains=search
            )

        # Category and subcategory filters
        category = params.get("category")
        if category:
            queryset = queryset.filter(category__slug=category)

        subcategory = params.get("subcategory")
        if subcategory:
            queryset = queryset.filter(subcategory__slug=subcategory)

        # Product attribute filters
        color = params.get("color")
        if color:
            queryset = queryset.filter(color__iexact=color)

        fabric = params.get("fabric")
        if fabric:
            queryset = queryset.filter(fabric__icontains=fabric)

        occasion = params.get("occasion")
        if occasion:
            queryset = queryset.filter(occasion__icontains=occasion)

        size = params.get("size")
        if size:
            queryset = queryset.filter(sizes__contains=[size])

        # Price filters
        min_price = params.get("min_price")
        max_price = params.get("max_price")

        try:
            if min_price:
                queryset = queryset.filter(price__gte=Decimal(min_price))
            if max_price:
                queryset = queryset.filter(price__lte=Decimal(max_price))
        except InvalidOperation:
            pass

        # Featured and new arrivals
        if params.get("is_featured") in ["true", "false"]:
            queryset = queryset.filter(
                is_featured=params.get("is_featured") == "true"
            )

        if params.get("is_new_arrival") in ["true", "false"]:
            queryset = queryset.filter(
                is_new_arrival=params.get("is_new_arrival") == "true"
            )

        # Sorting
        ordering = params.get("ordering", "-created_at")
        allowed_ordering = [
            "price",
            "-price",
            "name",
            "-name",
            "created_at",
            "-created_at",
        ]

        if ordering in allowed_ordering:
            queryset = queryset.order_by(ordering)

        return queryset

    def get_permissions(self):
        if self.action in ["list", "retrieve"]:
            return [AllowAny()]

        return [IsAdminUser()]
