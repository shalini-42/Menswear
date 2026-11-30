
import { useCallback, useEffect, useState } from "react";
import api from "../../services/api";

/* --------------------------------------------------
   RESPONSE HELPERS
-------------------------------------------------- */

const extractResults = (response) => {
  let data = response?.data ?? response;

  if (data?.data !== undefined) {
    data = data.data;
  }

  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  if (Array.isArray(data?.items)) return data.items;

  return [];
};

const getImageUrl = (value) => {
  if (!value) return "";

  if (typeof value === "string") return value;

  if (typeof value === "object") {
    return (
      value.image ||
      value.url ||
      value.secure_url ||
      value.image_url ||
      ""
    );
  }

  return "";
};

/* --------------------------------------------------
   PRODUCT IMAGE EXTRACTION
-------------------------------------------------- */

const extractProductImage = (product) => {
  if (!product) return "";

  const images = Array.isArray(product.images)
    ? product.images
    : [];

  const primaryImage = images.find(
    (item) => item?.is_primary === true
  );

  return (
    getImageUrl(primaryImage) ||
    getImageUrl(images[0]) ||
    getImageUrl(product.image) ||
    getImageUrl(product.image_url) ||
    getImageUrl(product.thumbnail) ||
    ""
  );
};

/* --------------------------------------------------
   PRODUCT NORMALIZATION
-------------------------------------------------- */

const normalizeProduct = (product) => {
  const category =
    typeof product.category === "object"
      ? product.category?.name || ""
      : product.category || product.category_name || "";

  const subcategory =
    typeof product.subcategory === "object"
      ? product.subcategory?.name || ""
      : product.subcategory || product.subcategory_name || "";

  const image = extractProductImage(product);

  return {
    ...product,

    id: product.id,
    name: product.name || "",
    slug: product.slug || "",
    sku: product.sku || "",

    image,
    images: Array.isArray(product.images)
      ? product.images
      : [],

    category,
    subcategory,

    description: product.description || "",
    fabric: product.fabric || "",
    color: product.color || "",
    occasion: product.occasion || "",

    price:
      product.price !== null && product.price !== undefined
        ? Number(product.price)
        : null,

    salePrice:
      product.discount_price !== null &&
      product.discount_price !== undefined &&
      product.discount_price !== ""
        ? Number(product.discount_price)
        : null,

    stock: Number(product.stock || 0),

    sizes: Array.isArray(product.sizes)
      ? product.sizes
      : [],

    isFeatured: Boolean(product.is_featured),
    isNewArrival: Boolean(product.is_new_arrival),
    isActive: product.is_active !== false,

    link: `/product/${product.slug || product.id}`,
  };
};

/* --------------------------------------------------
   CATEGORY NORMALIZATION
-------------------------------------------------- */

const normalizeCategory = (category) => {
  return {
    ...category,

    id: category.id,
    name: category.name || "",
    slug: category.slug || "",

    description: category.description || "",
    image: getImageUrl(
      category.image ||
      category.image_url ||
      category.images?.[0]
    ),

    link: `/shop?category=${encodeURIComponent(
      category.slug || category.id
    )}`,
  };
};

/* --------------------------------------------------
   REVIEW NORMALIZATION
-------------------------------------------------- */

const normalizeReview = (review) => {
  const customer =
    typeof review.user === "object"
      ? review.user
      : typeof review.customer === "object"
      ? review.customer
      : null;

  return {
    ...review,

    id: review.id,

    name:
      review.customer_name ||
      review.user_name ||
      customer?.name ||
      customer?.username ||
      "Customer",

    rating: Number(review.rating || 0),

    title: review.title || "",

    text:
      review.comment ||
      review.review ||
      review.text ||
      "",

    isVerified: Boolean(
      review.is_verified ||
      review.verified_purchase
    ),
  };
};

/* --------------------------------------------------
   NOTIFICATIONS
-------------------------------------------------- */

const dispatchNotification = (type, message) => {
  if (typeof window === "undefined") return;

  window.dispatchEvent(
    new CustomEvent("app-notification", {
      detail: {
        type,
        message,
      },
    })
  );
};

/* --------------------------------------------------
   MAIN HOME DATA HOOK
-------------------------------------------------- */

