import { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  Search,
  RefreshCw,
  X,
  ImagePlus,
  Package,
  Check,
  ArrowLeft,
  Upload,
  CircleAlert,
  Layers,
  CheckCircle2,
} from "lucide-react";
import { Link } from "react-router-dom";
import api from "../../services/api";
import AdminProductImages from "./AdminProductImages";
import "./AdminProducts.css";

const emptyForm = {
  name: "",
  sku: "",
  category: "",
  subcategory: "",
  description: "",
  fabric: "",
  color: "",
  occasion: "",
  sizes: [],
  price: "",
  discount_price: "",
  stock: 0,
  is_featured: false,
  is_new_arrival: false,
  is_active: true,
};

const SIZE_OPTIONS = ["XS", "S", "M", "L", "XL", "XXL", "XXXL"];
const STATUS_FILTERS = ["All", "Active", "Inactive"];

function getErrorMessage(error) {
  const data = error.response?.data;

  if (!data) {
    return error.message || "Something went wrong. Check your connection.";
  }

  if (typeof data === "string") return data;
  if (data.detail) return data.detail;

  return Object.entries(data)
    .map(([field, messages]) =>
      `${field}: ${
        Array.isArray(messages) ? messages.join(", ") : messages
      }`
    )
    .join(" | ");
}

function getList(data) {
  return Array.isArray(data) ? data : data?.results || [];
}

function makeSlug(value) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

const money = (value) => `₹${Number(value).toLocaleString("en-IN")}`;

