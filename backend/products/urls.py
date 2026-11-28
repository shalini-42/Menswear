
from rest_framework.routers import DefaultRouter

from .views import ProductViewSet
from .image_views import ProductImageViewSet

router = DefaultRouter()

router.register("products", ProductViewSet, basename="products")
router.register("product-images", ProductImageViewSet, basename="product-images")

urlpatterns = router.urls
