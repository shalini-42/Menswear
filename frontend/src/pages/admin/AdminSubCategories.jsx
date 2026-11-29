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
  ShieldAlert,
  SlidersHorizontal,
} from "lucide-react";

import api from "../../services/api";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const emptyForm = {
  category: "",
  name: "",
  description: "",
  image: null,
  is_active: true,
};

// Luxury Haute Couture Theme Tokens, Typography & Animations
const themeCss = `
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,600&family=Jost:wght@300;400;500;600;700&display=swap');

.elan-page {
  font-family: 'Jost', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

.elan-display {
  font-family: 'Cormorant Garamond', Georgia, serif;
}

/* Luxury Gold & Line Accents */
.elan-gold-gradient {
  background: linear-gradient(135deg, #f7e7be 0%, #d4af37 50%, #aa8222 100%);
}

.elan-gold-rule {
  height: 1px;
  background: linear-gradient(90deg, transparent 0%, rgba(212, 175, 55, 0.2) 15%, #d4af37 50%, rgba(212, 175, 55, 0.2) 85%, transparent 100%);
}

.elan-gold-glow {
  box-shadow: 0 0 35px -5px rgba(212, 175, 55, 0.3);
}

.elan-dialog-shadow {
  box-shadow: 0 25px 60px -15px rgba(0, 0, 0, 0.75), 0 0 40px rgba(212, 175, 55, 0.2);
}

/* Back Link Button */
.ar-back {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 18px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: #d4af37;
  border: 1px solid rgba(212, 175, 55, 0.45);
  background: rgba(212, 175, 55, 0.08);
  backdrop-filter: blur(10px);
  text-decoration: none;
  transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);
}
.ar-back:hover {
  background: #d4af37;
  color: #000000;
  border-color: #d4af37;
  transform: translateX(-3px);
  box-shadow: 0 4px 18px rgba(212, 175, 55, 0.3);
}

/* Focus Rings */
.ar-back:focus-visible,
.elan-page button:focus-visible,
.elan-page select:focus-visible,
.elan-page input:focus-visible,
.elan-page textarea:focus-visible {
  outline: 2px solid #d4af37;
  outline-offset: 2px;
}

/* Modal Animations */
@keyframes elan-pop {
  from {
    opacity: 0;
    transform: translateY(16px) scale(0.97);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.elan-pop {
  animation: elan-pop 0.28s cubic-bezier(0.16, 1, 0.3, 1) both;
}

@media (prefers-reduced-motion: reduce) {
  .elan-pop {
    animation: none;
  }
}
`;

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

  // Close dialogs with Escape key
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deleteId, success, error, showForm]);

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

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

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
        await api.patch(
          `subcategories/${editingId}/`,
          formData
        );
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
      await api.patch(
        `subcategories/${item.id}/`,
        {
          is_active: !item.is_active,
        }
      );

      setSuccess(
        item.is_active
          ? `"${item.name}" moved to inactive archive.`
          : `"${item.name}" published to active boutique.`
      );

      await fetchData();
    } catch (err) {
      console.error("Status update error:", err);

      setError(
        err.response?.data?.detail ||
          "Unable to update subcategory status."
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

  const fieldClass =
    "w-full border border-neutral-300 bg-white px-4 py-3.5 text-base sm:text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-[#d4af37] focus:ring-1 focus:ring-[#d4af37]/40";

  return (
    <div className="elan-page min-h-screen bg-[#f7f6f2] text-neutral-900 selection:bg-[#d4af37]/30 selection:text-black">
      <style>{themeCss}</style>

      {/* ========================================= */}
      {/* LUXURY ATELIER HEADER                     */}
      {/* ========================================= */}
      <header className="relative overflow-hidden bg-[#070707] text-white">
        {/* Ambient Gold Radial Accents */}
        <div
          className="pointer-events-none absolute inset-0 opacity-30"
          style={{
            background:
              "radial-gradient(ellipse at 15% 10%, rgba(212, 175, 55, 0.28), transparent 55%), radial-gradient(ellipse at 85% 90%, rgba(212, 175, 55, 0.16), transparent 50%)",
          }}
          aria-hidden="true"
        />

        {/* Subtle Watermark Monogram */}
        <span
          className="elan-display pointer-events-none absolute -right-6 -top-12 select-none text-[12rem] font-bold leading-none text-white/[0.03] md:text-[18rem]"
          aria-hidden="true"
        >
          É
        </span>

        <div className="relative mx-auto max-w-7xl px-4 pb-14 pt-8 sm:px-6 md:px-8 md:pb-16 md:pt-10">
          {/* Top Bar with Breadcrumbs & Live Counter */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Link to="/admin/dashboard" className="ar-back">
              <ArrowLeft size={14} />
              <span>Back to Dashboard</span>
            </Link>

            <div className="hidden items-center gap-3 text-xs tracking-[0.2em] text-[#d4af37] sm:flex">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#d4af37] shadow-[0_0_8px_#d4af37]" />
              <span>ÉLAN BOYS' SHIRT ATELIER</span>
            </div>
          </div>

          {/* Hero Branding & Primary Actions */}
          <div className="mt-8 flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 border border-[#d4af37]/35 bg-[#d4af37]/10 px-3 py-1 text-[11px] font-semibold tracking-[0.24em] text-[#f2db9b] backdrop-blur-sm">
                <Sparkles size={12} className="text-[#d4af37]" />
                COLLECTION ARCHITECTURE
              </div>

              <h1 className="elan-display mt-3 text-4xl font-semibold tracking-tight text-white sm:text-5xl md:text-6xl">
                Boys' Shirt Subcategories
              </h1>

              <p className="mt-3 text-sm leading-relaxed text-neutral-300 sm:text-base">
                Curate specialized boys' shirt lines—from crisp linen formals to casual
                resort button-downs—giving discerning shoppers effortless discovery.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={fetchData}
                disabled={loading}
                title="Refresh catalog list"
                aria-label="Refresh catalog list"
                className="inline-flex h-[48px] w-[48px] items-center justify-center border border-white/20 bg-white/5 text-neutral-300 transition hover:border-[#d4af37] hover:bg-[#d4af37]/10 hover:text-[#d4af37] active:scale-95 disabled:opacity-50"
              >
                <RefreshCw size={17} className={loading ? "animate-spin text-[#d4af37]" : ""} />
              </button>

              {/* ADD SUBCATEGORY PRIMARY BUTTON (GOLD BG, BLACK TEXT) */}
              <button
                onClick={openCreateForm}
                className="group relative inline-flex h-[48px] items-center justify-center gap-2.5 bg-[#d4af37] px-6 text-xs font-bold tracking-[0.16em] text-black transition-all duration-200 hover:bg-[#e6c35a] hover:shadow-[0_4px_22px_rgba(212,175,55,0.45)] active:scale-[0.98]"
              >
                <Plus size={18} className="text-black transition-transform duration-200 group-hover:rotate-90" />
                <span className="font-bold text-black">ADD SUBCATEGORY</span>
              </button>
            </div>
          </div>
        </div>

        {/* Radiant Gold Rule Accent */}
        <div className="elan-gold-rule" />
      </header>

      {/* ========================================= */}
      {/* MAIN CONTENT AREA                         */}
      {/* ========================================= */}
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 md:px-8">
        {/* EXECUTIVE KPI STATS STRIP */}
        <div className="-mt-12 mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {/* Total Subcategories */}
          <div className="relative overflow-hidden border border-neutral-200/80 bg-white p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition hover:border-[#d4af37]/60">
            <div className="absolute left-0 top-0 h-1 w-full bg-gradient-to-r from-[#d4af37] via-[#f3dfa7] to-[#d4af37]" />
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] font-semibold tracking-[0.18em] text-neutral-500 uppercase">
                  Total Subcategories
                </p>
                <p className="elan-display mt-2 text-4xl font-semibold text-black sm:text-5xl">
                  {subcategories.length}
                </p>
              </div>
              <div className="flex h-12 w-12 items-center justify-center border border-[#d4af37]/40 bg-[#faf7f0] text-[#b8922a]">
                <Layers size={22} />
              </div>
            </div>
            <div className="mt-4 flex items-center gap-2 text-xs text-neutral-500">
              <FolderTree size={13} className="text-[#b8922a]" />
              <span>Catalog structure records</span>
            </div>
          </div>

          {/* Active in Boutique */}
          <div className="relative overflow-hidden border border-neutral-200/80 bg-white p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition hover:border-black">
            <div className="absolute left-0 top-0 h-1 w-full bg-black" />
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] font-semibold tracking-[0.18em] text-neutral-500 uppercase">
                  Active in Boutique
                </p>
                <p className="elan-display mt-2 text-4xl font-semibold text-black sm:text-5xl">
                  {activeCount}
                </p>
              </div>
              <div className="flex h-12 w-12 items-center justify-center border border-black/20 bg-neutral-900 text-[#d4af37]">
                <CheckCircle2 size={22} />
              </div>
            </div>
            <div className="mt-4 flex items-center gap-2 text-xs text-emerald-700">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-600" />
              <span>Visible to online shoppers</span>
            </div>
          </div>

          {/* Inactive / Staged */}
          <div className="relative overflow-hidden border border-neutral-200/80 bg-white p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition hover:border-neutral-400">
            <div className="absolute left-0 top-0 h-1 w-full bg-neutral-300" />
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] font-semibold tracking-[0.18em] text-neutral-500 uppercase">
                  Inactive / Drafts
                </p>
                <p className="elan-display mt-2 text-4xl font-semibold text-neutral-400 sm:text-5xl">
                  {inactiveCount}
                </p>
              </div>
              <div className="flex h-12 w-12 items-center justify-center border border-neutral-200 bg-neutral-100 text-neutral-400">
                <XCircle size={22} />
              </div>
            </div>
            <div className="mt-4 flex items-center gap-2 text-xs text-neutral-500">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-neutral-400" />
              <span>Hidden from public storefront</span>
            </div>
          </div>
        </div>

        {/* SEARCH, FILTER & VIEW CONTROLS */}
        <section className="mb-6 border border-neutral-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400"
                size={18}
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by subcategory, parent collection, or keyword..."
                className={`${fieldClass} pl-11 pr-10`}
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 text-neutral-400 hover:text-black"
                  aria-label="Clear search"
                >
                  <X size={15} />
                </button>
              )}
            </div>

            {/* Parent Category Filter Dropdown */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="w-full sm:w-auto">
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className={`${fieldClass} min-w-[200px] cursor-pointer`}
                >
                  <option value="all">All Parent Categories</option>
                  {categories.map((category) => (
                    <option key={category.id} value={String(category.id)}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Status Segment Filter */}
              <div className="flex w-full items-center border border-neutral-300 bg-neutral-100 p-1 sm:w-auto">
                <button
                  type="button"
                  onClick={() => setStatusFilter("all")}
                  className={`px-3.5 py-1.5 text-xs font-semibold tracking-wider transition ${
                    statusFilter === "all"
                      ? "bg-black text-[#d4af37] shadow-sm"
                      : "text-neutral-600 hover:text-black"
                  }`}
                >
                  ALL ({subcategories.length})
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter("active")}
                  className={`px-3.5 py-1.5 text-xs font-semibold tracking-wider transition ${
                    statusFilter === "active"
                      ? "bg-black text-[#d4af37] shadow-sm"
                      : "text-neutral-600 hover:text-black"
                  }`}
                >
                  ACTIVE ({activeCount})
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter("inactive")}
                  className={`px-3.5 py-1.5 text-xs font-semibold tracking-wider transition ${
                    statusFilter === "inactive"
                      ? "bg-black text-[#d4af37] shadow-sm"
                      : "text-neutral-600 hover:text-black"
                  }`}
                >
                  INACTIVE ({inactiveCount})
                </button>
              </div>

              {/* View Switcher (Desktop & Tablet) */}
              <div className="hidden items-center border border-neutral-300 bg-neutral-100 p-1 sm:flex">
                <button
                  type="button"
                  onClick={() => setViewMode("table")}
                  title="Table dossier view"
                  aria-label="Table view"
                  className={`p-1.5 transition ${
                    viewMode === "table"
                      ? "bg-black text-[#d4af37]"
                      : "text-neutral-500 hover:text-black"
                  }`}
                >
                  <TableIcon size={17} />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  title="Grid cards view"
                  aria-label="Grid view"
                  className={`p-1.5 transition ${
                    viewMode === "grid"
                      ? "bg-black text-[#d4af37]"
                      : "text-neutral-500 hover:text-black"
                  }`}
                >
                  <LayoutGrid size={17} />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* SUBCATEGORIES CATALOG LIST */}
        <section className="overflow-hidden border border-neutral-200/90 bg-white shadow-sm">
          {/* Section Sub-Bar */}
          <div className="flex flex-wrap items-center justify-between border-b border-neutral-200 bg-[#faf9f5] px-5 py-4 sm:px-6">
            <div className="flex items-center gap-3">
              <span className="flex h-2.5 w-2.5 items-center justify-center rounded-full bg-[#d4af37]" />
              <h2 className="elan-display text-2xl font-semibold tracking-tight text-black">
                Catalog Subcategories
              </h2>
            </div>

            <div className="flex items-center gap-3 text-xs text-neutral-500">
              <span>
                Displaying <strong>{filteredSubcategories.length}</strong> of{" "}
                <strong>{subcategories.length}</strong> entries
              </span>
              {(search || categoryFilter !== "all" || statusFilter !== "all") && (
                <button
                  onClick={() => {
                    setSearch("");
                    setCategoryFilter("all");
                    setStatusFilter("all");
                  }}
                  className="font-medium text-[#b8922a] underline decoration-[#d4af37] underline-offset-2 hover:text-black"
                >
                  Reset filters
                </button>
              )}
            </div>
          </div>

          {/* Loading State */}
          {loading ? (
            <div className="flex flex-col items-center justify-center gap-3 py-24 text-neutral-500">
              <LoaderCircle className="animate-spin text-[#d4af37]" size={32} />
              <p className="elan-display text-xl text-black">
                Retrieving ÉLAN catalog architecture...
              </p>
              <p className="text-xs text-neutral-400">
                Synchronizing with master boutique repository
              </p>
            </div>
          ) : filteredSubcategories.length === 0 ? (
            /* Empty State */
            <div className="px-6 py-20 text-center">
              <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center border border-[#d4af37]/60 bg-[#fdfbf6] text-[#b8922a] shadow-[0_0_20px_rgba(212,175,55,0.15)]">
                <Layers size={32} />
              </div>

              <h3 className="elan-display text-3xl font-semibold text-black">
                No subcategories located
              </h3>

              <p className="mx-auto mt-2 max-w-md text-sm text-neutral-500">
                {search || categoryFilter !== "all" || statusFilter !== "all"
                  ? "No collection records matched your criteria. Adjust your search or clear active filters."
                  : "Your boys' shirt catalog does not have any subcategories yet. Create your first line below."}
              </p>

              <div className="mt-7 flex items-center justify-center gap-3">
                {(search || categoryFilter !== "all" || statusFilter !== "all") && (
                  <button
                    onClick={() => {
                      setSearch("");
                      setCategoryFilter("all");
                      setStatusFilter("all");
                    }}
                    className="border border-neutral-300 bg-white px-5 py-3.5 text-xs font-bold tracking-wider text-neutral-700 transition hover:border-black hover:text-black"
                  >
                    CLEAR FILTERS
                  </button>
                )}

                {/* EMPTY STATE ADD SUBCATEGORY BUTTON (GOLD BG, BLACK TEXT) */}
                <button
                  onClick={openCreateForm}
                  className="inline-flex items-center gap-2 bg-[#d4af37] px-6 py-3.5 text-xs font-bold tracking-wider text-black transition hover:bg-[#e6c35a] hover:shadow-[0_4px_18px_rgba(212,175,55,0.35)] active:scale-95"
                >
                  <Plus size={18} className="text-black" />
                  <span className="font-bold text-black">ADD SUBCATEGORY</span>
                </button>
              </div>
            </div>
          ) : viewMode === "grid" ? (
            /* GRID CARDS VIEW */
            <div className="grid grid-cols-1 gap-6 p-6 sm:grid-cols-2 lg:grid-cols-3">
              {filteredSubcategories.map((item) => (
                <article
                  key={item.id}
                  className="group relative flex flex-col justify-between border border-neutral-200 bg-white transition-all duration-300 hover:border-[#d4af37] hover:shadow-xl hover:shadow-black/5"
                >
                  {/* Card Image Banner */}
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#faf8f3]">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.name}
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center text-[#d4af37]/70">
                        <ImagePlus size={32} />
                        <span className="mt-2 text-[10px] font-semibold tracking-widest text-neutral-400 uppercase">
                          No Preview Available
                        </span>
                      </div>
                    )}

                    {/* Status Badge */}
                    <div className="absolute left-3 top-3">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-bold tracking-widest uppercase shadow-sm ${
                          item.is_active
                            ? "bg-black text-[#d4af37] border border-[#d4af37]/40"
                            : "bg-white/95 text-neutral-600 border border-neutral-300"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            item.is_active ? "bg-[#d4af37]" : "bg-neutral-400"
                          }`}
                        />
                        {item.is_active ? "Active" : "Archived"}
                      </span>
                    </div>

                    {/* Parent Category Pill */}
                    <div className="absolute right-3 top-3">
                      <span className="border border-black/10 bg-white/90 px-2.5 py-1 text-[11px] font-medium text-neutral-800 backdrop-blur-sm">
                        {parentName(item)}
                      </span>
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <p className="text-[11px] font-semibold tracking-[0.2em] text-[#b8922a] uppercase">
                        COLLECTION
                      </p>
                      <h3 className="elan-display mt-1 text-2xl font-semibold text-black">
                        {item.name}
                      </h3>
                      <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-neutral-500">
                        {item.description || "No description provided for this collection."}
                      </p>
                    </div>

                    {/* Card Actions */}
                    <div className="mt-6 flex items-center justify-between border-t border-neutral-100 pt-4">
                      <button
                        onClick={() => toggleStatus(item)}
                        className={`text-xs font-semibold tracking-wider transition ${
                          item.is_active
                            ? "text-neutral-700 hover:text-black"
                            : "text-[#b8922a] hover:text-black"
                        }`}
                      >
                        {item.is_active ? "Deactivate" : "Activate"}
                      </button>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => openEditForm(item)}
                          aria-label={`Edit ${item.name}`}
                          className="flex h-9 w-9 items-center justify-center border border-neutral-200 text-neutral-700 transition hover:border-[#d4af37] hover:bg-[#d4af37] hover:text-black"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          onClick={() => setDeleteId(item.id)}
                          aria-label={`Delete ${item.name}`}
                          className="flex h-9 w-9 items-center justify-center border border-neutral-200 text-neutral-700 transition hover:border-black hover:bg-black hover:text-[#d4af37]"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            /* TABLE VIEW (DESKTOP & TABLET) */
            <>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left">
                  <thead className="border-b border-black bg-black text-[11px] tracking-[0.16em] text-[#d4af37] uppercase">
                    <tr>
                      <th className="px-6 py-4 font-semibold">Visual</th>
                      <th className="px-6 py-4 font-semibold">Subcategory Title</th>
                      <th className="px-6 py-4 font-semibold">Parent Category</th>
                      <th className="px-6 py-4 font-semibold">Visibility</th>
                      <th className="px-6 py-4 text-right font-semibold">Management</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-neutral-200">
                    {filteredSubcategories.map((item) => (
                      <tr
                        key={item.id}
                        className="group transition-colors hover:bg-[#fbf9f4]"
                      >
                        {/* Thumbnail Visual */}
                        <td className="px-6 py-4.5 align-middle">
                          {item.image ? (
                            <div className="relative h-14 w-14 overflow-hidden border border-neutral-200 bg-neutral-100 shadow-sm transition-transform duration-300 group-hover:scale-105 group-hover:border-[#d4af37]">
                              <img
                                src={item.image}
                                alt={item.name}
                                className="h-full w-full object-cover"
                              />
                            </div>
                          ) : (
                            <div className="flex h-14 w-14 items-center justify-center border border-dashed border-[#d4af37]/50 bg-[#fdfbf6] text-[#b8922a]">
                              <ImagePlus size={18} />
                            </div>
                          )}
                        </td>

                        {/* Title & Description */}
                        <td className="px-6 py-4.5 align-middle">
                          <p className="elan-display text-xl font-semibold text-black transition group-hover:text-[#b8922a]">
                            {item.name}
                          </p>
                          <p className="mt-0.5 max-w-sm truncate text-xs text-neutral-400">
                            {item.description || "No description provided"}
                          </p>
                        </td>

                        {/* Parent Category */}
                        <td className="px-6 py-4.5 align-middle">
                          <span className="inline-flex items-center gap-1.5 border border-neutral-200 bg-white px-3 py-1 text-xs font-medium text-neutral-800">
                            <FolderTree size={12} className="text-[#b8922a]" />
                            {parentName(item)}
                          </span>
                        </td>

                        {/* Status Toggle Switch */}
                        <td className="px-6 py-4.5 align-middle">
                          <button
                            type="button"
                            onClick={() => toggleStatus(item)}
                            title="Toggle public visibility"
                            className={`group/btn inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold tracking-wider transition ${
                              item.is_active
                                ? "bg-black text-[#d4af37] hover:bg-neutral-800"
                                : "border border-neutral-300 bg-white text-neutral-500 hover:border-black hover:text-black"
                            }`}
                          >
                            <span
                              className={`h-2 w-2 rounded-full ${
                                item.is_active
                                  ? "bg-[#d4af37] shadow-[0_0_6px_#d4af37]"
                                  : "bg-neutral-300"
                              }`}
                            />
                            <span>{item.is_active ? "ACTIVE" : "INACTIVE"}</span>
                          </button>
                        </td>

                        {/* Action Buttons */}
                        <td className="px-6 py-4.5 text-right align-middle">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => openEditForm(item)}
                              title="Edit Subcategory"
                              aria-label={`Edit ${item.name}`}
                              className="border border-neutral-200 bg-white p-2.5 text-neutral-700 transition hover:border-[#d4af37] hover:bg-[#d4af37] hover:text-black active:scale-95"
                            >
                              <Pencil size={15} />
                            </button>

                            <button
                              onClick={() => setDeleteId(item.id)}
                              title="Delete Subcategory"
                              aria-label={`Delete ${item.name}`}
                              className="border border-neutral-200 bg-white p-2.5 text-neutral-700 transition hover:border-black hover:bg-black hover:text-[#d4af37] active:scale-95"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* MOBILE RESPONSIVE CARDS */}
              <div className="divide-y divide-neutral-200 md:hidden">
                {filteredSubcategories.map((item) => (
                  <div key={item.id} className="p-4 transition hover:bg-[#faf9f4]">
                    <div className="flex gap-4">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name}
                          className="h-20 w-20 shrink-0 border border-neutral-200 bg-neutral-100 object-cover"
                        />
                      ) : (
                        <div className="flex h-20 w-20 shrink-0 items-center justify-center border border-dashed border-[#d4af37]/60 bg-[#fdfbf7] text-[#d4af37]">
                          <ImagePlus size={22} />
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <span className="inline-block border border-neutral-200 bg-neutral-100 px-2 py-0.5 text-[10px] font-semibold text-neutral-600">
                          {parentName(item)}
                        </span>

                        <h3 className="elan-display mt-1 text-xl font-semibold leading-tight text-black">
                          {item.name}
                        </h3>

                        <p className="mt-1 line-clamp-2 text-xs text-neutral-500">
                          {item.description || "No description"}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-neutral-100 pt-3">
                      <button
                        type="button"
                        onClick={() => toggleStatus(item)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold ${
                          item.is_active
                            ? "bg-black text-[#d4af37]"
                            : "border border-neutral-300 bg-white text-neutral-600"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            item.is_active ? "bg-[#d4af37]" : "bg-neutral-400"
                          }`}
                        />
                        {item.is_active ? "Active" : "Inactive"}
                      </button>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => openEditForm(item)}
                          aria-label={`Edit ${item.name}`}
                          className="border border-neutral-200 bg-white p-2.5 text-neutral-700 active:bg-[#d4af37]"
                        >
                          <Pencil size={15} />
                        </button>

                        <button
                          onClick={() => setDeleteId(item.id)}
                          aria-label={`Delete ${item.name}`}
                          className="border border-neutral-200 bg-white p-2.5 text-neutral-700 active:bg-black active:text-white"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>
      </main>

      {/* ======================================================== */}
      {/* PREMIUM DIALOG MESSAGE BOX 1: CREATE / EDIT SUBCATEGORY  */}
      {/* ======================================================== */}
      {showForm && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center overflow-y-auto bg-black/85 p-0 backdrop-blur-md sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={editingId ? "Edit Subcategory" : "Create Subcategory"}
        >
          <div className="elan-pop elan-dialog-shadow relative my-auto w-full max-w-2xl border border-[#d4af37]/50 bg-white">
            {/* Modal Top Gold Accent Bar */}
            <div className="h-1.5 bg-gradient-to-r from-black via-[#d4af37] to-black" />

            {/* Modal Header */}
            <div className="flex items-start justify-between bg-[#080808] px-6 py-6 text-white sm:px-8">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.24em] text-[#d4af37]">
                  <Sparkles size={13} className="text-[#d4af37]" />
                  <span>ÉLAN ATELIER · CATALOG MANAGEMENT</span>
                </div>
                <h2 className="elan-display mt-1 text-2xl font-semibold sm:text-3xl">
                  {editingId ? "Edit Subcategory" : "Create New Subcategory"}
                </h2>
                <p className="mt-1 text-xs text-neutral-400">
                  {editingId
                    ? "Update collection title, parent relationship, and lookbook asset."
                    : "Establish a new boys' shirt style line in your storefront."}
                </p>
              </div>

              <button
                onClick={closeForm}
                aria-label="Close dialog"
                className="flex h-9 w-9 items-center justify-center border border-white/10 text-neutral-400 transition hover:border-[#d4af37] hover:text-[#d4af37] active:scale-95"
              >
                <X size={20} />
              </button>
            </div>

            <div className="elan-gold-rule" />

            {/* Modal Form */}
            <form onSubmit={handleSubmit} className="space-y-5 p-6 sm:p-8">
              {/* Form Validation Alert Box */}
              {error && (
                <div className="flex items-start gap-3 border-l-4 border-amber-600 bg-amber-50 p-4 text-sm text-neutral-900">
                  <AlertTriangle
                    size={18}
                    className="mt-0.5 shrink-0 text-amber-700"
                  />
                  <div className="flex-1">
                    <p className="font-semibold text-amber-900">Attention Required</p>
                    <p className="mt-0.5 text-xs text-amber-800">{error}</p>
                  </div>
                </div>
              )}

              {/* PARENT CATEGORY SELECT */}
              <div>
                <label className="mb-2 block text-xs font-bold tracking-wider text-black uppercase">
                  Parent Category <span className="text-[#b8922a]">*</span>
                </label>
                <select
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                  required
                  className={fieldClass}
                >
                  <option value="">Select a parent category</option>
                  {categories.map((category) => (
                    <option key={category.id} value={String(category.id)}>
                      {category.name}
                    </option>
                  ))}
                </select>
                <p className="mt-1.5 text-[11px] text-neutral-400">
                  Defines the master category where this subcategory appears.
                </p>
              </div>

              {/* SUBCATEGORY NAME */}
              <div>
                <label className="mb-2 block text-xs font-bold tracking-wider text-black uppercase">
                  Subcategory Title <span className="text-[#b8922a]">*</span>
                </label>
                <input
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  required
                  maxLength={150}
                  placeholder="e.g., Casual Linen Shirts, Oxford Formals, Polo Tees"
                  className={fieldClass}
                />
              </div>

              {/* DESCRIPTION */}
              <div>
                <label className="mb-2 block text-xs font-bold tracking-wider text-black uppercase">
                  Editorial Description
                </label>
                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  rows={3}
                  placeholder="Describe the fabric, silhouette, or occasion suitable for this shirt subcategory..."
                  className={`${fieldClass} resize-none`}
                />
              </div>

              {/* IMAGE UPLOAD WITH PREVIEW */}
              <div>
                <label className="mb-2 block text-xs font-bold tracking-wider text-black uppercase">
                  Lookbook Visual / Banner
                </label>

                <div className="relative">
                  <label className="group flex cursor-pointer flex-col items-center justify-center border-2 border-dashed border-[#d4af37]/60 bg-[#faf8f2] p-6 text-center transition hover:border-[#d4af37] hover:bg-[#f6f2e8]">
                    {imagePreview ? (
                      <div className="relative mb-3">
                        <img
                          src={imagePreview}
                          alt="Selected Lookbook"
                          className="h-32 w-32 border-2 border-white object-cover shadow-md"
                        />
                        <button
                          type="button"
                          onClick={removeSelectedImage}
                          title="Remove image"
                          className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-black text-[#d4af37] shadow-lg hover:bg-neutral-800"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ) : (
                      <div className="mb-3 flex h-14 w-14 items-center justify-center border border-[#d4af37]/40 bg-white text-[#b8922a] transition-transform group-hover:scale-110">
                        <ImagePlus size={26} />
                      </div>
                    )}

                    <span className="text-sm font-semibold text-black">
                      {imagePreview ? "Replace Selected Asset" : "Select Lookbook Photograph"}
                    </span>
                    <span className="mt-1 text-xs text-neutral-500">
                      JPG, PNG or WEBP formats · High resolution · Up to 5 MB
                    </span>

                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleImageChange}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              {/* ACTIVE STOREFRONT STATUS */}
              <div className="border border-neutral-200 bg-[#fbf9f4] p-4">
                <label className="flex cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    name="is_active"
                    checked={form.is_active}
                    onChange={handleChange}
                    className="mt-0.5 h-4 w-4 accent-black"
                  />
                  <div>
                    <span className="block text-sm font-semibold text-black">
                      Publish to Active Boutique
                    </span>
                    <span className="block text-xs text-neutral-500">
                      When enabled, this subcategory and its associated shirts will be visible in store navigation and filter menus.
                    </span>
                  </div>
                </label>
              </div>

              {/* MODAL ACTION BUTTONS */}
              <div className="flex flex-col-reverse gap-3 border-t border-neutral-200 pt-6 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeForm}
                  className="border border-neutral-300 px-6 py-3.5 text-xs font-bold tracking-wider text-neutral-700 transition hover:border-black hover:text-black"
                >
                  DISCARD
                </button>

                {/* MODAL SUBMIT BUTTON (GOLD BG, BLACK TEXT) */}
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 bg-[#d4af37] px-8 py-3.5 text-xs font-bold tracking-[0.16em] text-black transition hover:bg-[#e6c35a] hover:shadow-[0_4px_22px_rgba(212,175,55,0.4)] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving && <LoaderCircle size={16} className="animate-spin text-black" />}
                  <span className="font-bold text-black">
                    {saving
                      ? "RECORDING..."
                      : editingId
                      ? "SAVE CHANGES"
                      : "ADD SUBCATEGORY"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* PREMIUM DIALOG MESSAGE BOX 2: DELETE CONFIRMATION        */}
      {/* ======================================================== */}
      {deleteId && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
          role="alertdialog"
          aria-modal="true"
          aria-label="Confirm Subcategory Removal"
        >
          <div className="elan-pop elan-dialog-shadow w-full max-w-md border border-[#d4af37]/60 bg-white">
            <div className="h-1.5 bg-gradient-to-r from-black via-[#d4af37] to-black" />

            <div className="p-7 text-center sm:p-9">
              {/* Luxury Crest Emblem */}
              <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center border border-[#d4af37] bg-black text-[#d4af37] shadow-[0_0_24px_rgba(212,175,55,0.25)]">
                <Trash2 size={24} />
              </div>

              <div className="inline-flex items-center gap-2 border border-[#b8922a]/30 bg-[#faf7f0] px-3 py-1 text-[10px] font-bold tracking-[0.24em] text-[#b8922a] uppercase">
                <span>✦ CATALOG REMOVAL ✦</span>
              </div>

              <h2 className="elan-display mt-3 text-3xl font-semibold text-black">
                Delete Subcategory?
              </h2>

              <p className="mt-3 text-sm leading-relaxed text-neutral-600">
                Are you sure you wish to permanently remove{" "}
                <strong className="text-black">
                  "{deletingItem?.name || "this item"}"
                </strong>{" "}
                from ÉLAN? This action cannot be reversed.
              </p>

              <div className="elan-gold-rule my-6" />

              <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-center">
                <button
                  type="button"
                  onClick={() => setDeleteId(null)}
                  className="border border-neutral-300 px-6 py-3.5 text-xs font-bold tracking-wider text-neutral-700 transition hover:border-black hover:text-black"
                >
                  KEEP IN BOUTIQUE
                </button>

                {/* CONFIRM DELETE BUTTON (BLACK & GOLD EMBLEM) */}
                <button
                  type="button"
                  onClick={handleDelete}
                  className="bg-black px-7 py-3.5 text-xs font-bold tracking-[0.14em] text-[#d4af37] transition hover:bg-neutral-800 hover:shadow-lg active:scale-95"
                >
                  CONFIRM REMOVAL
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* PREMIUM DIALOG MESSAGE BOX 3: SUCCESS / ERROR DIALOG     */}
      {/* ======================================================== */}
      {showNotice && !deleteId && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
          role="alertdialog"
          aria-modal="true"
          aria-label={success ? "Success Notification" : "Error Notification"}
          onClick={() => {
            setSuccess("");
            setError("");
          }}
        >
          <div
            className="elan-pop elan-dialog-shadow w-full max-w-sm border border-[#d4af37]/60 bg-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-1.5 bg-gradient-to-r from-black via-[#d4af37] to-black" />

            <div className="p-7 text-center sm:p-8">
              {/* Luxury Crest Badge */}
              <div
                className={`mx-auto mb-5 flex h-16 w-16 items-center justify-center border shadow-lg ${
                  success
                    ? "border-[#d4af37] bg-black text-[#d4af37] shadow-[0_0_24px_rgba(212,175,55,0.25)]"
                    : "border-black bg-neutral-900 text-amber-400 shadow-[0_0_24px_rgba(0,0,0,0.3)]"
                }`}
              >
                {success ? <Check size={28} /> : <AlertTriangle size={26} />}
              </div>

              <p className="text-[10px] font-bold tracking-[0.24em] text-[#b8922a] uppercase">
                {success ? "✦ CONFIRMATION ✦" : "✦ SYSTEM NOTICE ✦"}
              </p>

              <h2 className="elan-display mt-1 text-3xl font-semibold text-black">
                {success ? "Action Completed" : "Action Unsuccessful"}
              </h2>

              <p className="mt-3 text-sm leading-relaxed text-neutral-600">
                {success || error}
              </p>

              {/* DISMISS / CONTINUE BUTTON (GOLD BG, BLACK TEXT) */}
              <button
                type="button"
                onClick={() => {
                  setSuccess("");
                  setError("");
                }}
                className="mt-6 w-full bg-[#d4af37] py-3.5 text-xs font-bold tracking-[0.16em] text-black transition hover:bg-[#e6c35a] hover:shadow-[0_4px_16px_rgba(212,175,55,0.35)] active:scale-[0.98]"
              >
                {success ? "CONTINUE" : "DISMISS"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}