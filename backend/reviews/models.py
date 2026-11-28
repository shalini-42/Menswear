
from django.conf import settings
from django.core.validators import (
    MinValueValidator,
    MaxValueValidator,
)
from django.db import models
from django.core.exceptions import ValidationError


class Review(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="product_reviews",
    )

    product = models.ForeignKey(
        "products.Product",
        on_delete=models.CASCADE,
        related_name="reviews",
    )

    rating = models.PositiveSmallIntegerField(
        validators=[
            MinValueValidator(1),
            MaxValueValidator(5),
        ]
    )

    title = models.CharField(max_length=150)

    comment = models.TextField()

    is_verified_purchase = models.BooleanField(default=False)

    is_approved = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["user", "product"],
                name="unique_customer_product_review",
            )
        ]

    def __str__(self):
        return f"{self.product.name} - {self.rating} Stars"


class ReviewImage(models.Model):
    review = models.ForeignKey(
        Review,
        on_delete=models.CASCADE,
        related_name="images",
    )

    image = models.ImageField(
        upload_to="reviews/",
    )

    created_at = models.DateTimeField(auto_now_add=True)

    def clean(self):
        if self.image and self.image.size > 5 * 1024 * 1024:
            raise ValidationError(
                "Each review image must be 5 MB or smaller."
            )

    def __str__(self):
        return f"Review image - {self.review_id}"


class ReviewHelpfulVote(models.Model):
    review = models.ForeignKey(
        Review,
        on_delete=models.CASCADE,
        related_name="helpful_votes",
    )

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="review_votes",
    )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["review", "user"],
                name="unique_helpful_vote_per_customer",
            )
        ]

    def __str__(self):
        return f"{self.user} - Review {self.review_id}"
