
from rest_framework import serializers

from .models import CartItem, WishlistItem
from products.models import Product
from products.serializers import ProductSerializer


class CartItemSerializer(serializers.ModelSerializer):
    product = ProductSerializer(read_only=True)

    product_id = serializers.PrimaryKeyRelatedField(
        queryset=Product.objects.filter(is_active=True),
        source="product",
        write_only=True,
        required=True
    )

    unit_price = serializers.DecimalField(
        max_digits=10,
        decimal_places=2,
        read_only=True
    )

    line_total = serializers.DecimalField(
        max_digits=12,
        decimal_places=2,
        read_only=True
    )

    class Meta:
        model = CartItem
        fields = [
            "id",
            "product",
            "product_id",
            "quantity",
            "selected_size",
            "unit_price",
            "line_total",
            "created_at",
        ]
        read_only_fields = ["id", "created_at"]

    def validate_quantity(self, value):
        if value < 1:
            raise serializers.ValidationError(
                "Quantity must be at least 1."
            )

        return value

    def validate(self, attrs):
        attrs = super().validate(attrs)

        product = attrs.get(
            "product",
            getattr(self.instance, "product", None)
            )

        quantity = attrs.get(
            "quantity",
            getattr(self.instance, "quantity", 1)
            )

        selected_size = attrs.get(
            "selected_size",
            getattr(self.instance, "selected_size", "")
            )

        if product and quantity > product.stock:
            raise serializers.ValidationError({
                "quantity": f"Only {product.stock} units are available."
            })

        if selected_size and selected_size not in product.sizes:
            raise serializers.ValidationError({
                "selected_size": "This size is not available for this product."
            })

        return attrs


class WishlistItemSerializer(serializers.ModelSerializer):
    product = ProductSerializer(read_only=True)

    product_id = serializers.PrimaryKeyRelatedField(
        queryset=Product.objects.filter(is_active=True),
        source="product",
        write_only=True
    )

    class Meta:
        model = WishlistItem
        fields = [
            "id",
            "product",
            "product_id",
            "created_at",
        ]
        read_only_fields = ["id", "created_at"]
