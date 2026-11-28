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
  CheckCircle,
  XCircle,
  LoaderCircle,
  AlertTriangle,
  Check,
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

// Theme-only styles (no logic). Fonts + the .ar-back link.
const themeCss = `
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&family=Jost:wght@400;500;600&display=swap');

.elan-page { font-family: 'Jost', system-ui, sans-serif; }
.elan-display { font-family: 'Cormorant Garamond', Georgia, serif; }

.ar-back {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 9px 16px 9px 12px;
  font-size: 13px;
  font-weight: 500;
  letter-spacing: 0.04em;
  color: #d4af37;
  border: 1px solid rgba(212, 175, 55, 0.45);
  background: rgba(212, 175, 55, 0.06);
  text-decoration: none;
  transition: background .2s ease, color .2s ease, border-color .2s ease;
}
.ar-back:hover {
  background: #d4af37;
  color: #0a0a0a;
  border-color: #d4af37;
}
.ar-back:focus-visible,
.elan-page button:focus-visible,
.elan-page select:focus-visible,
.elan-page input:focus-visible,
.elan-page textarea:focus-visible {
  outline: 2px solid #d4af37;
  outline-offset: 2px;
}

.elan-gold-rule {
  height: 1px;
  background: linear-gradient(90deg, transparent, #d4af37 20%, #d4af37 80%, transparent);
}

@keyframes elan-pop {
  from { opacity: 0; transform: translateY(10px) scale(.98); }
  to   { opacity: 1; transform: none; }
}
.elan-pop { animation: elan-pop .22s ease-out both; }

@media (prefers-reduced-motion: reduce) {
  .elan-pop { animation: none; }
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
      const [categoryResponse, subcategoryResponse] =
        await Promise.all([
          api.get("categories/"),
          api.get("subcategories/"),
        ]);

      const categoryData =
        categoryResponse.data.results || categoryResponse.data;

      const subcategoryData =
        subcategoryResponse.data.results ||
        subcategoryResponse.data;

      setCategories(categoryData);
      setSubcategories(subcategoryData);
    } catch (err) {
      console.error("Subcategory fetch error:", err);

      setError(
        err.response?.data?.detail ||
        "Unable to load categories and subcategories."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Close dialogs with Escape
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
      const matchesSearch =
        item.name.toLowerCase().includes(search.toLowerCase()) ||
        item.category_name?.toLowerCase().includes(search.toLowerCase());

      const matchesCategory =
        categoryFilter === "all" ||
        String(item.category) === categoryFilter;

      return matchesSearch && matchesCategory;
    });
  }, [subcategories, search, categoryFilter]);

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
      setError("Only JPG, PNG and WEBP images are allowed.");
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
            : "Unable to save subcategory."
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
      setSuccess("Subcategory deleted successfully.");

      await fetchData();
    } catch (err) {
      console.error("Delete error:", err);

      setDeleteId(null);
      setError(
        err.response?.data?.detail ||
        "Unable to delete subcategory."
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
          ? "Subcategory deactivated."
          : "Subcategory activated."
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
  // STATISTICS
  // ==================================

  const activeCount = subcategories.filter(
    (item) => item.is_active
  ).length;

  const inactiveCount = subcategories.filter(
    (item) => !item.is_active
  ).length;

  const parentName = (item) =>
    item.category_name ||
    categories.find((cat) => cat.id === item.category)?.name ||
    "—";

  const showNotice = Boolean(success) || (Boolean(error) && !showForm);

  const fieldClass =
    "w-full border border-neutral-300 bg-white px-4 py-3 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-[#d4af37]";

  // ==================================
  // UI
  // ==================================

  return (
    <div className="elan-page min-h-screen bg-[#f6f5f2] text-neutral-900">
      <style>{themeCss}</style>

      {/* HERO HEADER */}

      <header className="bg-black">
        <div className="mx-auto max-w-7xl px-4 pb-10 pt-6 md:px-8 md:pb-14">

          <Link to="/admin/dashboard" className="ar-back">
            <ArrowLeft size={17} />
            <span>Dashboard</span>
          </Link>

          <div className="mt-8 flex flex-wrap items-end justify-between gap-6">

            <div>
              <p className="text-xs font-medium tracking-[0.28em] text-[#d4af37]">
                ÉLAN · CATALOG
              </p>

              <h1 className="elan-display mt-3 text-4xl font-semibold leading-tight text-white md:text-6xl">
                Subcategories
              </h1>

              <p className="mt-3 max-w-md text-sm leading-6 text-neutral-400">
                Group your boys' shirts into clear collections so customers find the right fit faster.
              </p>
            </div>

            <button
              onClick={openCreateForm}
              className="inline-flex items-center gap-2 bg-[#d4af37] px-6 py-3.5 text-sm font-semibold text-black transition hover:bg-[#e6c35a]"
            >
              <Plus size={18} />
              Add subcategory
            </button>

          </div>
        </div>

        <div className="elan-gold-rule" />
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 md:px-8">

        {/* STATISTICS */}

        <div className="-mt-14 mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">

          <div className="border border-neutral-200 border-t-2 border-t-[#d4af37] bg-white p-6 shadow-lg shadow-black/5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-neutral-500">Total subcategories</p>
              <Layers className="text-[#d4af37]" size={21} />
            </div>
            <h2 className="elan-display mt-3 text-5xl font-semibold text-black">
              {subcategories.length}
            </h2>
          </div>

          <div className="border border-neutral-200 border-t-2 border-t-black bg-white p-6 shadow-lg shadow-black/5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-neutral-500">Active</p>
              <CheckCircle className="text-black" size={21} />
            </div>
            <h2 className="elan-display mt-3 text-5xl font-semibold text-black">
              {activeCount}
            </h2>
          </div>

          <div className="border border-neutral-200 border-t-2 border-t-neutral-300 bg-white p-6 shadow-lg shadow-black/5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-neutral-500">Inactive</p>
              <XCircle className="text-neutral-400" size={21} />
            </div>
            <h2 className="elan-display mt-3 text-5xl font-semibold text-neutral-500">
              {inactiveCount}
            </h2>
          </div>

        </div>

        {/* SEARCH AND FILTER */}

        <div className="mb-5 flex flex-col gap-3 border border-neutral-200 bg-white p-4 md:flex-row">

          <div className="relative flex-1">
            <Search
              className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400"
              size={18}
            />

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by subcategory or parent category"
              className={`${fieldClass} pl-11`}
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className={`${fieldClass} md:w-64`}
          >
            <option value="all">All categories</option>

            {categories.map((category) => (
              <option key={category.id} value={String(category.id)}>
                {category.name}
              </option>
            ))}
          </select>

        </div>

        {/* LIST */}

        <section className="overflow-hidden border border-neutral-200 bg-white">

          <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4 md:px-6">
            <h2 className="elan-display text-2xl font-semibold text-black">
              All subcategories
            </h2>

            <span className="text-xs text-neutral-500">
              {filteredSubcategories.length} shown
            </span>
          </div>

          {loading ? (

            <div className="flex items-center justify-center gap-3 py-24 text-neutral-500">
              <LoaderCircle className="animate-spin text-[#d4af37]" size={22} />
              Loading subcategories...
            </div>

          ) : filteredSubcategories.length === 0 ? (

            <div className="px-6 py-20 text-center">
              <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center border border-[#d4af37]/50 text-[#d4af37]">
                <Layers size={28} />
              </div>

              <h3 className="elan-display text-2xl font-semibold text-black">
                No subcategories found
              </h3>

              <p className="mx-auto mt-2 max-w-sm text-sm text-neutral-500">
                Try a different search, or add a subcategory to start organizing your store.
              </p>

              <button
                onClick={openCreateForm}
                className="mt-6 inline-flex items-center gap-2 bg-black px-5 py-3 text-sm font-semibold text-white transition hover:bg-neutral-800"
              >
                <Plus size={17} />
                Add subcategory
              </button>
            </div>

          ) : (

            <>
              {/* DESKTOP TABLE */}

              <div className="hidden overflow-x-auto md:block">

                <table className="w-full text-left">

                  <thead className="bg-black text-xs tracking-wider text-[#d4af37]">
                    <tr>
                      <th className="px-6 py-4 font-medium">Image</th>
                      <th className="px-6 py-4 font-medium">Subcategory</th>
                      <th className="px-6 py-4 font-medium">Parent category</th>
                      <th className="px-6 py-4 font-medium">Status</th>
                      <th className="px-6 py-4 text-right font-medium">Actions</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-neutral-200">

                    {filteredSubcategories.map((item) => (

                      <tr key={item.id} className="transition hover:bg-[#faf8f1]">

                        <td className="px-6 py-4">
                          {item.image ? (
                            <img
                              src={item.image}
                              alt={item.name}
                              className="h-14 w-14 border border-neutral-200 object-cover"
                            />
                          ) : (
                            <div className="flex h-14 w-14 items-center justify-center border border-dashed border-[#d4af37]/60 text-[#d4af37]">
                              <ImagePlus size={20} />
                            </div>
                          )}
                        </td>

                        <td className="px-6 py-4">
                          <p className="elan-display text-xl font-semibold text-black">
                            {item.name}
                          </p>

                          <p className="mt-0.5 max-w-xs truncate text-xs text-neutral-400">
                            {item.description || "No description"}
                          </p>
                        </td>

                        <td className="px-6 py-4 text-sm text-neutral-600">
                          {parentName(item)}
                        </td>

                        <td className="px-6 py-4">
                          <button
                            onClick={() => toggleStatus(item)}
                            title="Click to change status"
                            className={`px-3.5 py-1.5 text-xs font-semibold transition ${
                              item.is_active
                                ? "bg-black text-[#d4af37] hover:bg-neutral-800"
                                : "border border-neutral-300 text-neutral-500 hover:border-black hover:text-black"
                            }`}
                          >
                            {item.is_active ? "Active" : "Inactive"}
                          </button>
                        </td>

                        <td className="px-6 py-4">
                          <div className="flex items-center justify-end gap-2">

                            <button
                              onClick={() => openEditForm(item)}
                              title="Edit"
                              aria-label={`Edit ${item.name}`}
                              className="border border-neutral-200 p-2.5 text-neutral-700 transition hover:border-[#d4af37] hover:bg-[#d4af37] hover:text-black"
                            >
                              <Pencil size={16} />
                            </button>

                            <button
                              onClick={() => setDeleteId(item.id)}
                              title="Delete"
                              aria-label={`Delete ${item.name}`}
                              className="border border-neutral-200 p-2.5 text-neutral-700 transition hover:border-black hover:bg-black hover:text-white"
                            >
                              <Trash2 size={16} />
                            </button>

                          </div>
                        </td>

                      </tr>

                    ))}

                  </tbody>

                </table>

              </div>

              {/* MOBILE CARDS */}

              <div className="divide-y divide-neutral-200 md:hidden">

                {filteredSubcategories.map((item) => (

                  <div key={item.id} className="p-4">

                    <div className="flex gap-4">

                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name}
                          className="h-20 w-20 shrink-0 border border-neutral-200 object-cover"
                        />
                      ) : (
                        <div className="flex h-20 w-20 shrink-0 items-center justify-center border border-dashed border-[#d4af37]/60 text-[#d4af37]">
                          <ImagePlus size={22} />
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <p className="elan-display text-xl font-semibold leading-tight text-black">
                          {item.name}
                        </p>

                        <p className="mt-1 text-xs text-neutral-500">
                          {parentName(item)}
                        </p>

                        <p className="mt-1 truncate text-xs text-neutral-400">
                          {item.description || "No description"}
                        </p>
                      </div>

                    </div>

                    <div className="mt-4 flex items-center justify-between">

                      <button
                        onClick={() => toggleStatus(item)}
                        className={`px-3.5 py-1.5 text-xs font-semibold ${
                          item.is_active
                            ? "bg-black text-[#d4af37]"
                            : "border border-neutral-300 text-neutral-500"
                        }`}
                      >
                        {item.is_active ? "Active" : "Inactive"}
                      </button>

                      <div className="flex gap-2">

                        <button
                          onClick={() => openEditForm(item)}
                          aria-label={`Edit ${item.name}`}
                          className="border border-neutral-200 p-2.5 text-neutral-700 active:bg-[#d4af37]"
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          onClick={() => setDeleteId(item.id)}
                          aria-label={`Delete ${item.name}`}
                          className="border border-neutral-200 p-2.5 text-neutral-700 active:bg-black active:text-white"
                        >
                          <Trash2 size={16} />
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

      {/* CREATE / EDIT MODAL */}

      {showForm && (

        <div
          className="fixed inset-0 z-50 flex items-end justify-center overflow-y-auto bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={editingId ? "Edit subcategory" : "Add subcategory"}
        >

          <div className="elan-pop my-auto w-full max-w-2xl bg-white shadow-2xl">

            <div className="flex items-start justify-between bg-black px-6 py-5">

              <div>
                <p className="text-xs font-medium tracking-[0.24em] text-[#d4af37]">
                  ÉLAN · CATALOG
                </p>

                <h2 className="elan-display mt-1 text-3xl font-semibold text-white">
                  {editingId ? "Edit subcategory" : "Add subcategory"}
                </h2>
              </div>

              <button
                onClick={closeForm}
                aria-label="Close"
                className="p-2 text-neutral-400 transition hover:text-[#d4af37]"
              >
                <X size={22} />
              </button>

            </div>

            <div className="elan-gold-rule" />

            <form onSubmit={handleSubmit} className="space-y-5 p-6">

              {error && (
                <div className="flex items-start gap-3 border-l-2 border-black bg-neutral-100 p-3.5 text-sm text-neutral-800">
                  <AlertTriangle size={17} className="mt-0.5 shrink-0 text-[#b8922a]" />
                  {error}
                </div>
              )}

              {/* PARENT CATEGORY */}

              <div>
                <label className="mb-2 block text-sm font-semibold text-black">
                  Parent category *
                </label>

                <select
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                  required
                  className={fieldClass}
                >
                  <option value="">Choose a category</option>

                  {categories.map((category) => (
                    <option
                      key={category.id}
                      value={String(category.id)}
                    >
                      {category.name}
                    </option>
                  ))}

                </select>
              </div>

              {/* NAME */}

              <div>
                <label className="mb-2 block text-sm font-semibold text-black">
                  Subcategory name *
                </label>

                <input
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  required
                  maxLength={150}
                  placeholder="Example: Casual Shirts"
                  className={fieldClass}
                />
              </div>

              {/* DESCRIPTION */}

              <div>
                <label className="mb-2 block text-sm font-semibold text-black">
                  Description
                </label>

                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  rows={4}
                  placeholder="Write a short description..."
                  className={`${fieldClass} resize-none`}
                />
              </div>

              {/* IMAGE */}

              <div>
                <label className="mb-2 block text-sm font-semibold text-black">
                  Image
                </label>

                <label className="flex cursor-pointer flex-col items-center justify-center border border-dashed border-[#d4af37]/70 bg-[#faf8f1] p-6 transition hover:bg-[#f5efdc]">

                  {imagePreview ? (

                    <img
                      src={imagePreview}
                      alt="Preview"
                      className="mb-3 h-32 w-32 border border-neutral-200 object-cover"
                    />

                  ) : (

                    <ImagePlus
                      size={34}
                      className="mb-3 text-[#b8922a]"
                    />

                  )}

                  <span className="text-sm font-semibold text-black">
                    {imagePreview ? "Change image" : "Choose an image"}
                  </span>

                  <span className="mt-1 text-xs text-neutral-500">
                    JPG, PNG or WEBP, up to 5 MB
                  </span>

                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleImageChange}
                    className="hidden"
                  />

                </label>
              </div>

              {/* ACTIVE STATUS */}

              <label className="flex cursor-pointer items-center gap-3 text-sm text-neutral-800">

                <input
                  type="checkbox"
                  name="is_active"
                  checked={form.is_active}
                  onChange={handleChange}
                  className="h-4 w-4 accent-black"
                />

                Show this subcategory in the store

              </label>

              {/* BUTTONS */}

              <div className="flex flex-col-reverse gap-3 border-t border-neutral-200 pt-5 sm:flex-row sm:justify-end">

                <button
                  type="button"
                  onClick={closeForm}
                  className="border border-neutral-300 px-6 py-3 text-sm font-medium text-neutral-700 transition hover:border-black hover:text-black"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 bg-black px-7 py-3 text-sm font-semibold text-[#d4af37] transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving && (
                    <LoaderCircle size={17} className="animate-spin" />
                  )}

                  {saving
                    ? "Saving..."
                    : editingId
                    ? "Save changes"
                    : "Create subcategory"}
                </button>

              </div>

            </form>

          </div>

        </div>

      )}

      {/* DELETE CONFIRMATION */}

      {deleteId && (

        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          role="alertdialog"
          aria-modal="true"
          aria-label="Delete subcategory"
        >

          <div className="elan-pop w-full max-w-md bg-white shadow-2xl">

            <div className="h-1 bg-gradient-to-r from-black via-[#d4af37] to-black" />

            <div className="p-7 text-center sm:p-8">

              <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center border border-[#d4af37] bg-black text-[#d4af37]">
                <Trash2 size={26} />
              </div>

              <h2 className="elan-display text-3xl font-semibold text-black">
                Delete this subcategory?
              </h2>

              <p className="mx-auto mt-3 max-w-xs text-sm leading-6 text-neutral-500">
                It will be removed from your catalog permanently. This can't be undone.
              </p>

              <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-center">

                <button
                  onClick={() => setDeleteId(null)}
                  className="border border-neutral-300 px-7 py-3 text-sm font-medium text-neutral-700 transition hover:border-black hover:text-black"
                >
                  Keep it
                </button>

                <button
                  onClick={handleDelete}
                  className="bg-black px-7 py-3 text-sm font-semibold text-[#d4af37] transition hover:bg-neutral-800"
                >
                  Delete
                </button>

              </div>

            </div>

          </div>

        </div>

      )}

      {/* SUCCESS / ERROR MESSAGE DIALOG */}

      {showNotice && !deleteId && (

        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          role="alertdialog"
          aria-modal="true"
          aria-label={success ? "Success" : "Error"}
          onClick={() => {
            setSuccess("");
            setError("");
          }}
        >

          <div
            className="elan-pop w-full max-w-sm bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >

            <div className="h-1 bg-gradient-to-r from-black via-[#d4af37] to-black" />

            <div className="p-7 text-center sm:p-8">

              <div
                className={`mx-auto mb-5 flex h-16 w-16 items-center justify-center border ${
                  success
                    ? "border-[#d4af37] bg-black text-[#d4af37]"
                    : "border-black bg-white text-black"
                }`}
              >
                {success ? <Check size={28} /> : <AlertTriangle size={26} />}
              </div>

              <h2 className="elan-display text-3xl font-semibold text-black">
                {success ? "Done" : "Something went wrong"}
              </h2>

              <p className="mt-3 text-sm leading-6 text-neutral-500">
                {success || error}
              </p>

              <button
                onClick={() => {
                  setSuccess("");
                  setError("");
                }}
                className="mt-7 w-full bg-black px-6 py-3 text-sm font-semibold text-[#d4af37] transition hover:bg-neutral-800"
              >
                {success ? "Continue" : "Close"}
              </button>

            </div>

          </div>

        </div>

      )}

    </div>
  );
}
