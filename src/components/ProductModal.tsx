import {
  Camera,
  Check,
  ImagePlus,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { DragEvent, FormEvent, useRef, useState } from 'react';
import { formatBytes, generateId } from '../lib/formatters';
import { compressImageBlob } from '../lib/imageCompressor';
import { Product } from '../types/catalog';

interface ProductModalProps {
  product: Product | null;
  categories: string[];
  currencySymbol: string;
  onSave: (product: Product, newCategory?: string) => void;
  onDelete?: (product: Product) => void;
  onClose: () => void;
}

export function ProductModal({
  product,
  categories,
  currencySymbol,
  onSave,
  onDelete,
  onClose,
}: ProductModalProps) {
  const isEditing = Boolean(product);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(product?.name ?? '');
  const [priceText, setPriceText] = useState(
    product && product.price !== null ? String(product.price) : ''
  );
  const [category, setCategory] = useState(
    product?.category ?? categories[0] ?? 'Novedades'
  );
  const [customCategory, setCustomCategory] = useState('');
  const [showCustomCat, setShowCustomCat] = useState(false);
  const [code, setCode] = useState(product?.code ?? '');
  const [description, setDescription] = useState(product?.description ?? '');
  const [available, setAvailable] = useState(product?.available ?? true);

  const [imageDataUrl, setImageDataUrl] = useState(product?.imageDataUrl ?? '');
  const [imageWidth, setImageWidth] = useState(product?.imageWidth ?? 800);
  const [imageHeight, setImageHeight] = useState(product?.imageHeight ?? 800);
  const [imageBytes, setImageBytes] = useState(product?.imageBytes ?? 0);
  const [originalBytes, setOriginalBytes] = useState<number | null>(null);

  const [isCompressing, setIsCompressing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState('');

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Por favor selecciona un archivo de imagen (JPG, PNG o WebP).');
      return;
    }

    setError('');
    setIsCompressing(true);
    try {
      const result = await compressImageBlob(file, {
        maxDimension: 800,
        quality: 0.72,
        mimeType: 'image/jpeg',
      });
      setImageDataUrl(result.dataUrl);
      setImageWidth(result.width);
      setImageHeight(result.height);
      setImageBytes(result.compressedBytes);
      setOriginalBytes(result.originalBytes);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo procesar la foto. Intenta con otra imagen.'
      );
    } finally {
      setIsCompressing(false);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    void handleFile(file);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!imageDataUrl) {
      setError('Agrega una foto del producto para incluirla en tu catálogo.');
      return;
    }
    if (!trimmedName) {
      setError('Escribe el nombre del producto.');
      return;
    }

    const parsedPrice =
      priceText.trim() === ''
        ? null
        : Number(priceText.replace(',', '.'));

    if (parsedPrice !== null && (!Number.isFinite(parsedPrice) || parsedPrice < 0)) {
      setError('Escribe un precio válido o déjalo vacío para "Consultar precio".');
      return;
    }

    const finalCategory =
      showCustomCat && customCategory.trim()
        ? customCategory.trim()
        : category || 'Novedades';

    const now = Date.now();
    const saved: Product = {
      id: product?.id ?? generateId('prod'),
      name: trimmedName,
      price: parsedPrice,
      category: finalCategory,
      description: description.trim(),
      code: code.trim().toUpperCase(),
      available,
      imageDataUrl,
      imageWidth,
      imageHeight,
      imageBytes,
      isDemo: false,
      createdAt: product?.createdAt ?? now,
      updatedAt: now,
    };

    const isNewCat = !categories.includes(finalCategory);
    onSave(saved, isNewCat ? finalCategory : undefined);
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
      onClick={onClose}
    >
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-handle" aria-hidden="true" />
        <div className="modal-header">
          <h2 id="product-modal-title" className="modal-title">
            <Sparkles size={20} color="#FF4F9A" />
            {isEditing ? 'Editar producto' : 'Nuevo producto'}
          </h2>
          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label="Cerrar ventana"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'contents' }}>
          <div className="modal-body">
            {/* Photo picker & automatic Canvas compression */}
            <div className="field-group">
              <span className="field-label">
                Foto del producto *
                <span className="field-hint">Auto-comprimida a máx. 800px</span>
              </span>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={(e) => {
                  void handleFile(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />

              <div
                className={`photo-dropzone ${isDragging ? 'photo-dropzone--drag' : ''}`}
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
              >
                {isCompressing ? (
                  <>
                    <Loader2 size={28} color="#FF4F9A" className="spinner" />
                    <span className="field-hint">Optimizando foto para PDF ligero...</span>
                  </>
                ) : imageDataUrl ? (
                  <>
                    <div className="photo-preview-box">
                      <img
                        src={imageDataUrl}
                        alt="Vista previa del producto"
                        className="photo-preview-img"
                      />
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        width: '100%',
                        gap: 8,
                        flexWrap: 'wrap',
                      }}
                    >
                      <span className="compression-pill">
                        <Check size={14} />
                        {originalBytes
                          ? `${formatBytes(originalBytes)} → ${formatBytes(imageBytes)}`
                          : `${formatBytes(imageBytes)}`}{' '}
                        · {imageWidth}×{imageHeight}px
                      </span>
                      <span
                        style={{
                          fontSize: '0.82rem',
                          fontWeight: 800,
                          color: 'var(--accent-pink)',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                        }}
                      >
                        <Camera size={15} /> Cambiar foto
                      </span>
                    </div>
                  </>
                ) : (
                  <>
                    <div
                      style={{
                        width: 54,
                        height: 54,
                        borderRadius: '50%',
                        background: 'var(--accent-pink-soft)',
                        color: 'var(--accent-pink)',
                        display: 'grid',
                        placeItems: 'center',
                      }}
                    >
                      <ImagePlus size={26} />
                    </div>
                    <strong style={{ fontSize: '0.94rem' }}>
                      Toca para tomar foto o elegir de tu galería
                    </strong>
                    <span className="field-hint">
                      Se optimiza automáticamente para ahorrar espacio y acelerar tu PDF
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Product name */}
            <div className="field-group">
              <label htmlFor="prod-name-input" className="field-label">
                Nombre del producto *
              </label>
              <input
                id="prod-name-input"
                type="text"
                className="text-input"
                placeholder="Ej. Muñeca Sirena Mágica"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={80}
                required
              />
            </div>

            {/* Price & Code */}
            <div className="field-row-2">
              <div className="field-group">
                <label htmlFor="prod-price-input" className="field-label">
                  Precio ({currencySymbol})
                </label>
                <input
                  id="prod-price-input"
                  type="number"
                  inputMode="decimal"
                  step="0.5"
                  min="0"
                  className="text-input"
                  placeholder="Ej. 150"
                  value={priceText}
                  onChange={(e) => setPriceText(e.target.value)}
                />
              </div>

              <div className="field-group">
                <label htmlFor="prod-code-input" className="field-label">
                  Clave (opcional)
                </label>
                <input
                  id="prod-code-input"
                  type="text"
                  className="text-input"
                  placeholder="Ej. JUG-05"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  maxLength={16}
                />
              </div>
            </div>

            {/* Category selector */}
            <div className="field-group">
              <span className="field-label">Categoría</span>
              <div className="pill-grid">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={`select-pill ${
                      !showCustomCat && category === cat ? 'select-pill--active' : ''
                    }`}
                    onClick={() => {
                      setCategory(cat);
                      setShowCustomCat(false);
                    }}
                  >
                    {cat}
                  </button>
                ))}
                <button
                  type="button"
                  className={`select-pill ${showCustomCat ? 'select-pill--active' : ''}`}
                  onClick={() => setShowCustomCat(true)}
                >
                  <Plus size={14} style={{ display: 'inline', verticalAlign: '-2px' }} /> Otra
                </button>
              </div>

              {showCustomCat && (
                <input
                  type="text"
                  className="text-input"
                  placeholder="Nombre de la nueva categoría (ej. Papelería)"
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value)}
                  maxLength={32}
                  autoFocus
                />
              )}
            </div>

            {/* Optional description */}
            <div className="field-group">
              <label htmlFor="prod-desc-input" className="field-label">
                Detalles o nota rápida (opcional)
              </label>
              <textarea
                id="prod-desc-input"
                className="textarea-input"
                placeholder="Ej. Varios colores, incluye caja, últimas piezas..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={140}
              />
            </div>

            {/* Availability switch */}
            <button
              type="button"
              role="switch"
              aria-checked={available}
              className="toggle-row"
              onClick={() => setAvailable((prev) => !prev)}
            >
              <span className="toggle-row__info">
                <span className="toggle-row__title">
                  {available ? 'Disponible para venta hoy' : 'Marcado como agotado'}
                </span>
                <span className="toggle-row__sub">
                  {available
                    ? 'Aparecerá automáticamente en el catálogo PDF.'
                    : 'Se ocultará del PDF hasta que lo vuelvas a activar.'}
                </span>
              </span>
              <span className={`switch-pill ${available ? 'switch-pill--on' : ''}`}>
                <span className="switch-pill__knob" />
              </span>
            </button>

            {error && (
              <p
                role="alert"
                style={{
                  margin: 0,
                  padding: '10px 12px',
                  borderRadius: 12,
                  background: 'var(--danger-soft)',
                  color: 'var(--danger)',
                  fontSize: '0.85rem',
                  fontWeight: 700,
                }}
              >
                {error}
              </p>
            )}
          </div>

          <div className="modal-footer">
            <div className="modal-footer__row">
              {isEditing && product && onDelete && (
                <button
                  type="button"
                  className="btn btn--danger"
                  onClick={() => onDelete(product)}
                  aria-label="Eliminar producto"
                >
                  <Trash2 size={18} />
                </button>
              )}
              <button type="button" className="btn btn--secondary" onClick={onClose}>
                Cancelar
              </button>
              <button
                id="btn-save-product"
                type="submit"
                className="btn btn--primary"
                style={{ flex: 1 }}
                disabled={isCompressing}
              >
                <Check size={18} />
                {isEditing ? 'Guardar cambios' : 'Agregar al catálogo'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
