
from datetime import timedelta
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.db.models import Sum, Count, F, Q, Avg
from django.utils import timezone

from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import CustomUser
from orders.models import Order, OrderItem
from products.models import Product
from categories.models import Category
from reviews.models import Review

from .permissions import IsStoreAdmin



from django.db.models.functions import TruncDate, TruncMonth

User = get_user_model()


class AdminDashboardOverviewView(APIView):
    permission_classes = [IsAuthenticated, IsStoreAdmin]

    def get(self, request):
        today = timezone.localdate()
        month_start = today.replace(day=1)
        yesterday = today - timedelta(days=1)

        # Exclude cancelled orders from sales calculations.
        valid_orders = Order.objects.exclude(status="cancelled")

        today_orders = valid_orders.filter(created_at__date=today)
        yesterday_orders = valid_orders.filter(created_at__date=yesterday)
        monthly_orders = valid_orders.filter(created_at__date__gte=month_start)

        today_revenue = (
            today_orders.aggregate(total=Sum("total_amount"))["total"]
            or Decimal("0.00")
        )

        yesterday_revenue = (
            yesterday_orders.aggregate(total=Sum("total_amount"))["total"]
            or Decimal("0.00")
        )

        monthly_revenue = (
            monthly_orders.aggregate(total=Sum("total_amount"))["total"]
            or Decimal("0.00")
        )

        total_revenue = (
            valid_orders.aggregate(total=Sum("total_amount"))["total"]
            or Decimal("0.00")
        )

        total_orders = Order.objects.count()
        pending_orders = Order.objects.filter(status="pending").count()
        delivered_orders = Order.objects.filter(status="delivered").count()
        cancelled_orders = Order.objects.filter(status="cancelled").count()

        total_customers = User.objects.filter(
            role="customer",
            is_staff=False,
            is_superuser=False,
        ).count()

        total_products = Product.objects.count()
        active_products = Product.objects.filter(is_active=True).count()
        low_stock_products = Product.objects.filter(
            is_active=True,
            stock__lte=5,
        ).count()
        out_of_stock_products = Product.objects.filter(stock=0).count()

        total_categories = Category.objects.count()
        total_reviews = Review.objects.count()
        pending_reviews = Review.objects.filter(is_approved=False).count()

        paid_revenue = (
            valid_orders.filter(payment_status="paid")
            .aggregate(total=Sum("total_amount"))["total"]
            or Decimal("0.00")
        )

        return Response({
            "date": today,
            "currency": "INR",

            "revenue": {
                "today": today_revenue,
                "yesterday": yesterday_revenue,
                "this_month": monthly_revenue,
                "all_time": total_revenue,
                "paid": paid_revenue,
            },

            "orders": {
                "total": total_orders,
                "today": today_orders.count(),
                "yesterday": yesterday_orders.count(),
                "this_month": monthly_orders.count(),
                "pending": pending_orders,
                "delivered": delivered_orders,
                "cancelled": cancelled_orders,
            },

            "customers": {
                "total": total_customers,
            },

            "products": {
                "total": total_products,
                "active": active_products,
                "low_stock": low_stock_products,
                "out_of_stock": out_of_stock_products,
            },

            "categories": {
                "total": total_categories,
            },

            "reviews": {
                "total": total_reviews,
                "pending": pending_reviews,
            },
        })
