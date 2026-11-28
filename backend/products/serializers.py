
from rest_framework import serializers
from .models import Product, ProductImage


class ProductImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductImage
        fields = ["id", "product", "image", "is_primary", "created_at"]
        read_only_fields = ["id", "created_at"]


class ProductSerializer(serializers.ModelSerializer):
    images = ProductImageSerializer(many=True, read_only=True)

    category_name = serializers.CharField(
        source="category.name",
        read_only=True
    )

    subcategory_name = serializers.CharField(
        source="subcategory.name",
        read_only=True
    )

    class Meta:
        model = Product
        fields = [
            "id",
            "name",
            "slug",
            "sku",
            "category",
            "category_name",
            "subcategory",
            "subcategory_name",
            "description",
            "fabric",
            "color",
            "occasion",
            "sizes",
            "price",
            "discount_price",
            "stock",
            "is_featured",
            "is_new_arrival",
            "is_active",
            "images",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def validate(self, attrs):
        category = attrs.get(
            "category",
            getattr(self.instance, "category", None)
        )

        subcategory = attrs.get(
            "subcategory",
            getattr(self.instance, "subcategory", None)
        )

        if subcategory and category:
            if subcategory.category_id != category.id:
                raise serializers.ValidationError({
                    "subcategory": "Select a subcategory belonging to this category."
                })

        price = attrs.get(
            "price",
            getattr(self.instance, "price", None)
        )

        discount_price = attrs.get(
            "discount_price",
            getattr(self.instance, "discount_price", None)
        )

        if discount_price is not None and price is not None:
            if discount_price >= price:
                raise serializers.ValidationError({
                    "discount_price": "Discount price must be less than the original price."
                })

        return attrs
