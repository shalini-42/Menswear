
from decimal import Decimal

from django.db import transaction
from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.exceptions import ValidationError
from rest_framework.views import APIView

from django.db import transaction
from django.db.models import Q, F

from .utils.email_utils import send_order_email


from .models import Order
from .permissions import IsStoreAdmin
from .serializers import (
    OrderSerializer,
    CheckoutSerializer,
    AdminOrderUpdateSerializer,
)
from cart.models import CartItem
from products.models import Product
from .models import Order, OrderItem
from .permissions import IsCustomer


class OrderListCreateView(generics.ListAPIView):
    serializer_class = OrderSerializer
    permission_classes = [IsAuthenticated, IsCustomer]

    def get_queryset(self):
        return Order.objects.filter(
            user=self.request.user
        ).prefetch_related("items")

    def post(self, request, *args, **kwargs):
        checkout_serializer = CheckoutSerializer(data=request.data)
        checkout_serializer.is_valid(raise_exception=True)

        address_data = checkout_serializer.validated_data

        with transaction.atomic():
            cart_items = list(
                CartItem.objects.filter(
                    user=request.user
                ).select_related("product").order_by("id")
            )

            if not cart_items:
                raise ValidationError({
                    "cart": "Your shopping cart is empty."
                })

            product_ids = [item.product_id for item in cart_items]

            locked_products = {
                product.id: product
                for product in Product.objects.select_for_update().filter(
                    id__in=product_ids
                ).order_by("id")
            }

            subtotal = Decimal("0.00")
            order_lines = []

            for cart_item in cart_items:
                product = locked_products.get(cart_item.product_id)

                if not product or not product.is_active:
                    raise ValidationError({
                        "product": "A product in your cart is no longer available."
                    })

                if cart_item.quantity > product.stock:
                    raise ValidationError({
                        "stock": (
                            f"Only {product.stock} units of "
                            f"{product.name} are available."
                        )
                    })

                if (
                    cart_item.selected_size
                    and cart_item.selected_size not in product.sizes
                ):
                    raise ValidationError({
                        "size": f"Size {cart_item.selected_size} is unavailable for {product.name}."
                    })

                unit_price = product.discount_price or product.price
                line_total = unit_price * cart_item.quantity

                subtotal += line_total

                order_lines.append({
                    "cart_item": cart_item,
                    "product": product,
                    "unit_price": unit_price,
                    "line_total": line_total,
                })

            # Shipping is currently free. We can make this configurable
            # through store settings in a later step.
            shipping_charge = Decimal("0.00")
            total_amount = subtotal + shipping_charge

            order = Order.objects.create(
                user=request.user,
                full_name=address_data["full_name"],
                phone=address_data["phone"],
                email=address_data.get("email", ""),
                address=address_data["address"],
                city=address_data["city"],
                state=address_data["state"],
                pincode=address_data["pincode"],
                landmark=address_data.get("landmark", ""),
                subtotal=subtotal,
                shipping_charge=shipping_charge,
                total_amount=total_amount,
                payment_method=address_data["payment_method"],
                customer_note=address_data.get("customer_note", ""),
            )

            for line in order_lines:
                product = line["product"]
                cart_item = line["cart_item"]

                updated = Product.objects.filter(
                    pk=product.pk,
                    stock__gte=cart_item.quantity
                ).update(stock=F("stock") - cart_item.quantity)

                if not updated:
                    raise ValidationError({
                        "stock": f"Stock changed for {product.name}. Please try again."
                    })

                OrderItem.objects.create(
                    order=order,
                    product=product,
                    product_name=product.name,
                    product_sku=product.sku,
                    selected_size=cart_item.selected_size,
                    selected_color=product.color,
                    quantity=cart_item.quantity,
                    unit_price=line["unit_price"],
                    total_price=line["line_total"],
                )

            CartItem.objects.filter(user=request.user).delete()

                # Send order confirmation email
        send_order_email(
            order=order,
            subject=f"Order Confirmed - {order.order_number}",
            heading="Thank you for your order!",
            message=(
                "Your order has been successfully placed. "
                "We are preparing your items and will keep you "
                "updated about your delivery."
            ),
        )

        return Response(
            OrderSerializer(order).data,
            status=status.HTTP_201_CREATED
        )