export default function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [subcategories, setSubcategories] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [imageManagerProduct, setImageManagerProduct] = useState(null);

  const [form, setForm] = useState(emptyForm);
  const [imageFiles, setImageFiles] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // LOAD PRODUCTS, CATEGORIES AND SUBCATEGORIES
  const loadData = async () => {
    setLoading(true);
    setError("");

    try {
      const [
        productResponse,
        categoryResponse,
        subcategoryResponse,
      ] = await Promise.all([
        api.get("products/"),
        api.get("categories/"),
        api.get("subcategories/"),
      ]);

      setProducts(getList(productResponse.data));
      setCategories(getList(categoryResponse.data));
      setSubcategories(getList(subcategoryResponse.data));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // toast disappears by itself
  useEffect(() => {
    if (!success) return undefined;
    const timer = setTimeout(() => setSuccess(""), 4200);
    return () => clearTimeout(timer);
  }, [success]);

  // Escape closes the top-most layer
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      if (imageManagerProduct) return; // image manager handles its own Escape
      if (error && !modalOpen) setError("");
      else if (deleteTarget && !deleting) setDeleteTarget(null);
      else if (modalOpen && !saving) resetForm();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [error, modalOpen, deleteTarget, deleting, saving, imageManagerProduct]);

  // lock page scroll while a modal is open
  useEffect(() => {
    const locked = modalOpen || deleteTarget || (error && !modalOpen);
    const previous = document.body.style.overflow;
    if (locked) document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [modalOpen, deleteTarget, error]);

  // FILTER SUBCATEGORIES BY SELECTED CATEGORY
  const availableSubcategories = useMemo(
    () =>
      subcategories.filter(
        (item) =>
          String(item.category) === String(form.category) &&
          item.is_active
      ),
    [subcategories, form.category]
  );

  // SEARCH + STATUS FILTER
  const filteredProducts = useMemo(() => {
    const value = search.trim().toLowerCase();

    return products.filter((product) => {
      if (statusFilter === "Active" && !product.is_active) return false;
      if (statusFilter === "Inactive" && product.is_active) return false;

      if (!value) return true;

      return [
        product.name,
        product.sku,
        product.category_name,
        product.subcategory_name,
      ].some((item) => item?.toLowerCase().includes(value));
    });
  }, [products, search, statusFilter]);

  // RESET PRODUCT FORM
  const resetForm = () => {
    setForm(emptyForm);
    setEditingProduct(null);
    setImageFiles([]);
    setImagePreviews([]);
    setModalOpen(false);
    setError("");
  };

  // OPEN CREATE MODAL
  const openCreateModal = () => {
    setForm(emptyForm);
    setEditingProduct(null);
    setImageFiles([]);
    setImagePreviews([]);
    setError("");
    setModalOpen(true);
  };

  // OPEN EDIT MODAL
  const openEditModal = (product) => {
    setEditingProduct(product);

    setForm({
      name: product.name || "",
      sku: product.sku || "",
      category: String(product.category || ""),
      subcategory: product.subcategory
        ? String(product.subcategory)
        : "",
      description: product.description || "",
      fabric: product.fabric || "",
      color: product.color || "",
      occasion: product.occasion || "",
      sizes: product.sizes || [],
      price: product.price || "",
      discount_price: product.discount_price || "",
      stock: product.stock ?? 0,
      is_featured: product.is_featured ?? false,
      is_new_arrival: product.is_new_arrival ?? false,
      is_active: product.is_active ?? true,
    });

    setImageFiles([]);

    setImagePreviews(
      (product.images || []).map((item) => item.image)
    );

    setError("");
    setModalOpen(true);
  };

  // UPDATE FORM FIELD
  const updateField = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  // CATEGORY CHANGE
  const handleCategoryChange = (event) => {
    setForm((previous) => ({
      ...previous,
      category: event.target.value,
      subcategory: "",
    }));
  };

  // SIZE SELECTION
  const handleSizeChange = (size) => {
    setForm((previous) => ({
      ...previous,
      sizes: previous.sizes.includes(size)
        ? previous.sizes.filter((item) => item !== size)
        : [...previous.sizes, size],
    }));
  };

  // IMAGE UPLOAD PREVIEW
  const handleImages = (event) => {
    const files = Array.from(event.target.files || []);

    if (!files.length) return;

    const invalid = files.find(
      (file) =>
        !file.type.startsWith("image/") ||
        file.size > 5 * 1024 * 1024
    );

    if (invalid) {
      setError(
        "Choose valid image files. Each image must be 5 MB or less."
      );
      event.target.value = "";
      return;
    }

    setImageFiles((previous) => [...previous, ...files]);

    setImagePreviews((previous) => [
      ...previous,
      ...files.map((file) => URL.createObjectURL(file)),
    ]);

    setError("");
    event.target.value = "";
  };

  // REMOVE NEWLY SELECTED IMAGE
  const removeNewImage = (index) => {
    const existingImageCount =
      imagePreviews.length - imageFiles.length;

    const newFileIndex = index - existingImageCount;

    if (newFileIndex < 0) {
      setError(
        "Existing images cannot be removed here. Use Manage Images."
      );
      return;
    }

    const previewUrl = imagePreviews[index];

    if (previewUrl?.startsWith("blob:")) {
      URL.revokeObjectURL(previewUrl);
    }

    setImageFiles((previous) =>
      previous.filter((_, i) => i !== newFileIndex)
    );

    setImagePreviews((previous) =>
      previous.filter((_, i) => i !== index)
    );
  };

  // UPLOAD PRODUCT IMAGES
  const uploadProductImages = async (productId) => {
    for (let index = 0; index < imageFiles.length; index += 1) {
      const payload = new FormData();

      payload.append("product", productId);
      payload.append("image", imageFiles[index]);

      payload.append(
        "is_primary",
        String(index === 0 && !editingProduct?.images?.length)
      );

      await api.post("product-images/", payload);
    }
  };

  // CREATE OR UPDATE PRODUCT
  const handleSubmit = async (event) => {
    event.preventDefault();

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      if (Number(form.price) <= 0) {
        throw new Error("Product price must be greater than zero.");
      }

      if (
        form.discount_price &&
        Number(form.discount_price) >= Number(form.price)
      ) {
        throw new Error(
          "Discount price must be less than the original price."
        );
      }

      const payload = {
        name: form.name.trim(),
        slug: makeSlug(form.name),
        sku: form.sku.trim(),
        category: Number(form.category),
        subcategory: form.subcategory
          ? Number(form.subcategory)
          : null,
        description: form.description.trim(),
        fabric: form.fabric.trim(),
        color: form.color.trim(),
        occasion: form.occasion.trim(),
        sizes: form.sizes,
        price: form.price,
        discount_price: form.discount_price || null,
        stock: Number(form.stock),
        is_featured: form.is_featured,
        is_new_arrival: form.is_new_arrival,
        is_active: form.is_active,
      };

      let productId;

      if (editingProduct) {
        await api.patch(
          `products/${editingProduct.slug}/`,
          payload
        );

        productId = editingProduct.id;
      } else {
        const response = await api.post("products/", payload);
        productId = response.data.id;
      }

      await uploadProductImages(productId);

      // RELEASE LOCAL IMAGE PREVIEWS
      imagePreviews.forEach((preview) => {
        if (preview.startsWith("blob:")) {
          URL.revokeObjectURL(preview);
        }
      });

      resetForm();

      setSuccess(
        editingProduct
          ? "Product updated successfully."
          : "Product created successfully."
      );

      await loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  // DELETE PRODUCT
  const handleDelete = async () => {
    if (!deleteTarget) return;

    setDeleting(true);

    try {
      await api.delete(
        `products/${deleteTarget.slug}/`
      );

      setDeleteTarget(null);
      setSuccess("Product deleted successfully.");

      await loadData();
    } catch (err) {
      setError(getErrorMessage(err));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  // REFRESH AFTER IMAGE MANAGEMENT
  const handleImagesUpdated = async () => {
    await loadData();
  };

  const activeCount = products.filter(
    (item) => item.is_active
  ).length;

  const deleteImage =
    deleteTarget?.images?.find((i) => i.is_primary)?.image ||
    deleteTarget?.images?.[0]?.image;

  return (
    <div className="ap-page">
      {/* ---------------- TOP BAR ---------------- */}
      <header className="ap-topbar">
        <Link to="/admin/dashboard" className="ap-back">
          <ArrowLeft size={17} />
          <span>Dashboard</span>
        </Link>

        <div className="ap-brand">
          <b>ÉLAN</b>
          <i>.</i>
          <small>Administration</small>
        </div>
      </header>

      <main className="ap-content">
        {/* ---------------- HERO HEADING ---------------- */}
        <section className="ap-hero">
          <div className="ap-hero-text">
            <span className="ap-eyebrow">Inventory management</span>
            <h1>Products</h1>
            <p>Manage your menswear collection, pricing and stock.</p>
          </div>

          <button className="ap-btn-gold" onClick={openCreateModal}>
            <Plus size={18} />
            Add Product
          </button>
        </section>

        {/* ---------------- STATS ---------------- */}
        <section className="ap-stats">
          <article>
            <span className="ap-stat-icon"><Package size={20} /></span>
            <div>
              <small>Total Products</small>
              <strong>{products.length}</strong>
            </div>
          </article>

          <article>
            <span className="ap-stat-icon"><CheckCircle2 size={20} /></span>
            <div>
              <small>Active Products</small>
              <strong>{activeCount}</strong>
            </div>
          </article>

          <article>
            <span className="ap-stat-icon"><Layers size={20} /></span>
            <div>
              <small>Categories</small>
              <strong>{categories.length}</strong>
            </div>
          </article>
        </section>

        {/* ---------------- PRODUCT LIST ---------------- */}
        <section className="ap-panel">
          <div className="ap-toolbar">
            <div className="ap-toolbar-title">
              <h2>All Products</h2>
              <p>{filteredProducts.length} products found</p>
            </div>

            <div className="ap-search">
              <Search size={17} />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search products, SKU or category..."
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                >
                  <X size={15} />
                </button>
              )}
            </div>

            <button
              className="ap-refresh"
              onClick={loadData}
              disabled={loading}
              title="Refresh"
              aria-label="Refresh products"
            >
              <RefreshCw size={18} className={loading ? "ap-spin" : ""} />
            </button>
          </div>

          <div className="ap-filters" role="tablist">
            {STATUS_FILTERS.map((item) => (
              <button
                key={item}
                role="tab"
                aria-selected={statusFilter === item}
                className={statusFilter === item ? "active" : ""}
                onClick={() => setStatusFilter(item)}
              >
                {item}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="ap-loading">
              <RefreshCw className="ap-spin" size={26} />
              Loading products...
            </div>
          ) : (
            <div className="ap-table-wrap">
              <table className="ap-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>SKU</th>
                    <th>Category</th>
                    <th>Price</th>
                    <th>Stock</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredProducts.length === 0 ? (
                    <tr className="ap-empty-row">
                      <td colSpan="7">
                        <div className="ap-empty">
                          <span><Package size={30} /></span>
                          <h3>No products found</h3>
                          <p>Add your first product or change your search.</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredProducts.map((product) => {
                      const primaryImage =
                        product.images?.find(
                          (image) => image.is_primary
                        ) || product.images?.[0];

                      const lowStock = Number(product.stock) <= 5;

                      return (
                        <tr key={product.id}>
                          <td data-label="Product" className="ap-cell-product">
                            <div className="ap-item">
                              {primaryImage?.image ? (
                                <img
                                  src={primaryImage.image}
                                  alt={product.name}
                                />
                              ) : (
                                <div className="ap-image-placeholder">
                                  <ImagePlus size={20} />
                                </div>
                              )}

                              <div>
                                <strong>{product.name}</strong>
                                <small>
                                  {product.subcategory_name ||
                                    product.category_name}
                                </small>
                              </div>
                            </div>
                          </td>

                          <td data-label="SKU">{product.sku}</td>

                          <td data-label="Category">
                            {product.category_name || "—"}
                          </td>

                          <td data-label="Price">
                            <div className="ap-price">
                              <strong>
                                {money(
                                  product.discount_price || product.price
                                )}
                              </strong>

                              {product.discount_price && (
                                <small>{money(product.price)}</small>
                              )}
                            </div>
                          </td>

                          <td data-label="Stock">
                            <span className={`ap-stock ${lowStock ? "low" : ""}`}>
                              {product.stock}
                              {lowStock && <em>Low</em>}
                            </span>
                          </td>

                          <td data-label="Status">
                            <span
                              className={`ap-status ${
                                product.is_active ? "active" : "inactive"
                              }`}
                            >
                              {product.is_active ? "Active" : "Inactive"}
                            </span>
                          </td>

                          <td data-label="Actions" className="ap-cell-actions">
                            <div className="ap-actions">
                              <button
                                onClick={() => setImageManagerProduct(product)}
                                title="Manage product images"
                                aria-label="Manage product images"
                              >
                                <ImagePlus size={16} />
                              </button>

                              <button
                                onClick={() => openEditModal(product)}
                                title="Edit"
                                aria-label="Edit product"
                              >
                                <Pencil size={16} />
                              </button>

                              <button
                                className="delete"
                                onClick={() => setDeleteTarget(product)}
                                title="Delete"
                                aria-label="Delete product"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>

      {/* ---------------- SUCCESS TOAST ---------------- */}
      {success && (
        <div className="ap-toast" role="status">
          <span className="ap-toast-icon"><Check size={16} /></span>
          <p>{success}</p>
          <button onClick={() => setSuccess("")} aria-label="Dismiss message">
            <X size={15} />
          </button>
          <i className="ap-toast-bar" />
        </div>
      )}

      {/* ---------------- CREATE / EDIT MODAL ---------------- */}
      {modalOpen && (
        <div className="ap-overlay">
          <div
            className="ap-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ap-modal-title"
          >
            <div className="ap-modal-header">
              <div className="ap-mark" aria-hidden="true">É</div>

              <div className="ap-modal-title">
                <span className="ap-eyebrow">Élan menswear</span>
                <h2 id="ap-modal-title">
                  {editingProduct ? "Edit Product" : "Add New Product"}
                </h2>
              </div>

              <button
                className="ap-modal-close"
                onClick={resetForm}
                aria-label="Close"
                type="button"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="ap-form">
              <div className="ap-form-body">
                {/* BASIC DETAILS */}
                <h3 className="ap-section-title">Product details</h3>

                <div className="ap-form-grid">
                  <label>
                    Product Name *
                    <input
                      required
                      value={form.name}
                      onChange={(e) => updateField("name", e.target.value)}
                      placeholder="e.g. Premium Oxford Shirt"
                    />
                  </label>

                  <label>
                    SKU *
                    <input
                      required
                      value={form.sku}
                      onChange={(e) => updateField("sku", e.target.value)}
                      placeholder="e.g. ELN-OF-001"
                    />
                  </label>

                  <label>
                    Parent Category *
                    <select
                      required
                      value={form.category}
                      onChange={handleCategoryChange}
                    >
                      <option value="">Choose a category</option>

                      {categories
                        .filter((item) => item.is_active)
                        .map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.name}
                          </option>
                        ))}
                    </select>
                  </label>

                  <label>
                    Subcategory
                    <select
                      value={form.subcategory}
                      onChange={(e) =>
                        updateField("subcategory", e.target.value)
                      }
                      disabled={!form.category}
                    >
                      <option value="">Choose a subcategory</option>

                      {availableSubcategories.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Fabric
                    <input
                      value={form.fabric}
                      onChange={(e) => updateField("fabric", e.target.value)}
                      placeholder="e.g. Cotton"
                    />
                  </label>

                  <label>
                    Colour
                    <input
                      value={form.color}
                      onChange={(e) => updateField("color", e.target.value)}
                      placeholder="e.g. Navy Blue"
                    />
                  </label>

                  <label className="ap-span-2">
                    Occasion
                    <input
                      value={form.occasion}
                      onChange={(e) => updateField("occasion", e.target.value)}
                      placeholder="e.g. Office, Casual"
                    />
                  </label>
                </div>

                {/* PRICING */}
                <h3 className="ap-section-title">Pricing &amp; stock</h3>

                <div className="ap-form-grid three">
                  <label>
                    Price (₹) *
                    <input
                      required
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={form.price}
                      onChange={(e) => updateField("price", e.target.value)}
                    />
                  </label>

                  <label>
                    Discount Price (₹)
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.discount_price}
                      onChange={(e) =>
                        updateField("discount_price", e.target.value)
                      }
                    />
                  </label>

                  <label>
                    Stock Quantity *
                    <input
                      required
                      type="number"
                      min="0"
                      value={form.stock}
                      onChange={(e) => updateField("stock", e.target.value)}
                    />
                  </label>
                </div>

                {/* DESCRIPTION */}
                <h3 className="ap-section-title">Description</h3>

                <label className="ap-full">
                  <textarea
                    required
                    rows="4"
                    value={form.description}
                    onChange={(e) =>
                      updateField("description", e.target.value)
                    }
                    placeholder="Describe the product..."
                    aria-label="Description"
                  />
                </label>

                {/* SIZES */}
                <h3 className="ap-section-title">Available sizes</h3>

                <div className="ap-sizes">
                  {SIZE_OPTIONS.map((size) => (
                    <label key={size} className="ap-chip">
                      <input
                        type="checkbox"
                        checked={form.sizes.includes(size)}
                        onChange={() => handleSizeChange(size)}
                      />
                      <span>{size}</span>
                    </label>
                  ))}
                </div>

                {/* IMAGES */}
                <h3 className="ap-section-title">Product images</h3>

                <label className="ap-upload">
                  <span className="ap-upload-icon"><Upload size={22} /></span>
                  <strong>Upload product images</strong>
                  <small>JPG, PNG or WEBP · Maximum 5 MB each</small>

                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleImages}
                  />
                </label>

                {imagePreviews.length > 0 && (
                  <div className="ap-previews">
                    {imagePreviews.map((src, index) => (
                      <div key={`${src}-${index}`}>
                        <img src={src} alt={`Product preview ${index + 1}`} />

                        <button
                          type="button"
                          onClick={() => removeNewImage(index)}
                          title="Remove image"
                          aria-label="Remove image"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* SETTINGS */}
                <h3 className="ap-section-title">Visibility</h3>

                <div className="ap-switches">
                  <label className="ap-switch">
                    <input
                      type="checkbox"
                      checked={form.is_featured}
                      onChange={(e) =>
                        updateField("is_featured", e.target.checked)
                      }
                    />
                    <i />
                    <span>Featured Product</span>
                  </label>

                  <label className="ap-switch">
                    <input
                      type="checkbox"
                      checked={form.is_new_arrival}
                      onChange={(e) =>
                        updateField("is_new_arrival", e.target.checked)
                      }
                    />
                    <i />
                    <span>New Arrival</span>
                  </label>

                  <label className="ap-switch">
                    <input
                      type="checkbox"
                      checked={form.is_active}
                      onChange={(e) =>
                        updateField("is_active", e.target.checked)
                      }
                    />
                    <i />
                    <span>Active Product</span>
                  </label>
                </div>

                {/* FORM ERROR */}
                {error && (
                  <div className="ap-inline-error" role="alert">
                    <CircleAlert size={17} />
                    <span>{error}</span>
                  </div>
                )}
              </div>

              <div className="ap-modal-actions">
                <button
                  type="button"
                  className="ap-btn-ghost"
                  onClick={resetForm}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="ap-btn-gold"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingProduct
                      ? "Save Changes"
                      : "Create Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ---------------- PREMIUM DIALOG: DELETE ---------------- */}
      {deleteTarget && (
        <div
          className="ap-dialog-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !deleting)
              setDeleteTarget(null);
          }}
        >
          <div
            className="ap-dialog danger"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="ap-del-title"
            aria-describedby="ap-del-text"
          >
            <div className="ap-dialog-inner">
              <div className="ap-seal">
                <span><Trash2 size={26} /></span>
              </div>

              <span className="ap-dialog-eyebrow">Please confirm</span>
              <h3 id="ap-del-title">Delete this product?</h3>
              <i className="ap-rule" aria-hidden="true" />

              {deleteImage && (
                <img className="ap-dialog-thumb" src={deleteImage} alt="" />
              )}

              <p id="ap-del-text">
                You are about to permanently delete{" "}
                <strong>{deleteTarget.name}</strong> and its images. This
                action cannot be undone.
              </p>

              <div className="ap-dialog-actions">
                <button
                  className="ap-btn-ghost"
                  onClick={() => setDeleteTarget(null)}
                  disabled={deleting}
                  autoFocus
                >
                  Keep product
                </button>

                <button
                  className="ap-btn-gold"
                  onClick={handleDelete}
                  disabled={deleting}
                >
                  {deleting ? "Deleting..." : "Yes, delete"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ---------------- PREMIUM DIALOG: PAGE ERROR ---------------- */}
      {error && !modalOpen && (
        <div
          className="ap-dialog-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setError("");
          }}
        >
          <div
            className="ap-dialog danger"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="ap-err-title"
            aria-describedby="ap-err-text"
          >
            <div className="ap-dialog-inner">
              <div className="ap-seal">
                <span><CircleAlert size={28} /></span>
              </div>

              <span className="ap-dialog-eyebrow">Error</span>
              <h3 id="ap-err-title">Something went wrong</h3>
              <i className="ap-rule" aria-hidden="true" />
              <p id="ap-err-text">{error}</p>

              <div className="ap-dialog-actions">
                <button
                  className="ap-btn-gold"
                  onClick={() => setError("")}
                  autoFocus
                >
                  Understood
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ---------------- PRODUCT IMAGE MANAGER ---------------- */}
      {imageManagerProduct && (
        <AdminProductImages
          product={imageManagerProduct}
          onClose={() => setImageManagerProduct(null)}
          onUpdated={handleImagesUpdated}
        />
      )}
    </div>
  );
}
