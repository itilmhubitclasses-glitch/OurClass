import { useEffect, useState } from 'react';
import { FiCalendar, FiHeart, FiPlus, FiTrash2, FiX } from 'react-icons/fi';
import { translations } from '../i18n/translations';
import { API_BASE, getAuthHeaders } from '../utils/auth';
import './Photos.css';

const LIKED_STORAGE_KEY = 'ourschool-liked-photos';

function loadLikedIds() {
  try {
    const raw = localStorage.getItem(LIKED_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function getTodayDate() {
  return new Date().toISOString().slice(0, 10);
}

function compressImageFile(file, maxDimension = 1400, quality = 0.82) {
  return new Promise((resolve) => {
    if (!file.type.startsWith('image/') || file.type === 'image/gif') {
      resolve(file);
      return;
    }

    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);

      let { width, height } = img;
      if (width > maxDimension || height > maxDimension) {
        if (width >= height) {
          height = Math.round((height * maxDimension) / width);
          width = maxDimension;
        } else {
          width = Math.round((width * maxDimension) / height);
          height = maxDimension;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve(file);
            return;
          }
          const baseName = file.name.replace(/\.[^.]+$/, '') || 'photo';
          resolve(new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' }));
        },
        'image/jpeg',
        quality,
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
}

function resolveImageUrl(imageUrl) {
  if (!imageUrl) return '';
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
    return imageUrl;
  }
  return `${API_BASE}${imageUrl}`;
}

export default function Photos({ language, auth }) {
  const t = translations[language].pages.photos;
  const authRole = auth?.role ?? 'guest';
  const authToken = auth?.token ?? '';
  const [photos, setPhotos] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isBackendUnavailable, setIsBackendUnavailable] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [date, setDate] = useState(getTodayDate);
  const [caption, setCaption] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [likingIds, setLikingIds] = useState([]);
  const [likedIds, setLikedIds] = useState(loadLikedIds);
  const [error, setError] = useState('');
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let ignore = false;

    async function fetchPhotos() {
      try {
        const response = await fetch(`${API_BASE}/api/photos`, {
          headers: getAuthHeaders({ role: authRole, token: authToken }),
        });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const data = await response.json();
        if (ignore) return;
        setPhotos(Array.isArray(data) ? data : []);
        setIsBackendUnavailable(false);
        setLoadError('');
      } catch {
        if (ignore) return;
        setIsBackendUnavailable(true);
        setLoadError(t.errorLoad);
      } finally {
        if (!ignore) {
          setIsLoading(false);
        }
      }
    }

    fetchPhotos();

    return () => {
      ignore = true;
    };
  }, [t.errorLoad, authRole, authToken]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const resetForm = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl('');
    setDate(getTodayDate());
    setCaption('');
    setError('');
    setIsFormOpen(false);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      setError(t.errorNoImage);
      return;
    }
    if (!date) {
      setError(t.errorNoDate);
      return;
    }

    setIsSaving(true);
    setError('');

    try {
      const optimizedFile = await compressImageFile(selectedFile);
      const formData = new FormData();
      formData.append('image', optimizedFile);
      formData.append('photoDate', date);
      formData.append('caption', caption.trim());

      const response = await fetch(`${API_BASE}/api/photos`, {
        method: 'POST',
        headers: getAuthHeaders(auth),
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const created = await response.json();
      setPhotos((prev) => [created, ...prev]);
      setIsBackendUnavailable(false);
      setLoadError('');
      resetForm();
    } catch {
      setError(t.errorUpload);
    } finally {
      setIsSaving(false);
    }
  };

  const handleLike = async (id) => {
    if (likingIds.includes(id)) return;

    setLikingIds((prev) => [...prev, id]);
    setLoadError('');

    try {
      const response = await fetch(`${API_BASE}/api/photos/${id}/like`, {
        method: 'POST',
        headers: getAuthHeaders(auth),
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const updated = await response.json();
      setPhotos((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, likes: updated.likes } : item,
        ),
      );
      setLikedIds((prev) => {
        if (prev.includes(id)) return prev;
        const next = [...prev, id];
        try {
          localStorage.setItem(LIKED_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage quota or privacy-mode errors
        }
        return next;
      });
    } catch {
      setLoadError(t.errorLike);
    } finally {
      setLikingIds((prev) => prev.filter((item) => item !== id));
    }
  };

  const handleDelete = async (id) => {
    setLoadError('');
    try {
      const response = await fetch(`${API_BASE}/api/photos/${id}`, {
        method: 'DELETE',
        headers: getAuthHeaders(auth),
      });
      if (response.status === 403) {
        setLoadError(t.errorForbidden);
        return;
      }
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      setPhotos((prev) => prev.filter((item) => item.id !== id));
    } catch {
      setLoadError(t.errorDelete);
    }
  };

  return (
    <section className="photos-section">
      <div className="photos-header">
        <div>
          <h1 className="page-title">{t.title}</h1>
          <p className="page-description">{t.description}</p>
        </div>

        <button
          type="button"
          className="photos-add-btn"
          disabled={isBackendUnavailable}
          onClick={() => setIsFormOpen((prev) => !prev)}
          aria-expanded={isFormOpen}
        >
          {isFormOpen ? <FiX size={18} /> : <FiPlus size={18} />}
          <span>{isFormOpen ? t.cancelButton : t.addButton}</span>
        </button>
      </div>

      {isBackendUnavailable ? (
        <div className="page-card photos-setup">
          <h2 className="photos-setup-title">{t.setupTitle}</h2>
          <p className="page-description">{t.setupDesc}</p>
        </div>
      ) : (
        <>
          {isFormOpen && (
            <form className="photos-form" onSubmit={handleSubmit}>
              <div className="photos-form-grid">
                <label className="photos-field">
                  <span className="photos-label">{t.imageLabel}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="photos-file-input"
                    onChange={handleFileChange}
                    disabled={isSaving}
                  />
                </label>

                <label className="photos-field">
                  <span className="photos-label">{t.dateLabel}</span>
                  <input
                    type="date"
                    className="photos-input"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    disabled={isSaving}
                  />
                </label>

                <label className="photos-field photos-field-full">
                  <span className="photos-label">{t.captionLabel}</span>
                  <input
                    type="text"
                    className="photos-input"
                    value={caption}
                    onChange={(e) => setCaption(e.target.value)}
                    placeholder={t.captionPlaceholder}
                    disabled={isSaving}
                  />
                </label>
              </div>

              {previewUrl && (
                <div className="photos-preview-wrap">
                  <img src={previewUrl} alt="" className="photos-preview" />
                </div>
              )}

              {error && <p className="photos-error">{error}</p>}

              <div className="photos-form-actions">
                <button
                  type="submit"
                  className="photos-save-btn"
                  disabled={isSaving}
                >
                  {isSaving ? t.savingButton : t.saveButton}
                </button>
                <button
                  type="button"
                  className="photos-cancel-btn"
                  onClick={resetForm}
                  disabled={isSaving}
                >
                  {t.cancelButton}
                </button>
              </div>
            </form>
          )}

          {loadError && <p className="photos-error">{loadError}</p>}

          {isLoading ? (
            <div className="page-card photos-empty">
              <p className="page-description">{t.loadingText}</p>
            </div>
          ) : photos.length === 0 ? (
            <div className="page-card photos-empty">
              <p className="page-description">{t.emptyText}</p>
            </div>
          ) : (
            <div className="photos-grid">
              {photos.map((item) => (
                <article key={item.id} className="photo-card">
                  <div className="photo-card-media">
                    <img
                      src={resolveImageUrl(item.imageUrl)}
                      alt={item.caption || item.photoDate}
                      className="photo-card-img"
                      loading="lazy"
                    />
                  </div>

                  <div className="photo-card-body">
                    <div className="photo-card-meta">
                      <span className="photo-date">
                        <FiCalendar size={14} aria-hidden="true" />
                        <span>{item.photoDate}</span>
                      </span>

                      <div className="photo-card-actions">
                        <button
                          type="button"
                          className={`photo-like-btn${likedIds.includes(item.id) ? ' is-liked' : ''}`}
                          onClick={() => handleLike(item.id)}
                          disabled={likingIds.includes(item.id)}
                          aria-label={`${t.likeLabel} (${item.likes ?? 0})`}
                          title={t.likeLabel}
                        >
                          <FiHeart size={15} />
                          <span>{item.likes ?? 0}</span>
                        </button>

                        {item.canDelete && (
                          <button
                            type="button"
                            className="photo-delete-btn"
                            onClick={() => handleDelete(item.id)}
                            aria-label={t.deleteLabel}
                            title={t.deleteLabel}
                          >
                            <FiTrash2 size={15} />
                          </button>
                        )}
                      </div>
                    </div>

                    {item.caption && (
                      <p className="photo-caption">{item.caption}</p>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}