class OrderDetailView(generics.RetrieveAPIView):
    serializer_class = OrderSerializer
    permission_classes = [IsAuthenticated, IsCustomer]

    def get_queryset(self):
        return Order.objects.filter(
            user=self.request.user
        ).prefetch_related("items")


class CancelOrderView(APIView):
    permission_classes = [IsAuthenticated, IsCustomer]

    @transaction.atomic
    def post(self, request, pk):
        try:
            order = Order.objects.select_for_update().get(
                pk=pk,
                user=request.user
            )
        except Order.DoesNotExist:
            return Response(
                {"detail": "Order not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        if order.status not in ["pending", "confirmed"]:
            return Response(
                {"detail": "This order can no longer be cancelled."},
                status=status.HTTP_400_BAD_REQUEST
            )

        for item in order.items.select_related("product"):
            if item.product:
                Product.objects.filter(pk=item.product_id).update(
                    stock=F("stock") + item.quantity
                )

        order.status = "cancelled"
        order.save(update_fields=["status", "updated_at"])

        transaction.on_commit(
            lambda: send_order_email(
                order=order,
                subject=f"Order Cancelled - {order.order_number}",
                heading="Your order has been cancelled.",
                message=(
                    "Your order was successfully cancelled. "
                    "If you have any questions, please contact our support team."
                ),
            )
        )

        return Response({
            "message": "Order cancelled successfully.",
            "order": OrderSerializer(order).data
        })

class AdminOrderListView(generics.ListAPIView):
    serializer_class = OrderSerializer
    permission_classes = [IsAuthenticated, IsStoreAdmin]

    def get_queryset(self):
        queryset = (
            Order.objects
            .select_related("user")
            .prefetch_related("items")
            .all()
            .order_by("-created_at")
        )

        search = self.request.query_params.get("search")
        status = self.request.query_params.get("status")

        if search:
            queryset = queryset.filter(
                Q(order_number__icontains=search)
                | Q(user__username__icontains=search)
                | Q(user__email__icontains=search)
                | Q(phone__icontains=search)
            )

        if status:
            queryset = queryset.filter(status=status)

        return queryset




class AdminOrderDetailView(generics.RetrieveUpdateAPIView):
    queryset = (
        Order.objects
        .select_related("user")
        .prefetch_related("items")
        .all()
    )
    permission_classes = [IsAuthenticated, IsStoreAdmin]

    def get_serializer_class(self):
        if self.request.method in ["PUT", "PATCH"]:
            return AdminOrderUpdateSerializer
        return OrderSerializer

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop("partial", False)

        with transaction.atomic():
            order = Order.objects.select_for_update().get(
                pk=kwargs["pk"]
            )

            if order.status == "cancelled":
                raise ValidationError(
                    "A cancelled order cannot be updated."
                )

            previous_status = order.status

            serializer = AdminOrderUpdateSerializer(
                order,
                data=request.data,
                partial=partial,
            )
            serializer.is_valid(raise_exception=True)

            new_status = serializer.validated_data.get(
                "status", order.status
            )

            # Restore product stock if the admin cancels the order.
            if new_status == "cancelled":
                for item in order.items.select_related("product"):
                    if item.product_id:
                        Product.objects.filter(
                            pk=item.product_id
                        ).update(
                            stock=F("stock") + item.quantity
                        )

            serializer.save()

        order.refresh_from_db()

        # Send an email whenever the order status changes.
        if previous_status != order.status:
            status_messages = {
                "confirmed": (
                    "Your order has been confirmed. "
                    "We are preparing your items."
                ),
                "processing": (
                    "Your order is now being processed."
                ),
                "shipped": (
                    "Great news! Your order has been shipped."
                ),
                "out_for_delivery": (
                    "Your order is out for delivery."
                ),
                "delivered": (
                    "Your order has been delivered. "
                    "Thank you for shopping with us!"
                ),
                "cancelled": (
                    "Your order has been cancelled by the store."
                ),
            }

            status_label = order.get_status_display()

            send_order_email(
                order=order,
                subject=f"Order {status_label} - {order.order_number}",
                heading=f"Order Status: {status_label}",
                message=status_messages.get(
                    order.status,
                    f"Your order status has changed to {status_label}."
                ),
            )

        return Response(
            OrderSerializer(
                order,
                context={"request": request}
            ).data
        )
