
from rest_framework import serializers
from .models import Review, ReviewImage, ReviewHelpfulVote


class ReviewImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ReviewImage
        fields = ["id", "image", "created_at"]
        read_only_fields = ["id", "created_at"]



class ReviewSerializer(serializers.ModelSerializer):
    username = serializers.CharField(
        source="user.username",
        read_only=True,
    )

    images = ReviewImageSerializer(many=True, read_only=True)

    helpful_count = serializers.IntegerField(read_only=True)

    has_voted_helpful = serializers.SerializerMethodField()

    class Meta:
        model = Review
        fields = [
            "id",
            "product",
            "user",
            "username",
            "rating",
            "title",
            "comment",
            "is_verified_purchase",
            "is_approved",
            "images",
            "helpful_count",
            "has_voted_helpful",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "user",
            "username",
            "is_verified_purchase",
            "is_approved",
            "helpful_count",
            "has_voted_helpful",
            "created_at",
            "updated_at",
        ]

    def get_has_voted_helpful(self, obj):
        request = self.context.get("request")

        if not request or not request.user.is_authenticated:
            return False

        return ReviewHelpfulVote.objects.filter(
            review=obj,
            user=request.user,
        ).exists()


class ReviewCreateSerializer(serializers.ModelSerializer):
    images = serializers.ListField(
        child=serializers.ImageField(),
        required=False,
        write_only=True,
        max_length=5,
    )

    class Meta:
        model = Review
        fields = [
            "rating",
            "title",
            "comment",
            "images",
        ]

    def validate_images(self, images):
        for image in images:
            if image.size > 5 * 1024 * 1024:
                raise serializers.ValidationError(
                    "Each image must be 5 MB or smaller."
                )

        return images

    def create(self, validated_data):
        images = validated_data.pop("images", [])

        review = Review.objects.create(**validated_data)

        for image in images:
            ReviewImage.objects.create(
                review=review,
                image=image,
            )

        return review


    def update(self, instance, validated_data):
        images = validated_data.pop("images", None)

        for key, value in validated_data.items():
            setattr(instance, key, value)

        instance.save()

        # If new images were uploaded, replace the old images.
        if images is not None:
            instance.images.all().delete()

            for image in images:
                ReviewImage.objects.create(
                    review=instance,
                    image=image,
                )

        return instance


class ReviewHelpfulVoteSerializer(serializers.ModelSerializer):
    class Meta:
        model = ReviewHelpfulVote
        fields = ["id", "review", "created_at"]
        read_only_fields = ["id", "created_at"]

class AdminReviewSerializer(serializers.ModelSerializer):
    username = serializers.CharField(
        source="user.username",
        read_only=True,
    )

    product_name = serializers.CharField(
        source="product.name",
        read_only=True,
    )

    helpful_count = serializers.IntegerField(
        read_only=True,
    )

    images = ReviewImageSerializer(
        many=True,
        read_only=True,
    )

    class Meta:
        model = Review
        fields = [
            "id",
            "product",
            "product_name",
            "user",
            "username",
            "rating",
            "title",
            "comment",
            "is_verified_purchase",
            "is_approved",
            "helpful_count",
            "images",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "product",
            "product_name",
            "user",
            "username",
            "rating",
            "title",
            "comment",
            "is_verified_purchase",
            "helpful_count",
            "images",
            "created_at",
            "updated_at",
        ]