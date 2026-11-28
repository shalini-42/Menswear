
from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated

from .models import CartItem, WishlistItem
from .serializers import CartItemSerializer, WishlistItemSerializer
from .permissions import IsCustomer



class CartListCreateView(generics.ListCreateAPIView):
    serializer_class = CartItemSerializer
    permission_classes = [IsAuthenticated, IsCustomer]

    def get_queryset(self):
        return CartItem.objects.filter(
            user=self.request.user
        ).select_related(
            "product",
            "product__category",
            "product__subcategory"
        ).prefetch_related("product__images")

    def perform_create(self, serializer):
        product = serializer.validated_data["product"]
        quantity = serializer.validated_data.get("quantity", 1)
        selected_size = serializer.validated_data.get("selected_size", "")

        existing_item = CartItem.objects.filter(
            user=self.request.user,
            product=product,
            selected_size=selected_size
        ).first()

        if existing_item:
            new_quantity = existing_item.quantity + quantity

            if new_quantity > product.stock:
                from rest_framework.exceptions import ValidationError
                raise ValidationError({
                    "quantity": f"Only {product.stock} units are available."
                })

            existing_item.quantity = new_quantity
            existing_item.save(update_fields=["quantity", "updated_at"])
            self.existing_item = existing_item
        else:
            self.existing_item = None
            serializer.save(user=self.request.user)

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        self.perform_create(serializer)

        item = getattr(self, "existing_item", None)

        if item:
            output = self.get_serializer(item).data
            return Response(output, status=status.HTTP_200_OK)

        return Response(
            serializer.data,
            status=status.HTTP_201_CREATED
        )


class CartItemDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = CartItemSerializer
    permission_classes = [IsAuthenticated, IsCustomer]

    def get_queryset(self):
        return CartItem.objects.filter(
            user=self.request.user
        ).select_related(
            "product",
            "product__category",
            "product__subcategory"
        ).prefetch_related("product__images")


class WishlistListCreateView(generics.ListCreateAPIView):
    serializer_class = WishlistItemSerializer
    permission_classes = [IsAuthenticated, IsCustomer]

    def get_queryset(self):
        return WishlistItem.objects.filter(
            user=self.request.user
        ).select_related(
            "product",
            "product__category",
            "product__subcategory"
        ).prefetch_related("product__images")

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        product = serializer.validated_data["product"]

        item, created = WishlistItem.objects.get_or_create(
            user=request.user,
            product=product
        )

        output = self.get_serializer(item).data

        return Response(
            output,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK
        )


class WishlistItemDetailView(generics.DestroyAPIView):
    serializer_class = WishlistItemSerializer
    permission_classes = [IsAuthenticated, IsCustomer]

    def get_queryset(self):
        return WishlistItem.objects.filter(
            user=self.request.user
        )
