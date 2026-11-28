import { useEffect, useState } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  ImagePlus,
  Layers,
  Tags,
  RefreshCw,
  X,
  Check,
  ArrowLeft,
  Search,
  AlertTriangle,
} from "lucide-react";
import { Link } from "react-router-dom";

import api from "../../services/api";
import "./AdminCategories.css";

const emptyForm = {
  name: "",
  description: "",
  category: "",
  is_active: true,
};

function getErrorMessage(error) {
  const data = error.response?.data;

  if (!data) {
    return "Something went wrong. Please check your connection.";
  }

  if (typeof data === "string") return data;
  if (data.detail) return data.detail;

  return Object.entries(data)
    .map(([field, messages]) => {
      const message = Array.isArray(messages)
        ? messages.join(", ")
        : String(messages);

      return `${field}: ${message}`;
    })
    .join(" | ");
}

/* ---------- small presentational pieces (no logic changes) ---------- */

function NameCell({ item }) {
  return (
    <div className="ac-name">
      {item.image ? (
        <img src={item.image} alt={item.name} loading="lazy" />
      ) : (
        <div className="ac-thumb-empty"><ImagePlus size={18} /></div>
      )}
      <div>
        <strong>{item.name}</strong>
        <small>{item.slug}</small>
      </div>
    </div>
  );
}

function StatusPill({ item, onClick }) {
  return (
    <button
      type="button"
      className={`ac-status ${item.is_active ? "is-on" : "is-off"}`}
      onClick={onClick}
      title={item.is_active ? "Click to deactivate" : "Click to activate"}
    >
      <i /> {item.is_active ? "Active" : "Inactive"}
    </button>
  );
}

function RowActions({ type, item, onEdit, onDelete }) {
  return (
    <div className="ac-actions">
      <button type="button" onClick={onEdit} title={`Edit ${type}`} aria-label={`Edit ${item.name}`}>
        <Pencil size={16} />
      </button>
      <button type="button" className="is-danger" onClick={onDelete} title={`Delete ${type}`} aria-label={`Delete ${item.name}`}>
        <Trash2 size={16} />
      </button>
    </div>
  );
}