class AdminSalesAnalyticsView(APIView):
    permission_classes = [IsAuthenticated, IsStoreAdmin]

    def get(self, request):
        today = timezone.localdate()

        # Date filters: ?start_date=2026-11-01&end_date=2026-11-29
        start_date = request.query_params.get("start_date")
        end_date = request.query_params.get("end_date")

        try:
            if start_date:
                start_date = timezone.datetime.strptime(
                    start_date, "%Y-%m-%d"
                ).date()
            else:
                start_date = today - timedelta(days=29)

            if end_date:
                end_date = timezone.datetime.strptime(
                    end_date, "%Y-%m-%d"
                ).date()
            else:
                end_date = today

        except ValueError:
            return Response(
                {"error": "Dates must use YYYY-MM-DD format."},
                status=400,
            )

        if start_date > end_date:
            return Response(
                {"error": "start_date cannot be after end_date."},
                status=400,
            )

        # Exclude cancelled orders from sales.
        orders = Order.objects.exclude(
            status="cancelled"
        ).filter(
            created_at__date__gte=start_date,
            created_at__date__lte=end_date,
        )

        total_revenue = (
            orders.aggregate(total=Sum("total_amount"))["total"]
            or Decimal("0.00")
        )

        paid_revenue = (
            orders.filter(payment_status="paid")
            .aggregate(total=Sum("total_amount"))["total"]
            or Decimal("0.00")
        )

        total_orders = orders.count()

        average_order_value = (
            total_revenue / total_orders
            if total_orders else Decimal("0.00")
        )

        daily_sales = (
            orders.annotate(day=TruncDate("created_at"))
            .values("day")
            .annotate(
                revenue=Sum("total_amount"),
                orders=Count("id"),
            )
            .order_by("day")
        )

        monthly_sales = (
            orders.annotate(month=TruncMonth("created_at"))
            .values("month")
            .annotate(
                revenue=Sum("total_amount"),
                orders=Count("id"),
            )
            .order_by("month")
        )

        status_breakdown = (
            Order.objects.filter(
                created_at__date__gte=start_date,
                created_at__date__lte=end_date,
            )
            .values("status")
            .annotate(count=Count("id"))
            .order_by("status")
        )

        return Response({
            "currency": "INR",
            "filters": {
                "start_date": start_date,
                "end_date": end_date,
            },
            "summary": {
                "total_revenue": total_revenue,
                "paid_revenue": paid_revenue,
                "total_orders": total_orders,
                "average_order_value": average_order_value,
            },
            "daily_sales": list(daily_sales),
            "monthly_sales": list(monthly_sales),
            "order_status_breakdown": list(status_breakdown),
        })
class AdminProductAnalyticsView(APIView):
    permission_classes = [IsAuthenticated, IsStoreAdmin]

    def get(self, request):
        # Exclude cancelled orders from product sales.
        sales = OrderItem.objects.filter(
            order__status__in=[
                "pending",
                "confirmed",
                "processing",
                "shipped",
                "out_for_delivery",
                "delivered",
            ]
        )

        # Best-selling products.
        best_sellers = (
            sales.values("product_name", "product_sku")
            .annotate(
                units_sold=Sum("quantity"),
                revenue=Sum("total_price"),
                order_count=Count("order", distinct=True),
            )
            .order_by("-units_sold")[:10]
        )

        # Product revenue ranking.
        top_revenue = (
            sales.values("product_name", "product_sku")
            .annotate(
                revenue=Sum("total_price"),
                units_sold=Sum("quantity"),
            )
            .order_by("-revenue")[:10]
        )

        # Stock information.
        stock_summary = Product.objects.aggregate(
            total_products=Count("id"),
            active_products=Count(
                "id", filter=Q(is_active=True)
            ),
            total_stock=Sum("stock"),
            low_stock=Count(
                "id",
                filter=Q(is_active=True, stock__gt=0, stock__lte=5),
            ),
            out_of_stock=Count(
                "id",
                filter=Q(stock=0),
            ),
        )

        low_stock_products = list(
            Product.objects.filter(
                is_active=True,
                stock__lte=5,
            ).values(
                "id",
                "name",
                "sku",
                "stock",
                "price",
            ).order_by("stock")[:20]
        )

        # Category-wise revenue.
        category_sales = (
            sales.filter(product__isnull=False)
            .values("product__category__name")
            .annotate(
                revenue=Sum("total_price"),
                units_sold=Sum("quantity"),
                order_count=Count("order", distinct=True),
            )
            .order_by("-revenue")
        )

        return Response({
            "currency": "INR",
            "stock_summary": stock_summary,
            "best_selling_products": list(best_sellers),
            "top_revenue_products": list(top_revenue),
            "low_stock_products": low_stock_products,
            "category_performance": list(category_sales),
        })
class AdminCustomerAnalyticsView(APIView):
    permission_classes = [IsAuthenticated, IsStoreAdmin]

    def get(self, request):
        today = timezone.localdate()
        month_start = today.replace(day=1)

        customers = User.objects.filter(
            role="customer",
            is_staff=False,
            is_superuser=False
        )

        total_customers = customers.count()

        active_customers = customers.filter(
            is_active=True
        ).count()

        inactive_customers = customers.filter(
            is_active=False
        ).count()

        new_customers_today = customers.filter(
            date_joined__date=today
        ).count()

        new_customers_this_month = customers.filter(
            date_joined__date__gte=month_start
        ).count()

        top_customers = (
            customers
            .values(
                "id",
                "username",
                "email",
                "first_name",
                "last_name"
            )
            .annotate(
                order_count=Count(
                    "orders",
                    filter=~Q(orders__status="cancelled"),
                    distinct=True
                ),
                total_spent=Sum(
                    "orders__total_amount",
                    filter=~Q(orders__status="cancelled")
                )
            )
            .order_by("-total_spent")[:10]
        )

        return Response({
            "currency": "INR",
            "summary": {
                "total_customers": total_customers,
                "active_customers": active_customers,
                "inactive_customers": inactive_customers,
                "new_customers_today": new_customers_today,
                "new_customers_this_month": new_customers_this_month,
            },
            "top_customers": list(top_customers),
        })

