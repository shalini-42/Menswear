
from rest_framework import serializers
from .models import Category, SubCategory


class CategorySerializer(serializers.ModelSerializer):
    subcategories = serializers.SerializerMethodField()

    class Meta:
        model = Category
        fields = [
            "id",
            "name",
            "slug",
            "description",
            "image",
            "is_active",
            "created_at",
            "subcategories",
        ]
        read_only_fields = ["id", "slug", "created_at"]

    def get_subcategories(self, obj):
        subcategories = obj.subcategories.filter(is_active=True)
        return SubCategorySerializer(
            subcategories,
            many=True,
            context=self.context
        ).data


class SubCategorySerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(
        source="category.name",
        read_only=True
    )

    class Meta:
        model = SubCategory
        fields = [
            "id",
            "category",
            "category_name",
            "name",
            "slug",
            "description",
            "image",
            "is_active",
            "created_at",
        ]
        read_only_fields = ["id", "slug", "created_at", "category_name"]

    def validate(self, attrs):
        category = attrs.get(
            "category",
            getattr(self.instance, "category", None)
        )
        name = attrs.get(
            "name",
            getattr(self.instance, "name", "")
        )

        if category and name:
            from django.utils.text import slugify

            slug = slugify(name)

            queryset = SubCategory.objects.filter(
                category=category,
                slug=slug
            )

            if self.instance:
                queryset = queryset.exclude(pk=self.instance.pk)

            if queryset.exists():
                raise serializers.ValidationError({
                    "name": "This subcategory already exists in this category."
                })

        return attrs
