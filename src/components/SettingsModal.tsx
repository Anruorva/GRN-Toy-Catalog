import {
  Camera,
  Check,
  Database,
  Download,
  Plus,
  RotateCcw,
  Sparkles,
  Store,
  Tag,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { FormEvent, useRef, useState } from 'react';
import { formatBytes, formatFileDate } from '../lib/formatters';
import { compressImageBlob } from '../lib/imageCompressor';
import { buildBackupPayload, parseBackupPayload } from '../lib/storage';
import { Product, StoreSettings } from '../types/catalog';

interface SettingsModalProps {
  settings: StoreSettings;
  products: Product[];
  storageBytes: number;
  hasDemoProducts: boolean;
  onSaveSettings: (next: StoreSettings) => void;
  onRestoreBackup: (products: Product[], settings: StoreSettings) => void;
  onClearDemoProducts: () => void;
  onReloadDemoProducts: () => void;
  onClose: () => void;
}

export function SettingsModal({
  settings,
  products,
  storageBytes,
  hasDemoProducts,
  onSaveSettings,
  onRestoreBackup,
  onClearDemoProducts,
  onReloadDemoProducts,
  onClose,
}: SettingsModalProps) {
  const logoInputRef = useRef<HTMLInputElement>(null);
  const backupInputRef = useRef<HTMLInputElement>(null);

  const [storeName, setStoreName] = useState(settings.storeName);
  const [tagline, setTagline] = useState(settings.tagline);
  const [whatsappNumber, setWhatsappNumber] = useState(settings.whatsappNumber);
  const [whatsappMessage, setWhatsappMessage] = useState(settings.whatsappMessage);
  const [socialHandle, setSocialHandle] = useState(settings.socialHandle);
  const [logoDataUrl, setLogoDataUrl] = useState<string | null>(settings.logoDataUrl);
  const [categories, setCategories] = useState<string[]>(settings.categories);
  const [newCategory, setNewCategory] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const handleLogoFile = async (file: File | undefined) => {
    if (!file || !file.type.startsWith('image/')) return;
    try {
      const compressed = await compressImageBlob(file, {
        maxDimension: 420,
        quality: 0.85,
        mimeType: 'image/png',
        fillWhiteBackground: false,
      });
      setLogoDataUrl(compressed.dataUrl);
      setStatusMessage('Logo personalizado cargado. Guarda los cambios para aplicarlo.');
      setErrorMessage('');
    } catch {
      setErrorMessage('No se pudo procesar el logo seleccionado.');
    }
  };

  const handleAddCategory = () => {
    const trimmed = newCategory.trim();
    if (!trimmed) return;
    if (categories.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
      setNewCategory('');
      return;
    }
    setCategories((prev) => [...prev, trimmed]);
    setNewCategory('');
  };

  const handleRemoveCategory = (cat: string) => {
    if (categories.length <= 1) return;
    setCategories((prev) => prev.filter((c) => c !== cat));
  };

  const handleExportBackup = () => {
    const payload = buildBackupPayload(products, {
      ...settings,
      storeName: storeName.trim() || 'Novedades Marlene',
      tagline: tagline.trim(),
      whatsappNumber: whatsappNumber.trim(),
      whatsappMessage: whatsappMessage.trim(),
      socialHandle: socialHandle.trim(),
      logoDataUrl,
      categories,
    });
    const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Respaldo-Novedades-Marlene-${formatFileDate()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatusMessage('Respaldo descargado. Guárdalo en Drive o WhatsApp por seguridad.');
    setErrorMessage('');
  };

  const handleImportBackup = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      const restored = parseBackupPayload(text);
      onRestoreBackup(restored.products, restored.settings);
      onClose();
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'No se pudo leer el archivo de respaldo.'
      );
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSaveSettings({
      ...settings,
      storeName: storeName.trim() || 'Novedades Marlene',
      tagline: tagline.trim() || 'Venta de juguetes, cosméticos y novedades',
      whatsappNumber: whatsappNumber.trim(),
      whatsappMessage: whatsappMessage.trim(),
      socialHandle: socialHandle.trim(),
      logoDataUrl,
      categories: categories.length > 0 ? categories : ['Novedades'],
    });
    onClose();
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={onClose}
    >
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-handle" aria-hidden="true" />
        <div className="modal-header">
          <h2 id="settings-modal-title" className="modal-title">
            <Store size={20} color="#FF4F9A" />
            Ajustes de tu tienda
          </h2>
          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label="Cerrar ajustes"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'contents' }}>
          <div className="modal-body">
            {/* Brand & Logo */}
            <div className="settings-section">
              <h3 className="settings-section__title">
                <Sparkles size={17} color="#FF4F9A" />
                Marca y contacto (para el PDF y WhatsApp)
              </h3>

              <div className="logo-settings-row">
                <img
                  src={logoDataUrl || './logo-marlene.png'}
                  alt="Logo actual"
                  className="logo-settings-preview"
                />
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={(e) => {
                      void handleLogoFile(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                  <button
                    type="button"
                    className="btn btn--secondary"
                    onClick={() => logoInputRef.current?.click()}
                  >
                    <Camera size={16} />
                    Cambiar logo
                  </button>
                  {logoDataUrl && (
                    <button
                      type="button"
                      className="btn btn--secondary"
                      onClick={() => setLogoDataUrl(null)}
                    >
                      <RotateCcw size={16} />
                      Logo oficial
                    </button>
                  )}
                </div>
              </div>

              <div className="field-group">
                <label htmlFor="settings-store-name" className="field-label">
                  Nombre de la tienda
                </label>
                <input
                  id="settings-store-name"
                  type="text"
                  className="text-input"
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  maxLength={50}
                />
              </div>

              <div className="field-group">
                <label htmlFor="settings-tagline" className="field-label">
                  Eslogan
                </label>
                <input
                  id="settings-tagline"
                  type="text"
                  className="text-input"
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  maxLength={70}
                />
              </div>

              <div className="field-row-2">
                <div className="field-group">
                  <label htmlFor="settings-whatsapp" className="field-label">
                    WhatsApp (para pie del PDF)
                  </label>
                  <input
                    id="settings-whatsapp"
                    type="tel"
                    className="text-input"
                    placeholder="Ej. 55 1234 5678"
                    value={whatsappNumber}
                    onChange={(e) => setWhatsappNumber(e.target.value)}
                  />
                </div>

                <div className="field-group">
                  <label htmlFor="settings-social" className="field-label">
                    Instagram / Facebook
                  </label>
                  <input
                    id="settings-social"
                    type="text"
                    className="text-input"
                    placeholder="Ej. @novedadesmarlene"
                    value={socialHandle}
                    onChange={(e) => setSocialHandle(e.target.value)}
                  />
                </div>
              </div>

              <div className="field-group">
                <label htmlFor="settings-wa-msg" className="field-label">
                  Mensaje al compartir por WhatsApp
                </label>
                <textarea
                  id="settings-wa-msg"
                  className="textarea-input"
                  value={whatsappMessage}
                  onChange={(e) => setWhatsappMessage(e.target.value)}
                />
              </div>
            </div>

            {/* Categories Manager */}
            <div className="settings-section">
              <h3 className="settings-section__title">
                <Tag size={17} color="#2EB5F7" />
                Categorías del catálogo
              </h3>

              <div className="cat-manage-list">
                {categories.map((cat) => (
                  <span key={cat} className="cat-manage-chip">
                    {cat}
                    {categories.length > 1 && (
                      <button
                        type="button"
                        className="cat-manage-remove"
                        onClick={() => handleRemoveCategory(cat)}
                        aria-label={`Quitar categoría ${cat}`}
                      >
                        <X size={13} />
                      </button>
                    )}
                  </span>
                ))}
              </div>

              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  type="text"
                  className="text-input"
                  placeholder="Agregar categoría nueva..."
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCategory();
                    }
                  }}
                />
                <button
                  type="button"
                  className="btn btn--sky"
                  onClick={handleAddCategory}
                >
                  <Plus size={18} />
                </button>
              </div>
            </div>

            {/* Storage & Backup */}
            <div className="settings-section">
              <h3 className="settings-section__title">
                <Database size={17} color="#10B981" />
                Almacenamiento local (IndexedDB) y Respaldo
              </h3>

              <div className="storage-meter">
                <span>
                  {products.length} {products.length === 1 ? 'producto' : 'productos'} guardados
                </span>
                <span className="compression-pill">{formatBytes(storageBytes)} en tu dispositivo</span>
              </div>

              <div className="modal-footer__row">
                <button
                  type="button"
                  className="btn btn--secondary"
                  style={{ flex: 1 }}
                  onClick={handleExportBackup}
                >
                  <Download size={16} />
                  Exportar respaldo
                </button>

                <input
                  ref={backupInputRef}
                  type="file"
                  accept="application/json,.json"
                  style={{ display: 'none' }}
                  onChange={(e) => {
                    void handleImportBackup(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  className="btn btn--secondary"
                  style={{ flex: 1 }}
                  onClick={() => backupInputRef.current?.click()}
                >
                  <Upload size={16} />
                  Restaurar respaldo
                </button>
              </div>

              {hasDemoProducts ? (
                <button
                  type="button"
                  className="btn btn--danger btn--full"
                  onClick={() => {
                    onClearDemoProducts();
                    onClose();
                  }}
                >
                  <Trash2 size={16} />
                  Quitar productos de ejemplo
                </button>
              ) : products.length === 0 ? (
                <button
                  type="button"
                  className="btn btn--secondary btn--full"
                  onClick={() => {
                    onReloadDemoProducts();
                    onClose();
                  }}
                >
                  <Sparkles size={16} />
                  Cargar productos de ejemplo
                </button>
              ) : null}
            </div>

            {statusMessage && (
              <p
                style={{
                  margin: 0,
                  padding: '10px 12px',
                  borderRadius: 12,
                  background: 'var(--status-available-soft)',
                  color: 'var(--status-available-dark)',
                  fontSize: '0.84rem',
                  fontWeight: 700,
                }}
              >
                {statusMessage}
              </p>
            )}

            {errorMessage && (
              <p
                role="alert"
                style={{
                  margin: 0,
                  padding: '10px 12px',
                  borderRadius: 12,
                  background: 'var(--danger-soft)',
                  color: 'var(--danger)',
                  fontSize: '0.84rem',
                  fontWeight: 700,
                }}
              >
                {errorMessage}
              </p>
            )}
          </div>

          <div className="modal-footer">
            <div className="modal-footer__row">
              <button type="button" className="btn btn--secondary" onClick={onClose}>
                Cerrar
              </button>
              <button
                id="btn-save-settings"
                type="submit"
                className="btn btn--primary"
                style={{ flex: 1 }}
              >
                <Check size={18} />
                Guardar configuración
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
