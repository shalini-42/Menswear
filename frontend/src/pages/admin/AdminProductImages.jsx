import { useCallback, useEffect, useRef, useState } from "react";
import {
  X,
  Upload,
  Trash2,
  Star,
  ImagePlus,
  RefreshCw,
  Check,
  AlertTriangle,
  CircleAlert,
  Images,
} from "lucide-react";
import api from "../../services/api";
import "./AdminProductImages.css";

function getErrorMessage(error) {
  const data = error.response?.data;

  if (!data) return error.message || "Something went wrong.";
  if (data.detail) return data.detail;

  return Object.entries(data)
    .map(([field, messages]) =>
      `${field}: ${Array.isArray(messages) ? messages.join(", ") : messages}`
    )
    .join(" | ");
}

export default function AdminProductImages({
  product,
  onClose,
  onUpdated,
}) {
  const fileInputRef = useRef(null);

  const [images, setImages] = useState(product.images || []);
  const [uploading, setUploading] = useState(false);
  const [loadingImage, setLoadingImage] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [dragging, setDragging] = useState(false);

  // premium dialog: { type: "confirm" | "alert", title, message, image?, onConfirm? }
  const [dialog, setDialog] = useState(null);

  const loadImages = async () => {
    try {
      const response = await api.get(`products/${product.slug}/`);
      setImages(response.data.images || []);
      onUpdated?.();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  useEffect(() => {
    setImages(product.images || []);
  }, [product]);

  // lock page scroll while open
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  // success message appears as a toast and disappears by itself
  useEffect(() => {
    if (!success) return undefined;
    const timer = setTimeout(() => setSuccess(""), 4200);
    return () => clearTimeout(timer);
  }, [success]);

  // errors from the API are shown in the premium dialog box
  const activeDialog =
    dialog ||
    (error
      ? { type: "error", title: "Something went wrong", message: error }
      : null);

  const closeDialog = useCallback(() => {
    if (dialog) setDialog(null);
    else setError("");
  }, [dialog]);

  // Escape closes the dialog first, then the modal
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      if (activeDialog) closeDialog();
      else onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeDialog, closeDialog, onClose]);

  /* ---------------- upload (same API call as before) ---------------- */
  const uploadFiles = async (files) => {
    if (!files.length) return;

    const invalid = files.find(
      (file) =>
        !file.type.startsWith("image/") ||
        file.size > 5 * 1024 * 1024
    );

    if (invalid) {
      setDialog({
        type: "alert",
        title: "Image not accepted",
        message:
          "Each file must be a valid image (JPG, PNG or WEBP) of 5 MB or less. Please review your selection and try again.",
      });
      return;
    }

    setUploading(true);
    setError("");
    setSuccess("");

    try {
      for (const file of files) {
        const payload = new FormData();
        payload.append("product", product.id);
        payload.append("image", file);
        payload.append("is_primary", "false");

        await api.post("product-images/", payload);
      }

      await loadImages();
      setSuccess(
        `${files.length} image${files.length > 1 ? "s" : ""} uploaded successfully.`
      );
    } catch (err) {
      setError(getErrorMessage(err));
      await loadImages();
    } finally {
      setUploading(false);
    }
  };

  const handleUpload = async (event) => {
    const files = Array.from(event.target.files || []);
    await uploadFiles(files);
    event.target.value = "";
  };

  const handleDrop = async (event) => {
    event.preventDefault();
    setDragging(false);
    if (uploading) return;
    await uploadFiles(Array.from(event.dataTransfer.files || []));
  };

  /* ---------------- primary (same API call as before) ---------------- */
  const handleSetPrimary = async (image) => {
    setLoadingImage(image.id);
    setError("");
    setSuccess("");

    try {
      await api.patch(`product-images/${image.id}/`, {
        is_primary: true,
      });

      await loadImages();
      setSuccess("Primary image updated successfully.");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoadingImage(null);
    }
  };

  /* ---------------- delete (same API call, premium dialog) ---------------- */
  const performDelete = async (image) => {
    setDialog(null);
    setLoadingImage(image.id);
    setError("");
    setSuccess("");

    try {
      await api.delete(`product-images/${image.id}/`);

      await loadImages();
      setSuccess("Product image deleted successfully.");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoadingImage(null);
    }
  };

  const handleDelete = (image) => {
    setDialog({
      type: "confirm",
      title: "Delete this image?",
      message:
        "This photograph will be permanently removed from the gallery of this product. This action cannot be undone.",
      image,
      onConfirm: () => performDelete(image),
    });
  };

  const busy = loadingImage !== null || uploading;
  const primaryCount = images.filter((i) => i.is_primary).length;

  return (
    <div
      className="pim-overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <section
        className="pim-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pim-title"
      >
        {/* ---------- header ---------- */}
        <header className="pim-header">
          <div className="pim-mark" aria-hidden="true">É</div>

          <div className="pim-header-text">
            <span className="pim-eyebrow">Élan Inventory</span>
            <h2 id="pim-title">Product Image Manager</h2>
            <p>{product.name}</p>
          </div>

          <button
            type="button"
            className="pim-close"
            onClick={onClose}
            aria-label="Close image manager"
          >
            <X size={20} />
          </button>
        </header>

        {/* ---------- body ---------- */}
        <div className="pim-body">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={handleUpload}
          />

          {/* upload zone */}
          <div
            className={`pim-dropzone ${dragging ? "is-dragging" : ""} ${
              uploading ? "is-busy" : ""
            }`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
          >
            <div className="pim-dropzone-icon">
              {uploading ? (
                <RefreshCw className="pim-spin" size={24} />
              ) : (
                <Upload size={24} />
              )}
            </div>

            <div className="pim-dropzone-copy">
              <h3>Product gallery</h3>
              <p>Drag and drop your photographs here, or browse your device.</p>
              <small>JPG, PNG or WEBP · Maximum 5 MB per image</small>
            </div>

            <button
              type="button"
              className="pim-btn-black"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
            >
              {uploading ? "Uploading..." : "Upload Images"}
            </button>
          </div>

          {/* summary strip */}
          <div className="pim-stats">
            <span>
              <Images size={15} />
              <b>{images.length}</b> photographs
            </span>
            <span>
              <Star size={15} />
              <b>{primaryCount}</b> primary
            </span>
          </div>

          {/* gallery */}
          {images.length === 0 ? (
            <div className="pim-empty">
              <div className="pim-empty-icon">
                <ImagePlus size={34} />
              </div>
              <h3>No product images yet</h3>
              <p>Upload images to create this product's gallery.</p>
            </div>
          ) : (
            <div className="pim-grid">
              {images.map((image) => (
                <article
                  className={`pim-card ${image.is_primary ? "primary" : ""}`}
                  key={image.id}
                >
                  <div className="pim-preview">
                    <img src={image.image} alt={product.name} loading="lazy" />

                    {image.is_primary && (
                      <span className="pim-badge">
                        <Star size={12} fill="currentColor" />
                        Primary
                      </span>
                    )}

                    {loadingImage === image.id && (
                      <div className="pim-card-loader">
                        <RefreshCw className="pim-spin" size={24} />
                      </div>
                    )}
                  </div>

                  <div className="pim-actions">
                    <button
                      type="button"
                      className="pim-set-primary"
                      disabled={image.is_primary || busy}
                      onClick={() => handleSetPrimary(image)}
                    >
                      <Star size={14} />
                      {image.is_primary ? "Primary Image" : "Set as Primary"}
                    </button>

                    <button
                      type="button"
                      className="pim-delete"
                      disabled={busy}
                      onClick={() => handleDelete(image)}
                      aria-label="Delete image"
                      title="Delete image"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>

        {/* ---------- footer ---------- */}
        <footer className="pim-footer">
          <span>{images.length} image(s) in gallery</span>
          <button type="button" className="pim-btn-gold" onClick={onClose}>
            Done
          </button>
        </footer>
      </section>

      {/* ---------- success toast ---------- */}
      {success && (
        <div className="pim-toast" role="status">
          <span className="pim-toast-icon">
            <Check size={16} />
          </span>
          <p>{success}</p>
          <button
            type="button"
            onClick={() => setSuccess("")}
            aria-label="Dismiss message"
          >
            <X size={15} />
          </button>
          <i className="pim-toast-bar" />
        </div>
      )}

      {/* ---------- premium dialog message box ---------- */}
      {activeDialog && (
        <div
          className="pim-dialog-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeDialog();
          }}
        >
          <div
            className={`pim-dialog ${activeDialog.type}`}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="pim-dialog-title"
            aria-describedby="pim-dialog-text"
          >
            <div className="pim-dialog-inner">
              <div className="pim-seal">
                <span>
                  {activeDialog.type === "confirm" ? (
                    <Trash2 size={26} />
                  ) : activeDialog.type === "error" ? (
                    <CircleAlert size={28} />
                  ) : (
                    <AlertTriangle size={26} />
                  )}
                </span>
              </div>

              <span className="pim-dialog-eyebrow">
                {activeDialog.type === "confirm"
                  ? "Please confirm"
                  : activeDialog.type === "error"
                    ? "Error"
                    : "Notice"}
              </span>

              <h3 id="pim-dialog-title">{activeDialog.title}</h3>
              <i className="pim-rule" aria-hidden="true" />
              <p id="pim-dialog-text">{activeDialog.message}</p>

              {activeDialog.image && (
                <img
                  className="pim-dialog-thumb"
                  src={activeDialog.image.image}
                  alt=""
                />
              )}

              <div className="pim-dialog-actions">
                {activeDialog.type === "confirm" ? (
                  <>
                    <button
                      type="button"
                      className="pim-btn-ghost"
                      onClick={closeDialog}
                      autoFocus
                    >
                      Keep image
                    </button>
                    <button
                      type="button"
                      className="pim-btn-gold"
                      onClick={activeDialog.onConfirm}
                    >
                      Yes, delete
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="pim-btn-gold"
                    onClick={closeDialog}
                    autoFocus
                  >
                    Understood
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