export default function AdminCategories() {
  const [activeTab, setActiveTab] = useState("categories");

  const [categories, setCategories] = useState([]);
  const [subcategories, setSubcategories] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [formType, setFormType] = useState("category");
  const [editingId, setEditingId] = useState(null);

  const [form, setForm] = useState(emptyForm);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [query, setQuery] = useState("");

  const loadData = async () => {
    setLoading(true);
    setError("");

    try {
      const [categoryResponse, subcategoryResponse] =
        await Promise.all([
          api.get("categories/"),
          api.get("subcategories/"),
        ]);

      const categoryData = categoryResponse.data;
      const subcategoryData = subcategoryResponse.data;

      setCategories(
        Array.isArray(categoryData)
          ? categoryData
          : categoryData.results || []
      );

      setSubcategories(
        Array.isArray(subcategoryData)
          ? subcategoryData
          : subcategoryData.results || []
      );
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const resetForm = () => {
    setForm(emptyForm);
    setImageFile(null);
    setImagePreview("");
    setEditingId(null);
    setError("");
    setModalOpen(false);
  };

  /* UI-only: toast auto-dismiss, Escape to close dialogs, lock page scroll */
  useEffect(() => {
    if (!success) return;
    const t = setTimeout(() => setSuccess(""), 4500);
    return () => clearTimeout(t);
  }, [success]);

  useEffect(() => {
    if (!error || modalOpen) return;
    const t = setTimeout(() => setError(""), 7000);
    return () => clearTimeout(t);
  }, [error, modalOpen]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      if (deleteTarget) setDeleteTarget(null);
      else if (modalOpen && !saving) resetForm();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  useEffect(() => {
    document.body.style.overflow = modalOpen || deleteTarget ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [modalOpen, deleteTarget]);

  const openCreateModal = (type) => {
    setFormType(type);
    setForm({
      ...emptyForm,
      category:
        type === "subcategory" && categories.length
          ? String(categories[0].id)
          : "",
    });
    setEditingId(null);
    setImageFile(null);
    setImagePreview("");
    setError("");
    setModalOpen(true);
  };

  const openEditModal = (type, item) => {
    setFormType(type);
    setEditingId(item.id);

    setForm({
      name: item.name || "",
      description: item.description || "",
      category:
        type === "subcategory"
          ? String(item.category)
          : "",
      is_active: item.is_active ?? true,
    });

    setImageFile(null);
    setImagePreview(item.image || "");
    setError("");
    setModalOpen(true);
  };

  const handleImageChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image size must be 5 MB or less.");
      return;
    }

    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
    setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const wasEditing = Boolean(editingId);

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const payload = new FormData();

      payload.append("name", form.name.trim());
      payload.append("description", form.description.trim());
      payload.append("is_active", String(form.is_active));

      if (formType === "subcategory") {
        payload.append("category", form.category);
      }

      if (imageFile) {
        payload.append("image", imageFile);
      }

      const endpoint =
        formType === "category"
          ? "categories/"
          : "subcategories/";

      if (editingId) {
        await api.patch(`${endpoint}${editingId}/`, payload);
      } else {
        await api.post(endpoint, payload);
      }

      resetForm();
      setSuccess(
        `${formType === "category" ? "Category" : "Subcategory"} ${
          wasEditing ? "updated" : "created"
        } successfully.`
      );

      await loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (type, item) => {
    setError("");
    setSuccess("");

    try {
      const endpoint =
        type === "category"
          ? "categories/"
          : "subcategories/";

      await api.patch(`${endpoint}${item.id}/`, {
        is_active: !item.is_active,
      });

      setSuccess(
        `${item.name} ${
          item.is_active ? "deactivated" : "activated"
        } successfully.`
      );

      await loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;

    setDeleting(true);
    setError("");
    setSuccess("");

    try {
      const endpoint =
        deleteTarget.type === "category"
          ? "categories/"
          : "subcategories/";

      await api.delete(
        `${endpoint}${deleteTarget.item.id}/`
      );

      setSuccess(
        `${deleteTarget.item.name} deleted successfully.`
      );

      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const getCategoryName = (categoryValue) => {
    const category = categories.find(
      (item) => String(item.id) === String(categoryValue)
    );

    return category?.name || "Unknown category";
  };

  const activeCategories = categories.filter(
    (item) => item.is_active
  ).length;

  const activeSubcategories = subcategories.filter(
    (item) => item.is_active
  ).length;

  /* UI-only search filter */
  const q = query.trim().toLowerCase();
  const matches = (item) =>
    !q ||
    [item.name, item.slug, item.description]
      .filter(Boolean)
      .some((v) => String(v).toLowerCase().includes(q));

  const shownCategories = categories.filter(matches);
  const shownSubcategories = subcategories.filter(matches);

  const isCategoryTab = activeTab === "categories";
  const singular = isCategoryTab ? "Category" : "Subcategory";
  const toastError = error && !modalOpen;

  return (
    <div className="ac-page">
      {/* TOASTS */}
      <div className="ac-toasts" aria-live="polite">
        {success && (
          <div className="ac-toast is-success" role="status">
            <span className="ac-toast__icon"><Check size={16} /></span>
            <div>
              <strong>Done</strong>
              <p>{success}</p>
            </div>
            <button type="button" onClick={() => setSuccess("")} aria-label="Dismiss">
              <X size={15} />
            </button>
          </div>
        )}
        {toastError && (
          <div className="ac-toast is-error" role="alert">
            <span className="ac-toast__icon"><AlertTriangle size={16} /></span>
            <div>
              <strong>Something needs attention</strong>
              <p>{error}</p>
            </div>
            <button type="button" onClick={() => setError("")} aria-label="Dismiss">
              <X size={15} />
            </button>
          </div>
        )}
      </div>

      {/* TOP BAR */}
      <header className="ac-topbar">
        <Link to="/admin/dashboard" className="ac-back">
          <ArrowLeft size={17} />
          <span>Dashboard</span>
        </Link>

        <div className="ac-brand">
          ÉLAN<em>.</em>
          <small>Administration</small>
        </div>
      </header>

      <main className="ac-content">
        {/* HEADING */}
        <section className="ac-heading">
          <div>
            <span className="ac-label">Store organization</span>
            <h1>Categories &amp; Collections</h1>
            <p>Organize your menswear collections and product categories.</p>
          </div>

          <button
            type="button"
            className="ac-btn ac-btn--gold"
            onClick={() => openCreateModal(isCategoryTab ? "category" : "subcategory")}
          >
            <Plus size={18} />
            Add {singular}
          </button>
        </section>

        {/* STATS */}
        <section className="ac-stats">
          <article className="ac-stat">
            <span className="ac-stat__icon"><Tags size={20} /></span>
            <div>
              <span>Total categories</span>
              <strong>{categories.length}</strong>
              <small>{activeCategories} active</small>
            </div>
          </article>

          <article className="ac-stat">
            <span className="ac-stat__icon"><Layers size={20} /></span>
            <div>
              <span>Total subcategories</span>
              <strong>{subcategories.length}</strong>
              <small>{activeSubcategories} active</small>
            </div>
          </article>

          <article className="ac-stat ac-stat--dark">
            <span className="ac-stat__icon"><Check size={20} /></span>
            <div>
              <span>Active collections</span>
              <strong>{activeCategories + activeSubcategories}</strong>
              <small>Visible to customers</small>
            </div>
          </article>
        </section>

        {/* PANEL */}
        <section className="ac-panel">
          <div className="ac-toolbar">
            <div className="ac-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={isCategoryTab}
                className={isCategoryTab ? "is-active" : ""}
                onClick={() => {
                  setActiveTab("categories");
                  setDeleteTarget(null);
                }}
              >
                Categories <span>{categories.length}</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={!isCategoryTab}
                className={!isCategoryTab ? "is-active" : ""}
                onClick={() => {
                  setActiveTab("subcategories");
                  setDeleteTarget(null);
                }}
              >
                Subcategories <span>{subcategories.length}</span>
              </button>
            </div>

            <div className="ac-tools">
              <label className="ac-search">
                <Search size={16} />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={`Search ${isCategoryTab ? "categories" : "subcategories"}`}
                  aria-label="Search"
                />
              </label>

              <button
                type="button"
                className="ac-icon-btn"
                onClick={loadData}
                disabled={loading}
                title="Refresh"
                aria-label="Refresh"
              >
                <RefreshCw size={17} className={loading ? "ac-spin" : ""} />
              </button>
            </div>
          </div>

          {loading ? (
            <div className="ac-state">
              <RefreshCw size={26} className="ac-spin" />
              <p>Loading store collections...</p>
            </div>
          ) : isCategoryTab ? (
            <div className="ac-table-wrap">
              <table className="ac-table">
                <thead>
                  <tr>
                    <th>Collection</th>
                    <th>Description</th>
                    <th>Subcategories</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {shownCategories.length === 0 ? (
                    <tr className="ac-empty-row">
                      <td colSpan="5">
                        {categories.length === 0
                          ? "No categories created yet. Add your first category."
                          : "No categories match your search."}
                      </td>
                    </tr>
                  ) : (
                    shownCategories.map((item) => (
                      <tr key={item.id}>
                        <td data-label="Collection"><NameCell item={item} /></td>
                        <td data-label="Description" className="ac-desc">
                          {item.description || "—"}
                        </td>
                        <td data-label="Subcategories">
                          <span className="ac-count">
                            {item.subcategories?.length ??
                              subcategories.filter(
                                (sub) => String(sub.category) === String(item.id)
                              ).length}
                          </span>
                        </td>
                        <td data-label="Status">
                          <StatusPill item={item} onClick={() => toggleStatus("category", item)} />
                        </td>
                        <td data-label="Actions">
                          <RowActions
                            type="category"
                            item={item}
                            onEdit={() => openEditModal("category", item)}
                            onDelete={() => setDeleteTarget({ type: "category", item })}
                          />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="ac-table-wrap">
              <table className="ac-table">
                <thead>
                  <tr>
                    <th>Subcategory</th>
                    <th>Parent category</th>
                    <th>Description</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {shownSubcategories.length === 0 ? (
                    <tr className="ac-empty-row">
                      <td colSpan="5">
                        {subcategories.length === 0
                          ? "No subcategories created yet. Add your first subcategory."
                          : "No subcategories match your search."}
                      </td>
                    </tr>
                  ) : (
                    shownSubcategories.map((item) => (
                      <tr key={item.id}>
                        <td data-label="Subcategory"><NameCell item={item} /></td>
                        <td data-label="Parent category">
                          <span className="ac-parent">
                            {item.category_name || getCategoryName(item.category)}
                          </span>
                        </td>
                        <td data-label="Description" className="ac-desc">
                          {item.description || "—"}
                        </td>
                        <td data-label="Status">
                          <StatusPill item={item} onClick={() => toggleStatus("subcategory", item)} />
                        </td>
                        <td data-label="Actions">
                          <RowActions
                            type="subcategory"
                            item={item}
                            onEdit={() => openEditModal("subcategory", item)}
                            onDelete={() => setDeleteTarget({ type: "subcategory", item })}
                          />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>

      {/* CREATE / EDIT DIALOG */}
      {modalOpen && (
        <div
          className="ac-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !saving) resetForm();
          }}
        >
          <div className="ac-dialog" role="dialog" aria-modal="true" aria-labelledby="ac-form-title">
            <div className="ac-dialog__head">
              <div>
                <span className="ac-label">ÉLAN Menswear</span>
                <h2 id="ac-form-title">
                  {editingId ? "Edit" : "Create"}{" "}
                  {formType === "category" ? "Category" : "Subcategory"}
                </h2>
              </div>

              <button type="button" onClick={resetForm} aria-label="Close" disabled={saving}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="ac-dialog__body">
                <label className="ac-field">
                  <span>{formType === "category" ? "Category name" : "Subcategory name"}</span>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(event) =>
                      setForm({ ...form, name: event.target.value })
                    }
                    placeholder="Enter name"
                    required
                    maxLength={150}
                    autoFocus
                  />
                </label>

                {formType === "subcategory" && (
                  <label className="ac-field">
                    <span>Parent category</span>
                    <select
                      value={form.category}
                      onChange={(event) =>
                        setForm({ ...form, category: event.target.value })
                      }
                      required
                    >
                      <option value="">Select category</option>

                      {categories.map((category) => (
                        <option key={category.id} value={category.id}>
                          {category.name}
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                <label className="ac-field">
                  <span>Description</span>
                  <textarea
                    value={form.description}
                    onChange={(event) =>
                      setForm({ ...form, description: event.target.value })
                    }
                    placeholder="Write a short description..."
                    rows={3}
                  />
                </label>

                <div className="ac-field">
                  <span>Image</span>
                  <label className="ac-upload">
                    {imagePreview ? (
                      <>
                        <img src={imagePreview} alt="Preview" />
                        <b>Change image</b>
                      </>
                    ) : (
                      <>
                        <ImagePlus size={26} />
                        <strong>Choose an image</strong>
                        <small>JPG, PNG or WEBP · Maximum 5 MB</small>
                      </>
                    )}
                    <input type="file" accept="image/*" onChange={handleImageChange} />
                  </label>
                </div>

                <label className="ac-switch">
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        is_active: event.target.checked,
                      })
                    }
                  />
                  <i />
                  <span>
                    <strong>Make this item active</strong>
                    <small>Active items are visible to customers.</small>
                  </span>
                </label>

                {error && (
                  <div className="ac-inline-error" role="alert">
                    <AlertTriangle size={16} />
                    <p>{error}</p>
                  </div>
                )}
              </div>

              <div className="ac-dialog__foot">
                <button
                  type="button"
                  className="ac-btn ac-btn--ghost"
                  onClick={resetForm}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button type="submit" className="ac-btn ac-btn--gold" disabled={saving}>
                  {saving ? "Saving..." : editingId ? "Save changes" : "Create"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION DIALOG */}
      {deleteTarget && (
        <div
          className="ac-overlay ac-overlay--center"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !deleting) setDeleteTarget(null);
          }}
        >
          <div className="ac-confirm" role="alertdialog" aria-modal="true" aria-labelledby="ac-del-title">
            <span className="ac-confirm__icon"><Trash2 size={24} /></span>
            <h2 id="ac-del-title">Delete this item?</h2>
            <p>
              Are you sure you want to delete <strong>{deleteTarget.item.name}</strong>?
              This action cannot be undone.
            </p>

            <div className="ac-confirm__actions">
              <button
                type="button"
                className="ac-btn ac-btn--ghost"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                autoFocus
              >
                Cancel
              </button>
              <button
                type="button"
                className="ac-btn ac-btn--danger"
                onClick={handleDelete}
                disabled={deleting}
              >
                {deleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