class AdminOrderAnalyticsView(APIView):
    permission_classes = [IsAuthenticated, IsStoreAdmin]

    def get(self, request):
        today = timezone.localdate()
        month_start = today.replace(day=1)

        orders = Order.objects.all()

        total_orders = orders.count()
        today_orders = orders.filter(created_at__date=today).count()
        monthly_orders = orders.filter(
            created_at__date__gte=month_start
        ).count()

        status_breakdown = list(
            orders.values("status")
            .annotate(count=Count("id"))
            .order_by("status")
        )

        payment_breakdown = list(
            orders.values("payment_status")
            .annotate(count=Count("id"))
            .order_by("payment_status")
        )

        payment_methods = list(
            orders.values("payment_method")
            .annotate(count=Count("id"))
            .order_by("payment_method")
        )

        valid_orders = orders.exclude(status="cancelled")

        total_revenue = (
            valid_orders.aggregate(total=Sum("total_amount"))["total"]
            or Decimal("0.00")
        )

        average_order_value = (
            total_revenue / valid_orders.count()
            if valid_orders.exists()
            else Decimal("0.00")
        )

        recent_orders = list(
            orders.order_by("-created_at")
            .values(
                "id",
                "order_number",
                "full_name",
                "total_amount",
                "status",
                "payment_method",
                "payment_status",
                "created_at",
            )[:10]
        )

        daily_orders = list(
            valid_orders.filter(
                created_at__date__gte=today - timedelta(days=29),
                created_at__date__lte=today,
            )
            .annotate(day=TruncDate("created_at"))
            .values("day")
            .annotate(
                order_count=Count("id"),
                revenue=Sum("total_amount"),
            )
            .order_by("day")
        )

        return Response({
            "currency": "INR",
            "summary": {
                "total_orders": total_orders,
                "today_orders": today_orders,
                "this_month_orders": monthly_orders,
                "cancelled_orders": orders.filter(
                    status="cancelled"
                ).count(),
                "total_revenue": total_revenue,
                "average_order_value": average_order_value,
            },
            "order_status_breakdown": status_breakdown,
            "payment_status_breakdown": payment_breakdown,
            "payment_method_breakdown": payment_methods,
            "recent_orders": recent_orders,
            "daily_orders": daily_orders,
        })   

class AdminReviewAnalyticsView(APIView):
    permission_classes = [IsAuthenticated, IsStoreAdmin]

    def get(self, request):
        reviews = Review.objects.all()

        total_reviews = reviews.count()
        approved_reviews = reviews.filter(is_approved=True).count()
        pending_reviews = reviews.filter(is_approved=False).count()
        verified_reviews = reviews.filter(
            is_verified_purchase=True
        ).count()

        average_rating = (
            reviews.aggregate(avg=Avg("rating"))["avg"] or 0
        )

        rating_breakdown = list(
            reviews.values("rating")
            .annotate(count=Count("id"))
            .order_by("-rating")
        )

        product_reviews = list(
            reviews.values(
                "product__id",
                "product__name",
            )
            .annotate(
                review_count=Count("id"),
                average_rating=Avg("rating"),
            )
            .order_by("-review_count")[:10]
        )

        recent_reviews = list(
            reviews.order_by("-created_at")
            .values(
                "id",
                "user__username",
                "product__name",
                "rating",
                "title",
                "is_approved",
                "is_verified_purchase",
                "created_at",
            )[:10]
        )

        return Response({
            "summary": {
                "total_reviews": total_reviews,
                "approved_reviews": approved_reviews,
                "pending_reviews": pending_reviews,
                "verified_reviews": verified_reviews,
                "average_rating": round(average_rating, 2),
            },
            "rating_breakdown": rating_breakdown,
            "product_reviews": product_reviews,
            "recent_reviews": recent_reviews,
        })