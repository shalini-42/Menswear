from rest_framework import serializers

from .models import Order, OrderItem


class OrderItemSerializer(serializers.ModelSerializer):
    product_image = serializers.SerializerMethodField()

    class Meta:
        model = OrderItem
        fields = [
            "id",
            "product",
            "product_name",
            "product_sku",
            "product_image",
            "selected_size",
            "selected_color",
            "quantity",
            "unit_price",
            "total_price",
        ]

    def get_product_image(self, obj):
        if not obj.product:
            return None

        # Prefer the primary image; otherwise use the first available image.
        product_image = (
            obj.product.images.filter(is_primary=True).first()
            or obj.product.images.first()
        )

        if not product_image or not product_image.image:
            return None

        request = self.context.get("request")
        image_url = product_image.image.url

        if request:
            return request.build_absolute_uri(image_url)

        return image_url


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)

    class Meta:
        model = Order
        fields = [
            "id",
            "order_number",
            "full_name",
            "phone",
            "email",
            "address",
            "city",
            "state",
            "pincode",
            "landmark",
            "subtotal",
            "shipping_charge",
            "total_amount",
            "payment_method",
            "payment_status",
            "status",
            "tracking_number",
            "estimated_delivery_date",
            "customer_note",
            "items",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "order_number",
            "subtotal",
            "shipping_charge",
            "total_amount",
            "payment_status",
            "status",
            "tracking_number",
            "items",
            "created_at",
            "updated_at",
        ]


class CheckoutSerializer(serializers.Serializer):
    full_name = serializers.CharField(max_length=150)
    phone = serializers.CharField(max_length=15)
    email = serializers.EmailField(required=False, allow_blank=True)

    address = serializers.CharField()
    city = serializers.CharField(max_length=100)
    state = serializers.CharField(max_length=100)
    pincode = serializers.CharField(max_length=10)
    landmark = serializers.CharField(
        max_length=150,
        required=False,
        allow_blank=True
    )

    payment_method = serializers.ChoiceField(
        choices=["cod"],
        default="cod"
    )

    customer_note = serializers.CharField(
        required=False,
        allow_blank=True
    )

    def validate_phone(self, value):
        digits = "".join(character for character in value if character.isdigit())

        if len(digits) != 10:
            raise serializers.ValidationError(
                "Enter a valid 10-digit phone number."
            )

        return digits

    def validate_pincode(self, value):
        if not value.isdigit() or len(value) != 6:
            raise serializers.ValidationError(
                "Enter a valid 6-digit Indian PIN code."
            )

        return value


class AdminOrderUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Order
        fields = [
            "status",
            "payment_status",
            "tracking_number",
            "estimated_delivery_date",
        ]

    def validate(self, attrs):
        order = self.instance

        if order and order.status == "cancelled":
            raise serializers.ValidationError(
                "A cancelled order cannot be updated."
            )

        return attrs