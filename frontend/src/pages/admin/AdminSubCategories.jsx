import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  ImagePlus,
  Layers,
  CheckCircle2,
  XCircle,
  LoaderCircle,
  AlertTriangle,
  Check,
  FolderTree,
  Sparkles,
  RefreshCw,
  LayoutGrid,
  Table as TableIcon,
} from "lucide-react";

import api from "../../services/api";
import "./AdminSubCategories.css";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const emptyForm = {
  category: "",
  name: "",
  description: "",
  image: null,
  is_active: true,
};

export default function AdminSubCategories() {
  const [subcategories, setSubcategories] = useState([]);
  const [categories, setCategories] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [form, setForm] = useState(emptyForm);
  const [imagePreview, setImagePreview] = useState("");

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all"); // 'all', 'active', 'inactive'
  const [viewMode, setViewMode] = useState("table"); // 'table' | 'grid'

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [deleteId, setDeleteId] = useState(null);

  // ==================================
  // FETCH DATA
  // ==================================
  const fetchData = async () => {
    setLoading(true);
    setError("");

    try {
      const [categoryResponse, subcategoryResponse] = await Promise.all([
        api.get("categories/"),
        api.get("subcategories/"),
      ]);

      const categoryData =
        categoryResponse.data.results || categoryResponse.data;
      const subcategoryData =
        subcategoryResponse.data.results || subcategoryResponse.data;

      setCategories(Array.isArray(categoryData) ? categoryData : []);
      setSubcategories(Array.isArray(subcategoryData) ? subcategoryData : []);
    } catch (err) {
      console.error("Subcategory fetch error:", err);
      setError(
        err.response?.data?.detail ||
          "Unable to load categories and subcategories from server."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Keyboard accessibility: Escape to close modals
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      if (deleteId) setDeleteId(null);
      else if (success || (error && !showForm)) {
        setSuccess("");
        setError("");
      } else if (showForm) closeForm();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [deleteId, success, error, showForm]);

  // Lock body scroll when any modal is open
  useEffect(() => {
    const anyModalOpen =
      showForm ||
      Boolean(deleteId) ||
      Boolean(success) ||
      (Boolean(error) && !showForm);
    document.body.style.overflow = anyModalOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [showForm, deleteId, success, error]);

  // ==================================
  // FILTER DATA
  // ==================================
  const filteredSubcategories = useMemo(() => {
    return subcategories.filter((item) => {
      const query = search.trim().toLowerCase();
      const matchesSearch =
        !query ||
        item.name.toLowerCase().includes(query) ||
        (item.category_name &&
          item.category_name.toLowerCase().includes(query)) ||
        (item.description && item.description.toLowerCase().includes(query));

      const matchesCategory =
        categoryFilter === "all" || String(item.category) === categoryFilter;

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && item.is_active) ||
        (statusFilter === "inactive" && !item.is_active);

      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [subcategories, search, categoryFilter, statusFilter]);

  // ==================================
  // FORM HANDLERS
  // ==================================
  const openCreateForm = () => {
    setEditingId(null);
    setForm(emptyForm);
    setImagePreview("");
    setError("");
    setSuccess("");
    setShowForm(true);
  };

  const openEditForm = (item) => {
    setEditingId(item.id);
    setForm({
      category: String(item.category),
      name: item.name,
      description: item.description || "",
      image: null,
      is_active: item.is_active,
    });
    setImagePreview(item.image || "");
    setError("");
    setSuccess("");
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
    setImagePreview("");
    setError("");
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      setError("Only JPG, PNG and WEBP high-resolution images are allowed.");
      e.target.value = "";
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setError("Image size must not exceed 5 MB.");
      e.target.value = "";
      return;
    }

    setError("");
    setForm((previous) => ({
      ...previous,
      image: file,
    }));
    setImagePreview(URL.createObjectURL(file));
  };

  const removeSelectedImage = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setForm((prev) => ({ ...prev, image: null }));
    setImagePreview("");
  };

  // ==================================
  // CREATE / UPDATE
  // ==================================
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!form.category) {
      setError("Please select a parent category.");
      return;
    }

    if (!form.name.trim()) {
      setError("Please enter a subcategory name.");
      return;
    }

    const formData = new FormData();
    formData.append("category", form.category);
    formData.append("name", form.name.trim());
    formData.append("description", form.description);
    formData.append("is_active", form.is_active);

    if (form.image) {
      formData.append("image", form.image);
    }

    setSaving(true);

    try {
      if (editingId) {
        await api.patch(`subcategories/${editingId}/`, formData);
        setSuccess("Subcategory updated successfully.");
      } else {
        await api.post("subcategories/", formData);
        setSuccess("Subcategory created successfully.");
      }

      closeForm();
      await fetchData();

      setSuccess(
        editingId
          ? "Subcategory updated successfully."
          : "Subcategory created successfully."
      );
    } catch (err) {
      console.error("Subcategory save error:", err);
      const data = err.response?.data;
      if (data && typeof data === "object") {
        const firstError = Object.values(data).flat()[0];
        setError(
          typeof firstError === "string"
            ? firstError
            : "Unable to save subcategory. Please review inputs."
        );
      } else {
        setError("Unable to save subcategory. Please try again.");
      }
    } finally {
      setSaving(false);
    }
  };

  // ==================================
  // DELETE
  // ==================================
  const handleDelete = async () => {
    if (!deleteId) return;
    setError("");

    try {
      await api.delete(`subcategories/${deleteId}/`);
      setDeleteId(null);
      setSuccess("Subcategory deleted successfully from catalog.");
      await fetchData();
    } catch (err) {
      console.error("Delete error:", err);
      setDeleteId(null);
      setError(
        err.response?.data?.detail ||
          "Unable to delete subcategory. Verify dependent items first."
      );
    }
  };

  // ==================================
  // ACTIVATE / DEACTIVATE
  // ==================================
  const toggleStatus = async (item) => {
    setError("");

    try {
      await api.patch(`subcategories/${item.id}/`, {
        is_active: !item.is_active,
      });

      setSuccess(
        item.is_active
          ? `"${item.name}" moved to inactive archive.`
          : `"${item.name}" published to active boutique.`
      );

      await fetchData();
    } catch (err) {
      console.error("Status update error:", err);
      setError(
        err.response?.data?.detail || "Unable to update subcategory status."
      );
    }
  };

  // ==================================
  // STATISTICS & HELPERS
  // ==================================
  const activeCount = useMemo(
    () => subcategories.filter((item) => item.is_active).length,
    [subcategories]
  );

  const inactiveCount = useMemo(
    () => subcategories.filter((item) => !item.is_active).length,
    [subcategories]
  );

  const parentName = (item) =>
    item.category_name ||
    categories.find((cat) => cat.id === item.category)?.name ||
    "—";

  const deletingItem = useMemo(
    () => subcategories.find((sub) => sub.id === deleteId),
    [subcategories, deleteId]
  );

  const showNotice = Boolean(success) || (Boolean(error) && !showForm);

  const hasCreatedDate = useMemo(
    () => subcategories.some((item) => item.created_at || item.created_date),
    [subcategories]
  );

  const formatDate = (dateStr) => {
    if (!dateStr) return "—";
    try {
      return new Date(dateStr).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="elan-subcategory-page">
      {/* ========================================= */}
      {/* 2. SUBCATEGORY PAGE HEADER                */}
      {/* ========================================= */}
      <header className="elan-subcategory-header">
        <div className="elan-subcategory-header-glow" aria-hidden="true" />
        <span className="elan-subcategory-watermark" aria-hidden="true">
          É
        </span>

        <div className="elan-subcategory-header-content">
          {/* Top navigation row */}
          <div className="elan-subcategory-header-topbar">
            <Link to="/admin/dashboard" className="elan-subcategory-back-btn">
              <ArrowLeft size={14} />
              <span>Back to Dashboard</span>
            </Link>

            <div className="elan-subcategory-brand-badge">
              <span className="elan-subcategory-live-dot" />
              <span>ÉLAN Collection Architecture</span>
            </div>
          </div>

          {/* Hero title & actions */}
          <div className="elan-subcategory-header-hero">
            <div className="elan-subcategory-hero-copy">
              <div className="elan-subcategory-eyebrow">
                <Sparkles size={11} />
                <span>Collection Management</span>
              </div>
              <h1 className="elan-subcategory-title">Subcategory Management</h1>
              <p className="elan-subcategory-subtitle">
                Curate and organize your luxury collections.
              </p>
            </div>

            <div className="elan-subcategory-header-actions">
              <button
                type="button"
                onClick={fetchData}
                disabled={loading}
                title="Refresh catalog list"
                aria-label="Refresh catalog list"
                className="elan-subcategory-refresh-btn"
              >
                <RefreshCw
                  size={17}
                  className={loading ? "elan-subcategory-spin text-[#D4AF37]" : ""}
                />
              </button>

              <button
                type="button"
                onClick={openCreateForm}
                className="elan-subcategory-primary-btn"
              >
                <Plus size={18} />
                <span>Add Subcategory</span>
              </button>
            </div>
          </div>
        </div>

        <div className="elan-subcategory-gold-rule" />
      </header>

      {/* ========================================= */}
      {/* 3. STATISTICS SECTION (3 COMPACT CARDS)   */}
      {/* ========================================= */}
      <main className="elan-subcategory-main">
        <div className="elan-subcategory-stats-grid">
          {/* Total Subcategories */}
          <div className="elan-subcategory-stat-card elan-subcategory-stat-card-gold">
            <div className="elan-subcategory-stat-top">
              <span className="elan-subcategory-stat-label">
                Total Subcategories
              </span>
              <div className="elan-subcategory-stat-icon">
                <Layers size={18} />
              </div>
            </div>
            <div className="elan-subcategory-stat-number">
              {subcategories.length}
            </div>
            <div className="elan-subcategory-stat-desc">
              <FolderTree size={12} className="text-[#AA8222]" />
              <span>All catalog collection categories</span>
            </div>
          </div>

          {/* Active Subcategories */}
          <div className="elan-subcategory-stat-card elan-subcategory-stat-card-black">
            <div className="elan-subcategory-stat-top">
              <span className="elan-subcategory-stat-label">
                Active Subcategories
              </span>
              <div
                className="elan-subcategory-stat-icon"
                style={{ backgroundColor: "#111111", color: "#D4AF37" }}
              >
                <CheckCircle2 size={18} />
              </div>
            </div>
            <div className="elan-subcategory-stat-number">{activeCount}</div>
            <div className="elan-subcategory-stat-desc">
              <span className="elan-subcategory-dot-active" />
              <span>Published & visible to clients</span>
            </div>
          </div>

          {/* Inactive Subcategories */}
          <div className="elan-subcategory-stat-card elan-subcategory-stat-card-muted">
            <div className="elan-subcategory-stat-top">
              <span className="elan-subcategory-stat-label">
                Inactive Subcategories
              </span>
              <div
                className="elan-subcategory-stat-icon"
                style={{ backgroundColor: "#F0ECE1", color: "#77736B" }}
              >
                <XCircle size={18} />
              </div>
            </div>
            <div className="elan-subcategory-stat-number">{inactiveCount}</div>
            <div className="elan-subcategory-stat-desc">
              <span className="elan-subcategory-dot-inactive" />
              <span>Archived or in draft staging</span>
            </div>
          </div>
        </div>

        {/* ========================================= */}
        {/* 4. CONTROLS: SEARCH, FILTER & VIEW TOGGLE */}
        {/* ========================================= */}
        <section className="elan-subcategory-controls-panel">
          <div className="elan-subcategory-controls-row">
            {/* Search Input */}
            <div className="elan-subcategory-search-box">
              <Search size={16} className="elan-subcategory-search-icon" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search subcategory, parent collection, or keyword..."
                className="elan-subcategory-search-input"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="elan-subcategory-search-clear"
                  aria-label="Clear search"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Filter Group */}
            <div className="elan-subcategory-filter-group">
              {/* Parent Category Filter Dropdown */}
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="elan-subcategory-select"
              >
                <option value="all">All Parent Categories</option>
                {categories.map((category) => (
                  <option key={category.id} value={String(category.id)}>
                    {category.name}
                  </option>
                ))}
              </select>

              {/* Status Segment Filter */}
              <div className="elan-subcategory-segmented-control">
                <button
                  type="button"
                  onClick={() => setStatusFilter("all")}
                  className={`elan-subcategory-segment-btn ${
                    statusFilter === "all" ? "is-active" : ""
                  }`}
                >
                  ALL ({subcategories.length})
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter("active")}
                  className={`elan-subcategory-segment-btn ${
                    statusFilter === "active" ? "is-active" : ""
                  }`}
                >
                  ACTIVE ({activeCount})
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter("inactive")}
                  className={`elan-subcategory-segment-btn ${
                    statusFilter === "inactive" ? "is-active" : ""
                  }`}
                >
                  INACTIVE ({inactiveCount})
                </button>
              </div>

              {/* View Switcher (Table / Grid) */}
              <div className="elan-subcategory-view-toggle">
                <button
                  type="button"
                  onClick={() => setViewMode("table")}
                  title="Table list view"
                  aria-label="Table view"
                  className={`elan-subcategory-view-btn ${
                    viewMode === "table" ? "is-active" : ""
                  }`}
                >
                  <TableIcon size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  title="Grid cards view"
                  aria-label="Grid view"
                  className={`elan-subcategory-view-btn ${
                    viewMode === "grid" ? "is-active" : ""
                  }`}
                >
                  <LayoutGrid size={16} />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* ========================================= */}
        {/* SUBCATEGORY MANAGEMENT LIST / GRID        */}
        {/* ========================================= */}
        <section className="elan-subcategory-catalog-card">
          {/* Subcategory Listing Header Bar */}
          <div className="elan-subcategory-listing-bar">
            <div className="elan-subcategory-listing-bar-title">
              <span className="elan-subcategory-live-dot" />
              <h2>Curated Collections</h2>
            </div>

            <div className="elan-subcategory-listing-bar-meta">
              <span>
                Showing <strong>{filteredSubcategories.length}</strong> of{" "}
                <strong>{subcategories.length}</strong> collections
              </span>
              {(search ||
                categoryFilter !== "all" ||
                statusFilter !== "all") && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setCategoryFilter("all");
                    setStatusFilter("all");
                  }}
                  className="elan-subcategory-reset-filters-btn"
                >
                  Reset filters
                </button>
              )}
            </div>
          </div>

          {/* Loading State */}
          {loading ? (
            <div className="elan-subcategory-loading-state">
              <LoaderCircle
                className="elan-subcategory-spin text-[#D4AF37]"
                size={32}
              />
              <h3 className="elan-subcategory-loading-title">
                Retrieving ÉLAN catalog architecture...
              </h3>
              <p className="elan-subcategory-loading-sub">
                Synchronizing with master boutique repository
              </p>
            </div>
          ) : filteredSubcategories.length === 0 ? (
            /* Empty State */
            <div className="elan-subcategory-empty-state">
              <div className="elan-subcategory-empty-icon">
                <Layers size={30} />
              </div>
              <h3 className="elan-subcategory-empty-title">
                No subcategories located
              </h3>
              <p className="elan-subcategory-empty-desc">
                {search || categoryFilter !== "all" || statusFilter !== "all"
                  ? "No collection records matched your filter criteria. Adjust your search or clear active filters."
                  : "Your boutique catalog does not contain any subcategories yet. Establish your first line below."}
              </p>
              <div className="elan-subcategory-empty-actions">
                {(search ||
                  categoryFilter !== "all" ||
                  statusFilter !== "all") && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch("");
                      setCategoryFilter("all");
                      setStatusFilter("all");
                    }}
                    className="elan-subcategory-outline-btn"
                  >
                    Clear Filters
                  </button>
                )}
                <button
                  type="button"
                  onClick={openCreateForm}
                  className="elan-subcategory-primary-btn"
                >
                  <Plus size={16} />
                  <span>Add Subcategory</span>
                </button>
              </div>
            </div>
          ) : viewMode === "grid" ? (
            /* GRID VIEW */
            <div className="elan-subcategory-grid-container">
              {filteredSubcategories.map((item) => (
                <article key={item.id} className="elan-subcategory-card">
                  {/* Card Image Banner */}
                  <div className="elan-subcategory-card-media">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.name}
                        className="elan-subcategory-card-img"
                      />
                    ) : (
                      <div className="elan-subcategory-card-placeholder">
                        <ImagePlus size={28} />
                        <span>No lookbook asset</span>
                      </div>
                    )}

                    {/* Status Badge */}
                    <div className="elan-subcategory-card-status-badge">
                      <button
                        type="button"
                        onClick={() => toggleStatus(item)}
                        className={`elan-subcategory-status-badge ${
                          item.is_active ? "is-active" : "is-inactive"
                        }`}
                      >
                        <span
                          style={{
                            width: 6,
                            height: 6,
                            borderRadius: "50%",
                            backgroundColor: item.is_active
                              ? "#D4AF37"
                              : "#77736B",
                            display: "inline-block",
                          }}
                        />
                        {item.is_active ? "Active" : "Inactive"}
                      </button>
                    </div>

                    {/* Parent Category Pill */}
                    <span className="elan-subcategory-card-parent-pill">
                      {parentName(item)}
                    </span>
                  </div>

                  {/* Card Body */}
                  <div className="elan-subcategory-card-body">
                    <div>
                      <span className="elan-subcategory-card-eyebrow">
                        Collection
                      </span>
                      <h3 className="elan-subcategory-card-name">{item.name}</h3>
                      <p className="elan-subcategory-card-desc">
                        {item.description ||
                          "No editorial description recorded."}
                      </p>
                    </div>

                    <div className="elan-subcategory-card-footer">
                      <button
                        type="button"
                        onClick={() => toggleStatus(item)}
                        className="elan-subcategory-card-toggle-btn"
                      >
                        {item.is_active
                          ? "Deactivate line"
                          : "Publish to boutique"}
                      </button>

                      <div className="elan-subcategory-card-actions">
                        <button
                          type="button"
                          onClick={() => openEditForm(item)}
                          aria-label={`Edit ${item.name}`}
                          title="Edit subcategory"
                          className="elan-subcategory-icon-action-btn"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteId(item.id)}
                          aria-label={`Delete ${item.name}`}
                          title="Delete subcategory"
                          className="elan-subcategory-icon-action-btn is-delete"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            /* TABLE VIEW */
            <div className="elan-subcategory-table-wrapper">
              <table className="elan-subcategory-table">
                <thead>
                  <tr>
                    <th style={{ width: 80 }}>Visual</th>
                    <th>Subcategory Name</th>
                    <th>Parent Category</th>
                    <th>Description</th>
                    <th>Status</th>
                    {hasCreatedDate && <th>Created Date</th>}
                    <th style={{ textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSubcategories.map((item) => (
                    <tr key={item.id}>
                      {/* Image Thumbnail */}
                      <td>
                        <div className="elan-subcategory-cell-thumb">
                          {item.image ? (
                            <img src={item.image} alt={item.name} />
                          ) : (
                            <ImagePlus size={18} />
                          )}
                        </div>
                      </td>

                      {/* Subcategory Name */}
                      <td>
                        <div className="elan-subcategory-cell-title">
                          {item.name}
                        </div>
                      </td>

                      {/* Parent Category */}
                      <td>
                        <span className="elan-subcategory-parent-pill">
                          <FolderTree size={12} className="text-[#AA8222]" />
                          {parentName(item)}
                        </span>
                      </td>

                      {/* Description */}
                      <td>
                        <div
                          className="elan-subcategory-cell-desc"
                          title={item.description}
                        >
                          {item.description || "—"}
                        </div>
                      </td>

                      {/* Status */}
                      <td>
                        <button
                          type="button"
                          onClick={() => toggleStatus(item)}
                          title="Click to toggle public visibility"
                          className={`elan-subcategory-status-badge ${
                            item.is_active ? "is-active" : "is-inactive"
                          }`}
                        >
                          <span
                            style={{
                              width: 6,
                              height: 6,
                              borderRadius: "50%",
                              backgroundColor: item.is_active
                                ? "#D4AF37"
                                : "#77736B",
                              display: "inline-block",
                            }}
                          />
                          {item.is_active ? "Active" : "Inactive"}
                        </button>
                      </td>

                      {/* Created Date (only if present) */}
                      {hasCreatedDate && (
                        <td>
                          <span className="elan-subcategory-cell-date">
                            {formatDate(item.created_at || item.created_date)}
                          </span>
                        </td>
                      )}

                      {/* Actions */}
                      <td>
                        <div className="elan-subcategory-actions-cell">
                          <button
                            type="button"
                            onClick={() => openEditForm(item)}
                            title="Edit Subcategory"
                            aria-label={`Edit ${item.name}`}
                            className="elan-subcategory-icon-action-btn"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteId(item.id)}
                            title="Delete Subcategory"
                            aria-label={`Delete ${item.name}`}
                            className="elan-subcategory-icon-action-btn is-delete"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>

      {/* ======================================================== */}
      {/* 5. ADD / EDIT SUBCATEGORY MODAL                          */}
      {/* ======================================================== */}
      {showForm && (
        <div
          className="elan-subcategory-modal-scrim"
          role="dialog"
          aria-modal="true"
          aria-label={editingId ? "Edit Subcategory" : "Create New Subcategory"}
          onClick={(e) => {
            if (e.target === e.currentTarget) closeForm();
          }}
        >
          <div className="elan-subcategory-modal-card">
            <div className="elan-subcategory-modal-accent-line" />

            {/* Modal Header */}
            <div className="elan-subcategory-modal-header">
              <div>
                <div className="elan-subcategory-modal-monogram">
                  <Sparkles size={12} />
                  <span>ÉLAN Collection Editor</span>
                </div>
                <h2 className="elan-subcategory-modal-title">
                  {editingId ? "Edit Subcategory" : "Create New Subcategory"}
                </h2>
                <p className="elan-subcategory-modal-subtitle">
                  {editingId
                    ? "Update collection specifications, parent association, and lookbook visual."
                    : "Add a refined new subcategory line to your menswear catalog."}
                </p>
              </div>

              <button
                type="button"
                onClick={closeForm}
                aria-label="Close dialog"
                className="elan-subcategory-modal-close-btn"
              >
                <X size={18} />
              </button>
            </div>

            <div className="elan-subcategory-gold-rule" />

            {/* Modal Form */}
            <form onSubmit={handleSubmit} className="elan-subcategory-form">
              {error && (
                <div className="elan-subcategory-alert-box" role="alert">
                  <AlertTriangle
                    size={18}
                    className="text-[#AA8222] shrink-0"
                  />
                  <div>
                    <strong style={{ display: "block", marginBottom: 2 }}>
                      Attention Required
                    </strong>
                    <span>{error}</span>
                  </div>
                </div>
              )}

              <div className="elan-subcategory-form-grid">
                {/* Parent Category */}
                <div className="elan-subcategory-form-group">
                  <label className="elan-subcategory-form-label">
                    Parent Category <span>*</span>
                  </label>
                  <select
                    name="category"
                    value={form.category}
                    onChange={handleChange}
                    required
                    className="elan-subcategory-form-select"
                  >
                    <option value="">Select a parent category</option>
                    {categories.map((category) => (
                      <option key={category.id} value={String(category.id)}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                  <span className="elan-subcategory-form-hint">
                    Primary department where this subcategory resides
                  </span>
                </div>

                {/* Subcategory Name */}
                <div className="elan-subcategory-form-group">
                  <label className="elan-subcategory-form-label">
                    Subcategory Name <span>*</span>
                  </label>
                  <input
                    type="text"
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    required
                    maxLength={150}
                    placeholder="e.g. Classic Oxford, Linen Button-Down, Resort Casual"
                    className="elan-subcategory-form-input"
                  />
                  <span className="elan-subcategory-form-hint">
                    Exquisite collection name shown to customers
                  </span>
                </div>

                {/* Description */}
                <div className="elan-subcategory-form-group elan-subcategory-form-full">
                  <label className="elan-subcategory-form-label">
                    Editorial Description
                  </label>
                  <textarea
                    name="description"
                    value={form.description}
                    onChange={handleChange}
                    rows={3}
                    placeholder="Describe the silhouette, fabric, weave, or occasion suitable for this collection line..."
                    className="elan-subcategory-form-textarea"
                  />
                </div>

                {/* Image Upload Area */}
                <div className="elan-subcategory-form-group elan-subcategory-form-full">
                  <label className="elan-subcategory-form-label">
                    Lookbook Visual Asset
                  </label>
                  <label className="elan-subcategory-dropzone">
                    {imagePreview ? (
                      <div className="elan-subcategory-preview-wrap">
                        <img
                          src={imagePreview}
                          alt="Asset preview"
                          className="elan-subcategory-preview-img"
                        />
                        <button
                          type="button"
                          onClick={removeSelectedImage}
                          title="Remove image"
                          className="elan-subcategory-remove-img-btn"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ) : (
                      <div className="elan-subcategory-dropzone-icon">
                        <ImagePlus size={22} />
                      </div>
                    )}

                    <span className="elan-subcategory-dropzone-text">
                      {imagePreview
                        ? "Replace Selected Asset"
                        : "Select Lookbook Photograph"}
                    </span>
                    <span className="elan-subcategory-dropzone-sub">
                      JPG, PNG, or WEBP · High-resolution atelier asset · Up to 5 MB
                    </span>

                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleImageChange}
                      style={{ display: "none" }}
                    />
                  </label>
                </div>

                {/* Active Storefront Toggle */}
                <div className="elan-subcategory-form-group elan-subcategory-form-full">
                  <div className="elan-subcategory-toggle-box">
                    <input
                      type="checkbox"
                      id="subcat-is-active"
                      name="is_active"
                      checked={form.is_active}
                      onChange={handleChange}
                      className="elan-subcategory-toggle-input"
                    />
                    <label
                      htmlFor="subcat-is-active"
                      style={{ cursor: "pointer" }}
                    >
                      <span className="elan-subcategory-toggle-title">
                        Publish to Active Boutique
                      </span>
                      <span className="elan-subcategory-toggle-desc">
                        When active, this subcategory and its associated luxury products are visible in client navigation and filters.
                      </span>
                    </label>
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="elan-subcategory-modal-footer">
                <button
                  type="button"
                  onClick={closeForm}
                  className="elan-subcategory-outline-btn"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="elan-subcategory-primary-btn"
                >
                  {saving && (
                    <LoaderCircle
                      size={16}
                      className="elan-subcategory-spin"
                    />
                  )}
                  <span>
                    {saving
                      ? "Saving..."
                      : editingId
                      ? "Save Changes"
                      : "Create Subcategory"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 6. DELETE CONFIRMATION MODAL                             */}
      {/* ======================================================== */}
      {deleteId && (
        <div
          className="elan-subcategory-modal-scrim"
          role="alertdialog"
          aria-modal="true"
          aria-label="Confirm Subcategory Removal"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDeleteId(null);
          }}
        >
          <div className="elan-subcategory-modal-card elan-subcategory-modal-card--sm">
            <div className="elan-subcategory-modal-accent-line" />

            <div className="elan-subcategory-dialog-body">
              <div className="elan-subcategory-dialog-icon">
                <Trash2 size={24} />
              </div>

              <div
                className="elan-subcategory-eyebrow"
                style={{ marginBottom: 8 }}
              >
                <span>✦ Catalog Removal ✦</span>
              </div>

              <h2 className="elan-subcategory-dialog-title">
                Delete Subcategory?
              </h2>

              <p className="elan-subcategory-dialog-desc">
                Are you sure you wish to permanently remove{" "}
                <strong>
                  "{deletingItem?.name || "this subcategory"}"
                </strong>{" "}
                from the ÉLAN catalog? This action cannot be undone.
              </p>

              <div className="elan-subcategory-dialog-actions">
                <button
                  type="button"
                  onClick={() => setDeleteId(null)}
                  className="elan-subcategory-outline-btn"
                >
                  Keep in Boutique
                </button>

                <button
                  type="button"
                  onClick={handleDelete}
                  className="elan-subcategory-delete-confirm-btn"
                >
                  Confirm Removal
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 7. SUCCESS / SYSTEM NOTICE DIALOG                        */}
      {/* ======================================================== */}
      {showNotice && !deleteId && (
        <div
          className="elan-subcategory-modal-scrim"
          role="alertdialog"
          aria-modal="true"
          aria-label={success ? "Success Notification" : "Error Notification"}
          onClick={() => {
            setSuccess("");
            setError("");
          }}
        >
          <div
            className="elan-subcategory-modal-card elan-subcategory-modal-card--sm"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="elan-subcategory-modal-accent-line" />

            <div className="elan-subcategory-dialog-body">
              <div
                className="elan-subcategory-dialog-icon"
                style={{
                  backgroundColor: success ? "#080808" : "#221100",
                  borderColor: success ? "#D4AF37" : "#E28B20",
                  color: success ? "#D4AF37" : "#E28B20",
                }}
              >
                {success ? <Check size={28} /> : <AlertTriangle size={26} />}
              </div>

              <div
                className="elan-subcategory-eyebrow"
                style={{ marginBottom: 8 }}
              >
                <span>{success ? "✦ Confirmation ✦" : "✦ System Notice ✦"}</span>
              </div>

              <h2 className="elan-subcategory-dialog-title">
                {success ? "Action Completed" : "Action Unsuccessful"}
              </h2>

              <p className="elan-subcategory-dialog-desc">
                {success || error}
              </p>

              <button
                type="button"
                onClick={() => {
                  setSuccess("");
                  setError("");
                }}
                className="elan-subcategory-primary-btn"
                style={{ width: "100%", justifyContent: "center" }}
              >
                <span>{success ? "Continue" : "Dismiss"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}