
from django.db import transaction
from rest_framework import viewsets
from rest_framework.permissions import AllowAny, IsAdminUser

from .models import ProductImage
from .serializers import ProductImageSerializer


class ProductImageViewSet(viewsets.ModelViewSet):
    serializer_class = ProductImageSerializer

    def get_queryset(self):
        queryset = ProductImage.objects.select_related("product")

        if not self.request.user.is_staff:
            queryset = queryset.filter(
                product__is_active=True,
                product__category__is_active=True
            )

        return queryset

    def get_permissions(self):
        if self.action in ["list", "retrieve"]:
            return [AllowAny()]

        return [IsAdminUser()]

    @transaction.atomic
    def perform_create(self, serializer):
        product = serializer.validated_data["product"]
        is_primary = serializer.validated_data.get("is_primary", False)

        if is_primary or not product.images.filter(is_primary=True).exists():
            ProductImage.objects.filter(
                product=product,
                is_primary=True
            ).update(is_primary=False)

            is_primary = True

        serializer.save(is_primary=is_primary)

    @transaction.atomic
    def perform_update(self, serializer):
        instance = self.get_object()
        product = serializer.validated_data.get(
            "product",
            instance.product
        )

        is_primary = serializer.validated_data.get(
            "is_primary",
            instance.is_primary
        )

        if is_primary:
            ProductImage.objects.filter(
                product=product,
                is_primary=True
            ).exclude(pk=instance.pk).update(is_primary=False)

        serializer.save()

    @transaction.atomic
    def perform_destroy(self, instance):
        product = instance.product
        was_primary = instance.is_primary

        instance.delete()

        if was_primary:
            next_image = product.images.order_by("created_at", "id").first()

            if next_image:
                next_image.is_primary = True
                next_image.save(update_fields=["is_primary"])