export default function useHomeData() {
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [newArrivals, setNewArrivals] = useState([]);
  const [reviews, setReviews] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  /* --------------------------------------------------
     FETCH REAL DATABASE DATA
  -------------------------------------------------- */

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const responses = await Promise.allSettled([
        api.get("categories/"),
        api.get("products/"),
        api.get("reviews/?is_approved=true"),
      ]);

      /* Categories */

      if (responses[0].status === "fulfilled") {
        const categoryData = extractResults(
          responses[0].value
        );

        setCategories(
          categoryData
            .filter((category) => category.is_active !== false)
            .map(normalizeCategory)
        );
      } else {
        setCategories([]);
        console.error(
          "Category loading failed:",
          responses[0].reason
        );
      }

      /* Products */

      if (responses[1].status === "fulfilled") {
        const productData = extractResults(
          responses[1].value
        );

        const normalizedProducts = productData
          .map(normalizeProduct)
          .filter(
            (product) =>
              product.id &&
              product.name &&
              product.isActive
          );

        setProducts(normalizedProducts);

        setFeatured(
          normalizedProducts.filter(
            (product) => product.isFeatured
          )
        );

        setNewArrivals(
          normalizedProducts.filter(
            (product) => product.isNewArrival
          )
        );
      } else {
        setProducts([]);
        setFeatured([]);
        setNewArrivals([]);

        console.error(
          "Product loading failed:",
          responses[1].reason
        );

        setError("Unable to load products. Please try again.");
      }

      /* Approved Reviews */

      if (responses[2].status === "fulfilled") {
        const reviewData = extractResults(
          responses[2].value
        );

        setReviews(
          reviewData
            .filter(
              (review) =>
                review.is_approved !== false &&
                review.is_approved !== 0
            )
            .map(normalizeReview)
        );
      } else {
        setReviews([]);

        console.error(
          "Review loading failed:",
          responses[2].reason
        );
      }
    } catch (err) {
      console.error("Homepage loading error:", err);
      setError("Unable to load homepage data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  /* --------------------------------------------------
     ADD TO CART
  -------------------------------------------------- */

  const addToCart = useCallback(async (product) => {
    if (!product?.id) {
      throw new Error("Invalid product.");
    }

    const payload = {
      product: product.id,
      quantity: 1,
    };

    try {
      await api.post("cart/", payload);
    } catch (err) {
      if (err.response?.status !== 404) {
        dispatchNotification(
          "error",
          err.response?.data?.detail ||
            "Unable to add this product to your bag."
        );

        throw err;
      }

      try {
        await api.post("cart/add/", payload);
      } catch (fallbackError) {
        dispatchNotification(
          "error",
          "Unable to add this product to your bag."
        );

        throw fallbackError;
      }
    }

    window.dispatchEvent(
      new CustomEvent("cart-updated")
    );

    window.dispatchEvent(
      new CustomEvent("customerCartChanged")
    );

    dispatchNotification(
      "success",
      "Product added to your bag."
    );

    return true;
  }, []);

  /* --------------------------------------------------
     WISHLIST
  -------------------------------------------------- */

  const toggleWishlist = useCallback(async (product) => {
    if (!product?.id) {
      throw new Error("Invalid product.");
    }

    const payload = {
      product: product.id,
    };

    try {
      await api.post("wishlist/", payload);
    } catch (err) {
      if (err.response?.status !== 404) {
        dispatchNotification(
          "error",
          err.response?.data?.detail ||
            "Unable to update your wishlist."
        );

        throw err;
      }

      try {
        await api.post("customer/wishlist/", payload);
      } catch (fallbackError) {
        dispatchNotification(
          "error",
          "Unable to update your wishlist."
        );

        throw fallbackError;
      }
    }

    window.dispatchEvent(
      new CustomEvent("wishlist-updated")
    );

    window.dispatchEvent(
      new CustomEvent("customerWishlistChanged")
    );

    dispatchNotification(
      "success",
      "Wishlist updated successfully."
    );

    return true;
  }, []);

  /* --------------------------------------------------
     NEWSLETTER SUBSCRIPTION
  -------------------------------------------------- */

  const subscribe = useCallback(async (email) => {
    if (!email) {
      throw new Error("Email address is required.");
    }

    try {
      const response = await api.post(
        "newsletter/subscribe/",
        { email }
      );

      return response.data;
    } catch (err) {
      dispatchNotification(
        "error",
        err.response?.data?.detail ||
          "Newsletter subscription failed."
      );

      throw err;
    }
  }, []);

  /* --------------------------------------------------
     PUBLIC NOTIFICATION FUNCTION
  -------------------------------------------------- */

  const notify = useCallback((type, message) => {
    dispatchNotification(type, message);
  }, []);

  /* --------------------------------------------------
     RETURN HOMEPAGE DATA AND ACTIONS
  -------------------------------------------------- */

  return {
    categories,
    products,
    featured,
    newArrivals,
    reviews,

    loading,
    error,

    refresh,

    addToCart,
    toggleWishlist,
    subscribe,
    notify,
  };
}
