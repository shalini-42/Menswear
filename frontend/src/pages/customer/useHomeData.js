import { useEffect, useState } from "react";

/* ==========================================================================
   WIRE-UP FILE — the only place you connect Home to your existing project.
   Replace each loader with your real API service / hook. Nothing here talks
   to the backend until you do, and Home never shows dummy data.
   ========================================================================== */

// import { getCategories, getFeaturedProducts, getNewArrivals, getReviews } from "../services/api";
// import { useCart } from "../context/CartContext";
// import { useWishlist } from "../context/WishlistContext";
// import { useNotify } from "../components/Notification";

const loaders = {
  categories: null,   // e.g. () => getCategories()
  featured: null,     // e.g. () => getFeaturedProducts()
  newArrivals: null,  // e.g. () => getNewArrivals()
  reviews: null,      // e.g. () => getReviews()   (leave null if you have none)
};

// Maps your API fields -> what Home expects. Adjust field names to match your serializers.
const list = (res) => res?.data?.results ?? res?.data ?? res?.results ?? res ?? [];
const img = (o) => o.image || o.image_url || o.thumbnail || o.images?.[0]?.image || o.images?.[0] || "";

const toCategory = (c) => ({
  id: c.id, name: c.name, image: img(c),
  link: c.link || "/shop", // e.g. `/shop?category=${c.slug}` — use your existing shop filter
});
const toProduct = (p) => ({
  id: p.id, name: p.name || p.title, image: img(p),
  price: Number(p.original_price ?? p.price ?? 0),
  salePrice: p.discount_price ?? p.sale_price ?? null,
  sizes: p.sizes?.map?.((s) => s.name || s.size || s) ?? [],
  link: p.link || `/product/${p.id}`, // use your existing product route
});
const toReview = (r) => ({
  id: r.id, name: r.user_name || r.user?.first_name || r.name || "Customer",
  rating: Number(r.rating || 0), text: r.comment || r.text || r.review || "",
});

export default function useHomeData() {
  const [state, setState] = useState({ categories: [], featured: [], newArrivals: [], reviews: [], loading: true });

  useEffect(() => {
    let alive = true;
    const run = async (key, map) => {
      if (!loaders[key]) return [];
      try { return list(await loaders[key]()).map(map); } catch { return []; }
    };
    Promise.all([
      run("categories", toCategory), run("featured", toProduct),
      run("newArrivals", toProduct), run("reviews", toReview),
    ]).then(([categories, featured, newArrivals, reviews]) => {
      if (alive) setState({ categories, featured, newArrivals, reviews, loading: false });
    });
    return () => { alive = false; };
  }, []);

  // Connect your existing cart / wishlist / notification / newsletter here.
  const actions = {
    addToCart: (product) => {},        // e.g. cart.addToCart(product.id, 1)
    toggleWishlist: (product) => {},   // e.g. wishlist.toggle(product.id)
    notify: (type, message) => {},     // e.g. toast[type](message) — your custom toast, not alert()
    subscribe: null,                   // e.g. (email) => api.post("/newsletter/", { email }); keep null if no API exists
  };

  return { ...state, ...actions };
}
