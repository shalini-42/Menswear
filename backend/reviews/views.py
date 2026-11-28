
from django.db.models import Count, Q
from django.shortcuts import get_object_or_404

from rest_framework import generics, status
from rest_framework.exceptions import ValidationError, PermissionDenied
from rest_framework.permissions import (
    AllowAny,
    IsAuthenticated,
    IsAdminUser,
)
from rest_framework.response import Response
from rest_framework.views import APIView



from products.models import Product
from orders.models import OrderItem

from .models import Review, ReviewHelpfulVote
from .serializers import (
    ReviewSerializer,
    ReviewCreateSerializer,
    AdminReviewSerializer,
)
from .permissions import IsCustomer


class ReviewListCreateView(generics.ListCreateAPIView):
    def get_permissions(self):
        if self.request.method == "POST":
            return [IsAuthenticated(), IsCustomer()]
        return [AllowAny()]

    def get_serializer_class(self):
        if self.request.method == "POST":
            return ReviewCreateSerializer
        return ReviewSerializer

    def get_queryset(self):
        queryset = (
            Review.objects
            .filter(is_approved=True)
            .select_related("user", "product")
            .prefetch_related("images")
            .annotate(
                helpful_count=Count("helpful_votes")
            )
        )

        product_id = self.request.query_params.get("product")
        rating = self.request.query_params.get("rating")
        ordering = self.request.query_params.get(
            "ordering", "newest"
        )

        if product_id:
            queryset = queryset.filter(product_id=product_id)

        if rating:
            try:
                rating_value = int(rating)
                if rating_value < 1 or rating_value > 5:
                    raise ValueError
                queryset = queryset.filter(rating=rating_value)
            except ValueError:
                raise ValidationError(
                    {"rating": "Rating must be between 1 and 5."}
                )

        if ordering == "highest":
            queryset = queryset.order_by("-rating", "-created_at")
        elif ordering == "lowest":
            queryset = queryset.order_by("rating", "-created_at")
        elif ordering == "helpful":
            queryset = queryset.order_by("-helpful_count", "-created_at")
        else:
            queryset = queryset.order_by("-created_at")

        return queryset

    def create(self, request, *args, **kwargs):
        product_id = request.data.get("product")

        product = get_object_or_404(
            Product,
            id=product_id,
            is_active=True,
        )

        # A customer must have received this product.
        purchased = OrderItem.objects.filter(
            order__user=request.user,
            order__status="delivered",
            product=product,
        ).exists()

        if not purchased:
            raise PermissionDenied(
                "You can review this product only after your order is delivered."
            )

        if Review.objects.filter(
            user=request.user,
            product=product,
        ).exists():
            raise ValidationError(
                "You have already reviewed this product."
            )

        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        review = serializer.save(
            user=request.user,
            product=product,
            is_verified_purchase=True,
        )

        output = ReviewSerializer(
            review,
            context={"request": request},
        )

        return Response(
            output.data,
            status=status.HTTP_201_CREATED,
        )


class MyReviewListView(generics.ListAPIView):
    """
    Return all reviews submitted by the logged-in customer,
    including reviews waiting for admin approval.
    """
    serializer_class = ReviewSerializer
    permission_classes = [IsAuthenticated, IsCustomer]

    def get_queryset(self):
        return (
            Review.objects
            .filter(user=self.request.user)
            .select_related("user", "product")
            .prefetch_related("images")
            .annotate(
                helpful_count=Count("helpful_votes")
            )
            .order_by("-created_at")
        )


class ReviewDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = ReviewSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        queryset = (
            Review.objects
            .select_related("user", "product")
            .prefetch_related("images")
            .annotate(
                helpful_count=Count("helpful_votes")
            )
        )

        if self.request.user.is_staff:
            return queryset

        if self.request.user.is_authenticated:
            return queryset.filter(
                Q(is_approved=True)
                | Q(user=self.request.user)
            )

        return queryset.filter(is_approved=True)

    def get_object(self):
        review = super().get_object()

        if (
            review.user_id != self.request.user.id
            and not self.request.user.is_staff
        ):
            raise PermissionDenied(
                "You can only edit or delete your own review."
            )

        return review

    def get_permissions(self):
        if self.request.method == "GET":
            return [AllowAny()]
        return [IsAuthenticated(), IsCustomer()]

    def get_serializer_class(self):
        if self.request.method in ["PUT", "PATCH"]:
            return ReviewCreateSerializer
        return ReviewSerializer

    def perform_update(self, serializer):
        serializer.save(
            user=self.request.user,
            product=self.get_object().product,
        )


class ReviewHelpfulView(APIView):
    permission_classes = [IsAuthenticated, IsCustomer]

    def post(self, request, pk):
        review = get_object_or_404(
            Review,
            pk=pk,
            is_approved=True,
        )

        if review.user_id == request.user.id:
            raise ValidationError(
                "You cannot vote on your own review."
            )

        vote, created = ReviewHelpfulVote.objects.get_or_create(
            review=review,
            user=request.user,
        )

        if not created:
            vote.delete()
            return Response({
                "message": "Helpful vote removed.",
                "helpful": False,
            })

        return Response({
            "message": "Thank you for your feedback.",
            "helpful": True,
        })


class ProductReviewSummaryView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        product_id = request.query_params.get("product")

        if not product_id:
            raise ValidationError(
                {"product": "Product ID is required."}
            )

        get_object_or_404(Product, id=product_id)

        reviews = Review.objects.filter(
            product_id=product_id,
            is_approved=True,
        )

        total = reviews.count()

        average = 0

        if total:
            from django.db.models import Avg
            average = round(
                reviews.aggregate(avg=Avg("rating"))["avg"],
                1,
            )

        distribution = {}

        for star in range(1, 6):
            distribution[str(star)] = reviews.filter(
                rating=star
            ).count()

        return Response({
            "product": int(product_id),
            "total_reviews": total,
            "average_rating": average,
            "rating_distribution": distribution,
        })
class AdminReviewListView(generics.ListAPIView):
    serializer_class = AdminReviewSerializer
    permission_classes = [IsAdminUser]

    def get_queryset(self):
        queryset = (
            Review.objects
            .select_related("user", "product")
            .prefetch_related("images")
            .annotate(
                helpful_count=Count("helpful_votes")
            )
            .order_by("-created_at")
        )

        search = self.request.query_params.get("search", "").strip()
        rating = self.request.query_params.get("rating", "")
        approval = self.request.query_params.get("approval", "")

        if search:
            queryset = queryset.filter(
                Q(product__name__icontains=search)
                | Q(user__username__icontains=search)
                | Q(title__icontains=search)
                | Q(comment__icontains=search)
            )

        if rating:
            if rating in ["1", "2", "3", "4", "5"]:
                queryset = queryset.filter(rating=int(rating))

        if approval == "approved":
            queryset = queryset.filter(is_approved=True)
        elif approval == "pending":
            queryset = queryset.filter(is_approved=False)

        return queryset


class AdminReviewDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = AdminReviewSerializer
    permission_classes = [IsAdminUser]
    queryset = (
        Review.objects
        .select_related("user", "product")
        .prefetch_related("images")
        .annotate(
            helpful_count=Count("helpful_votes")
        )
    )

    http_method_names = ["get", "patch", "delete", "head", "options"]

class MyReviewsView(generics.ListAPIView):
    serializer_class = ReviewSerializer
    permission_classes = [IsAuthenticated, IsCustomer]

    def get_queryset(self):
        return (
            Review.objects
            .filter(user=self.request.user)
            .select_related("user", "product")
            .prefetch_related("images")
            .annotate(helpful_count=Count("helpful_votes"))
            .order_by("-created_at")
        )