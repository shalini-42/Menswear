import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Search,
  SlidersHorizontal,
  ChevronDown,
  X,
  LayoutGrid,
  Sparkles,
  Shirt,
  Eye,
  Check,
  Package,
  ShoppingBag,
} from "lucide-react";

import api from "../../services/api";
import "./Shop.css";

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const EMPTY_SUBCATEGORIES = [];

export default function Shop() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);

  const [loading, setLoading] = useState(true);
  const [categoryLoading, setCategoryLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [ordering, setOrdering] = useState("-created_at");

  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedSubcategory, setSelectedSubcategory] = useState("all");

  // Dialog State: Mobile Filter Drawer
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const filterDrawerRef = useRef(null);
  const filterTriggerRef = useRef(null);

  // Dialog State: Quick View Shirt Modal
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const quickViewRef = useRef(null);
  const quickViewTriggerRef = useRef(null);

  // Load categories once
  useEffect(() => {
    let active = true;

    const fetchCategories = async () => {
      try {
        setCategoryLoading(true);
        const response = await api.get("categories/");
        const data = response.data;

        if (!active) return;
        setCategories(Array.isArray(data) ? data : data.results || []);
      } catch (err) {
        console.error("Category loading error:", err);
        if (active) setCategories([]);
      } finally {
        if (active) setCategoryLoading(false);
      }
    };

    fetchCategories();

    return () => {
      active = false;
    };
  }, []);

  const activeCategories = useMemo(
    () => categories.filter((category) => category.is_active !== false),
    [categories]
  );

  const currentCategory = useMemo(
    () =>
      activeCategories.find(
        (category) => String(category.id) === String(selectedCategory)
      ),
    [activeCategories, selectedCategory]
  );

  const availableSubcategories =
    currentCategory?.subcategories ?? EMPTY_SUBCATEGORIES;

  const currentSubcategory = useMemo(
    () =>
      availableSubcategories.find(
        (item) => String(item.id) === String(selectedSubcategory)
      ),
    [availableSubcategories, selectedSubcategory]
  );

  const categorySlug = currentCategory?.slug || "";
  const subcategorySlug = currentSubcategory?.slug || "";

  // Fetch products with 300ms debounce
  useEffect(() => {
    let active = true;

    const fetchProducts = async () => {
      try {
        setLoading(true);
        setError("");

        const params = { ordering };

        if (search.trim()) {
          params.search = search.trim();
        }

        if (selectedCategory !== "all" && categorySlug) {
          params.category = categorySlug;
        }

        if (selectedSubcategory !== "all" && subcategorySlug) {
          params.subcategory = subcategorySlug;
        }

        const response = await api.get("products/", { params });

        if (!active) return;
        const data = response.data;
        setProducts(Array.isArray(data) ? data : data.results || []);
      } catch (err) {
        if (!active) return;
        console.error("Product loading error:", err);
        setError(
          err.response?.data?.detail ||
            "Unable to load products. Please try again."
        );
      } finally {
        if (active) setLoading(false);
      }
    };

    const timer = setTimeout(fetchProducts, 300);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [
    search,
    ordering,
    selectedCategory,
    selectedSubcategory,
    categorySlug,
    subcategorySlug,
  ]);

  // Accessible Focus Trapping & Restoration Controller
  useEffect(() => {
    const isModalOpen = mobileFiltersOpen || quickViewProduct !== null;
    document.body.style.overflow = isModalOpen ? "hidden" : "unset";

    let activeModalElement = null;
    if (mobileFiltersOpen) {
      activeModalElement = filterDrawerRef.current;
    } else if (quickViewProduct) {
      activeModalElement = quickViewRef.current;
    }

    if (activeModalElement) {
      const focusables = activeModalElement.querySelectorAll(FOCUSABLE_SELECTOR);
      if (focusables.length > 0) {
        const timer = setTimeout(() => focusables[0].focus(), 30);

        const handleKeyDown = (e) => {
          if (e.key === "Escape") {
            setMobileFiltersOpen(false);
            setQuickViewProduct(null);
            return;
          }

          if (e.key === "Tab") {
            const currentFocusables = Array.from(
              activeModalElement.querySelectorAll(FOCUSABLE_SELECTOR)
            );
            if (currentFocusables.length === 0) return;

            const first = currentFocusables[0];
            const last = currentFocusables[currentFocusables.length - 1];

            if (e.shiftKey && document.activeElement === first) {
              e.preventDefault();
              last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
              e.preventDefault();
              first.focus();
            }
          }
        };

        window.addEventListener("keydown", handleKeyDown);

        return () => {
          clearTimeout(timer);
          window.removeEventListener("keydown", handleKeyDown);
          document.body.style.overflow = "unset";
        };
      }
    } else {
      if (quickViewTriggerRef.current) {
        quickViewTriggerRef.current.focus();
        quickViewTriggerRef.current = null;
      } else if (filterTriggerRef.current) {
        filterTriggerRef.current.focus();
        filterTriggerRef.current = null;
      }
    }
  }, [mobileFiltersOpen, quickViewProduct]);

  const getProductImage = (product) => {
    const images = product.images || [];
    const primaryImage =
      images.find((image) => image.is_primary) || images[0];
    return primaryImage?.image || null;
  };

  const getPrice = (product) =>
    Number(product.discount_price || product.price || 0);

  const formatPrice = (price) =>
    `₹${Number(price || 0).toLocaleString("en-IN")}`;

  const selectCategory = (categoryId) => {
    setSelectedCategory(String(categoryId));
    setSelectedSubcategory("all");
    setMobileFiltersOpen(false);
  };

  const selectSubcategory = (subcategoryId) => {
    setSelectedSubcategory(String(subcategoryId));
    setMobileFiltersOpen(false);
  };

  const clearFilters = () => {
    setSelectedCategory("all");
    setSelectedSubcategory("all");
    setSearch("");
    setOrdering("-created_at");
    setMobileFiltersOpen(false);
  };

  const openQuickView = (product, e) => {
    e.preventDefault();
    e.stopPropagation();
    quickViewTriggerRef.current = e.currentTarget;
    setQuickViewProduct(product);
  };

  const selectedCategoryName = currentCategory?.name || "All Collections";
  const selectedSubcategoryName = currentSubcategory?.name;

  return (
    <main className="shp-luxe-page">
      {/* Hero Presentation */}
      <section className="shp-hero-banner">
        <div className="shp-hero-inner">
          <div className="shp-gold-badge">
            <Sparkles size={12} />
            <span>ÉLAN BOYS SHIRT ATELIER</span>
          </div>

          <h1>
            Bespoke Shirts for <em>Young Gentlemen</em>
          </h1>

          <p>
            Explore luxury crisp oxfords, breathable linen button-downs, and celebration shirts tailored for boys with effortless sophistication.
          </p>

          <a href="#shp-collection-grid" className="btn-shp-explore">
            <span>Explore Atelier Collection</span>
            <ArrowRight size={16} />
          </a>
        </div>
      </section>

      {/* Category Monogram Strip */}
      <section className="shp-category-strip" aria-label="Shirt categories">
        <div className="shp-category-header">
          <span className="strip-kicker">DISCOVER BY WEAVE & STYLE</span>
          <h2>Atelier Categories</h2>
        </div>

        {categoryLoading ? (
          <div className="shp-category-loading">
            <span className="shp-small-spinner" />
            <span>Loading categories...</span>
          </div>
        ) : activeCategories.length > 0 ? (
          <div className="shp-category-scroll">
            <button
              type="button"
              className={`shp-cat-pill ${selectedCategory === "all" ? "is-active" : ""}`}
              onClick={() => selectCategory("all")}
              aria-pressed={selectedCategory === "all"}
            >
              <div className="cat-icon-frame all-products">
                <LayoutGrid size={22} />
              </div>
              <span className="cat-name">All Shirts</span>
            </button>

            {activeCategories.map((category) => (
              <button
                type="button"
                key={category.id}
                className={`shp-cat-pill ${
                  selectedCategory === String(category.id) ? "is-active" : ""
                }`}
                onClick={() => selectCategory(category.id)}
                aria-pressed={selectedCategory === String(category.id)}
              >
                <div className="cat-icon-frame">
                  {category.image ? (
                    <img src={category.image} alt={category.name} loading="lazy" />
                  ) : (
                    <span className="cat-letter">
                      {category.name?.charAt(0)?.toUpperCase()}
                    </span>
                  )}
                </div>
                <span className="cat-name">{category.name}</span>
              </button>
            ))}
          </div>
        ) : (
          <p className="shp-category-loading">No categories currently configured.</p>
        )}
      </section>

      {/* Main Collection & Filters Section */}
      <section className="shp-main-section" id="shp-collection-grid">
        {/* Controls Toolbar */}
        <div className="shp-toolbar">
          <div className="shp-title-block">
            <span className="toolbar-kicker">CURATED SELECTION</span>
            <h2>{selectedSubcategoryName || selectedCategoryName}</h2>
            <p className="toolbar-count">
              {loading
                ? "Updating collection..."
                : `${products.length} bespoke ${products.length === 1 ? "shirt" : "shirts"} found`}
            </p>
          </div>

          <div className="shp-actions-cluster">
            {/* Search Input */}
            <div className="shp-search-wrap">
              <Search size={16} className="search-icon" />
              <input
                type="search"
                placeholder="Search by weave, color, fit..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search shirts"
              />
              {search && (
                <button
                  type="button"
                  className="search-clear-btn"
                  onClick={() => setSearch("")}
                  aria-label="Clear search query"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Sort Selector */}
            <div className="shp-sort-wrap">
              <SlidersHorizontal size={15} className="sort-icon" />
              <select
                value={ordering}
                onChange={(e) => setOrdering(e.target.value)}
                aria-label="Sort shirts by"
              >
                <option value="-created_at">Newest First</option>
                <option value="created_at">Oldest First</option>
                <option value="price">Price: Low to High</option>
                <option value="-price">Price: High to Low</option>
                <option value="name">Name: A to Z</option>
                <option value="-name">Name: Z to A</option>
              </select>
              <ChevronDown size={14} className="chevron-icon" />
            </div>

            {/* Mobile Filters Trigger */}
            <button
              ref={filterTriggerRef}
              type="button"
              className="btn-mobile-filters"
              onClick={() => setMobileFiltersOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={mobileFiltersOpen}
            >
              <SlidersHorizontal size={16} />
              <span>Filters</span>
            </button>
          </div>
        </div>

        {/* Two-Column Grid: Desktop Sidebar + Product Cards */}
        <div className="shp-body-layout">
          {/* Desktop Filter Sidebar */}
          <aside className="shp-desktop-sidebar">
            <div className="sidebar-filter-top">
              <h3>Filter Shirts</h3>
              <button
                type="button"
                className="btn-clear-all"
                onClick={clearFilters}
              >
                CLEAR ALL
              </button>
            </div>

            {/* Categories */}
            <div className="sidebar-group">
              <h4>Shirt Categories</h4>
              <button
                type="button"
                className={`filter-btn-item ${
                  selectedCategory === "all" ? "is-selected" : ""
                }`}
                onClick={() => selectCategory("all")}
              >
                <span>All Collections</span>
                {selectedCategory === "all" && <Check size={14} className="gold-check" />}
              </button>

              {activeCategories.map((category) => (
                <button
                  type="button"
                  key={category.id}
                  className={`filter-btn-item ${
                    selectedCategory === String(category.id) ? "is-selected" : ""
                  }`}
                  onClick={() => selectCategory(category.id)}
                >
                  <span>{category.name}</span>
                  {selectedCategory === String(category.id) && (
                    <Check size={14} className="gold-check" />
                  )}
                </button>
              ))}
            </div>

            {/* Subcategories */}
            {selectedCategory !== "all" && (
              <div className="sidebar-group">
                <h4>Styles & Weaves</h4>
                <button
                  type="button"
                  className={`filter-btn-item ${
                    selectedSubcategory === "all" ? "is-selected" : ""
                  }`}
                  onClick={() => selectSubcategory("all")}
                >
                  <span>All {selectedCategoryName}</span>
                  {selectedSubcategory === "all" && (
                    <Check size={14} className="gold-check" />
                  )}
                </button>

                {availableSubcategories.map((subcategory) => (
                  <button
                    type="button"
                    key={subcategory.id}
                    className={`filter-btn-item ${
                      selectedSubcategory === String(subcategory.id)
                        ? "is-selected"
                        : ""
                    }`}
                    onClick={() => selectSubcategory(subcategory.id)}
                  >
                    <span>{subcategory.name}</span>
                    {selectedSubcategory === String(subcategory.id) && (
                      <Check size={14} className="gold-check" />
                    )}
                  </button>
                ))}

                {availableSubcategories.length === 0 && (
                  <p className="no-subcats-note">No subcategories listed.</p>
                )}
              </div>
            )}
          </aside>

          {/* Results Grid Area */}
          <div className="shp-results-area">
            {/* Active Filter Pill */}
            {(selectedCategory !== "all" || selectedSubcategory !== "all") && (
              <div className="shp-active-filter-banner">
                <span className="banner-txt">
                  Filtering by: <strong>{selectedSubcategoryName || selectedCategoryName}</strong>
                </span>
                <button
                  type="button"
                  className="btn-remove-filter"
                  onClick={() => {
                    if (selectedSubcategory !== "all") {
                      setSelectedSubcategory("all");
                    } else {
                      setSelectedCategory("all");
                    }
                  }}
                  aria-label="Remove active filter"
                >
                  <X size={14} />
                  <span>Reset Filter</span>
                </button>
              </div>
            )}

            {loading ? (
              <div className="shp-loading-box" role="status">
                <div className="shp-gold-spinner" />
                <p>Discovering tailored pieces from the atelier...</p>
              </div>
            ) : error ? (
              <div className="shp-error-box" role="alert">
                <p>{error}</p>
                <button type="button" onClick={clearFilters} className="btn-retry-filters">
                  Reset Filters
                </button>
              </div>
            ) : products.length === 0 ? (
              <div className="shp-empty-box">
                <div className="empty-search-icon">
                  <Search size={32} />
                </div>
                <h3>No Tailored Shirts Found</h3>
                <p>
                  We couldn't find shirts matching your current criteria. Try adjusting your search keyword or selected category.
                </p>
                <button
                  type="button"
                  className="btn-reset-filters-gold"
                  onClick={clearFilters}
                >
                  Clear All Filters
                </button>
              </div>
            ) : (
              <div className="shp-product-grid">
                {products.map((product) => {
                  const image = getProductImage(product);
                  const hasDiscount =
                    product.discount_price &&
                    Number(product.discount_price) < Number(product.price);
                  const originalPrice = Number(product.price || 0);
                  const displayPrice = getPrice(product);

                  const discountPercent = hasDiscount
                    ? Math.round(((originalPrice - displayPrice) / originalPrice) * 100)
                    : 0;

                  return (
                    <article className="shp-card" key={product.id}>
                      <Link
                        to={`/product/${product.slug}`}
                        className="shp-card-link"
                      >
                        {/* Image Frame */}
                        <div className="shp-card-thumb">
                          {image ? (
                            <img
                              src={image}
                              alt={product.name}
                              loading="lazy"
                            />
                          ) : (
                            <div className="shp-card-thumb-fallback">
                              <Shirt size={32} />
                              <span>ÉLAN ATELIER</span>
                            </div>
                          )}

                          {/* Badges */}
                          <div className="shp-card-badges">
                            {product.is_new_arrival && (
                              <span className="card-badge new">
                                <Sparkles size={10} /> NEW DROP
                              </span>
                            )}
                            {hasDiscount && (
                              <span className="card-badge sale">
                                {discountPercent}% OFF
                              </span>
                            )}
                            {Number(product.stock) <= 0 && (
                              <span className="card-badge out-stock">
                                OUT OF STOCK
                              </span>
                            )}
                          </div>

                          {/* Quick View Button */}
                          <button
                            type="button"
                            className="btn-quick-view"
                            onClick={(e) => openQuickView(product, e)}
                            aria-label={`Quick view ${product.name}`}
                          >
                            <Eye size={15} />
                            <span>Quick View</span>
                          </button>
                        </div>

                        {/* Details */}
                        <div className="shp-card-body">
                          <span className="shp-card-category">
                            {product.subcategory_name ||
                              product.category_name ||
                              "BOYS BESPOKE SHIRT"}
                          </span>

                          <h3 className="shp-card-title">{product.name}</h3>

                          <div className="shp-card-pricing">
                            <strong className="current-price">
                              {formatPrice(displayPrice)}
                            </strong>

                            {hasDiscount && (
                              <del className="original-price">
                                {formatPrice(originalPrice)}
                              </del>
                            )}
                          </div>

                          <div className="shp-card-footer">
                            <span
                              className={`stock-indicator ${
                                Number(product.stock) > 0 ? "in" : "out"
                              }`}
                            >
                              <span className="dot" />
                              <span>
                                {Number(product.stock) > 0 ? "In Stock" : "Reserved"}
                              </span>
                            </span>

                            <span className="explore-arrow">
                              <span>Details</span>
                              <ArrowRight size={13} />
                            </span>
                          </div>
                        </div>
                      </Link>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ======================================================== */}
      {/* 1. QUICK VIEW SHIRT DIALOG MESSAGE BOX MODAL             */}
      {/* ======================================================== */}
      {quickViewProduct && (
        <div
          className="shp-dialog-backdrop"
          onClick={() => setQuickViewProduct(null)}
        >
          <div
            ref={quickViewRef}
            className="shp-dialog-modal quickview-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="qv-title"
            tabIndex={-1}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="dialog-close-corner"
              onClick={() => setQuickViewProduct(null)}
              aria-label="Close quick view"
            >
              <X size={18} />
            </button>

            <div className="quickview-grid">
              <div className="qv-image-frame">
                {getProductImage(quickViewProduct) ? (
                  <img
                    src={getProductImage(quickViewProduct)}
                    alt={quickViewProduct.name}
                  />
                ) : (
                  <div className="qv-fallback">
                    <Shirt size={40} />
                  </div>
                )}
              </div>

              <div className="qv-details-pane">
                <span className="dialog-kicker">ÉLAN ATELIER QUICK VIEW</span>
                <h2 id="qv-title">{quickViewProduct.name}</h2>

                <div className="qv-price-deck">
                  <strong>{formatPrice(getPrice(quickViewProduct))}</strong>
                  {quickViewProduct.discount_price && (
                    <del>{formatPrice(quickViewProduct.price)}</del>
                  )}
                </div>

                <p className="qv-desc">
                  {quickViewProduct.description ||
                    "Expertly tailored for boys using reinforced collar stitching, premium cotton weave, and comfortable movement ease."}
                </p>

                {quickViewProduct.sizes?.length > 0 && (
                  <div className="qv-sizes-row">
                    <span className="qv-sizes-label">Available Sizes:</span>
                    <div className="qv-size-chips">
                      {quickViewProduct.sizes.map((sz) => (
                        <span className="qv-size-chip" key={sz}>
                          {sz}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="qv-actions">
                  <Link
                    to={`/product/${quickViewProduct.slug}`}
                    className="btn-view-full-atelier"
                    onClick={() => setQuickViewProduct(null)}
                  >
                    <span>View Complete Shirt Details</span>
                    <ArrowRight size={16} />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 2. MOBILE FILTER DRAWER DIALOG MODAL                     */}
      {/* ======================================================== */}
      {mobileFiltersOpen && (
        <div
          className="shp-drawer-backdrop"
          onClick={() => setMobileFiltersOpen(false)}
        >
          <div
            ref={filterDrawerRef}
            className="shp-filter-drawer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="drawer-title"
            tabIndex={-1}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="drawer-header">
              <div>
                <span className="dialog-kicker">ATELIER FILTERS</span>
                <h2 id="drawer-title">Refine Shirts</h2>
              </div>
              <button
                type="button"
                className="drawer-close-btn"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters drawer"
              >
                <X size={20} />
              </button>
            </div>

            <div className="drawer-body-scroll">
              {/* Category Options */}
              <div className="drawer-filter-group">
                <h3>Shirt Category</h3>
                <button
                  type="button"
                  className={`drawer-option-pill ${
                    selectedCategory === "all" ? "active" : ""
                  }`}
                  onClick={() => selectCategory("all")}
                >
                  <span>All Collections</span>
                  {selectedCategory === "all" && <Check size={14} />}
                </button>

                {activeCategories.map((category) => (
                  <button
                    type="button"
                    key={category.id}
                    className={`drawer-option-pill ${
                      selectedCategory === String(category.id) ? "active" : ""
                    }`}
                    onClick={() => selectCategory(category.id)}
                  >
                    <span>{category.name}</span>
                    {selectedCategory === String(category.id) && <Check size={14} />}
                  </button>
                ))}
              </div>

              {/* Subcategories */}
              {selectedCategory !== "all" && (
                <div className="drawer-filter-group">
                  <h3>Weaves & Subcategories</h3>
                  <button
                    type="button"
                    className={`drawer-option-pill ${
                      selectedSubcategory === "all" ? "active" : ""
                    }`}
                    onClick={() => selectSubcategory("all")}
                  >
                    <span>All {selectedCategoryName}</span>
                    {selectedSubcategory === "all" && <Check size={14} />}
                  </button>

                  {availableSubcategories.map((subcat) => (
                    <button
                      type="button"
                      key={subcat.id}
                      className={`drawer-option-pill ${
                        selectedSubcategory === String(subcat.id) ? "active" : ""
                      }`}
                      onClick={() => selectSubcategory(subcat.id)}
                    >
                      <span>{subcat.name}</span>
                      {selectedSubcategory === String(subcat.id) && <Check size={14} />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="drawer-footer-actions">
              <button
                type="button"
                className="btn-drawer-clear"
                onClick={clearFilters}
              >
                Clear Filters
              </button>

              <button
                type="button"
                className="btn-drawer-apply"
                onClick={() => setMobileFiltersOpen(false)}
              >
                Apply ({products.length})
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
