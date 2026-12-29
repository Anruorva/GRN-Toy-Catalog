import { Check, Images, Loader2, Trash2, X } from 'lucide-react';
import { useRef, useState } from 'react';
import {
  filenameToProductName,
  formatBytes,
  generateId,
} from '../lib/formatters';
import { compressImageBlob } from '../lib/imageCompressor';
import { Product } from '../types/catalog';

interface BulkDraftItem {
  tempId: string;
  name: string;
  priceText: string;
  category: string;
  imageDataUrl: string;
  imageWidth: number;
  imageHeight: number;
  imageBytes: number;
}

interface BulkUploadModalProps {
  categories: string[];
  currencySymbol: string;
  onImportProducts: (products: Product[]) => void;
  onClose: () => void;
}

export function BulkUploadModal({
  categories,
  currencySymbol,
  onImportProducts,
  onClose,
}: BulkUploadModalProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [defaultCategory, setDefaultCategory] = useState(categories[0] ?? 'Novedades');
  const [drafts, setDrafts] = useState<BulkDraftItem[]>([]);
  const [processingText, setProcessingText] = useState('');
  const [error, setError] = useState('');

  const handleSelectFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;

    const files = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    if (files.length === 0) {
      setError('Selecciona una o varias fotos válidas.');
      return;
    }

    setError('');
    const newlyCompressed: BulkDraftItem[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      setProcessingText(`Comprimiendo foto ${i + 1} de ${files.length}...`);
      try {
        const result = await compressImageBlob(file, {
          maxDimension: 800,
          quality: 0.72,
          mimeType: 'image/jpeg',
        });
        newlyCompressed.push({
          tempId: generateId('draft'),
          name: filenameToProductName(file.name),
          priceText: '',
          category: defaultCategory,
          imageDataUrl: result.dataUrl,
          imageWidth: result.width,
          imageHeight: result.height,
          imageBytes: result.compressedBytes,
        });
      } catch {
        // Continue with remaining files if one fails
      }
    }

    setProcessingText('');
    setDrafts((prev) => [...prev, ...newlyCompressed]);
  };

  const updateDraft = (tempId: string, patch: Partial<BulkDraftItem>) => {
    setDrafts((prev) =>
      prev.map((item) => (item.tempId === tempId ? { ...item, ...patch } : item))
    );
  };

  const removeDraft = (tempId: string) => {
    setDrafts((prev) => prev.filter((item) => item.tempId !== tempId));
  };

  const handleApplyCategoryToAll = (cat: string) => {
    setDefaultCategory(cat);
    setDrafts((prev) => prev.map((item) => ({ ...item, category: cat })));
  };

  const handleSaveAll = () => {
    if (drafts.length === 0) return;
    const now = Date.now();
    const products: Product[] = drafts.map((d, idx) => {
      const parsed =
        d.priceText.trim() === '' ? null : Number(d.priceText.replace(',', '.'));
      return {
        id: generateId('prod'),
        name: d.name.trim() || `Producto ${idx + 1}`,
        price: parsed !== null && Number.isFinite(parsed) && parsed >= 0 ? parsed : null,
        category: d.category || defaultCategory,
        description: '',
        code: '',
        available: true,
        imageDataUrl: d.imageDataUrl,
        imageWidth: d.imageWidth,
        imageHeight: d.imageHeight,
        imageBytes: d.imageBytes,
        isDemo: false,
        createdAt: now + idx,
        updatedAt: now + idx,
      };
    });

    onImportProducts(products);
  };

  const totalBytes = drafts.reduce((sum, d) => sum + d.imageBytes, 0);

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bulk-modal-title"
      onClick={onClose}
    >
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-handle" aria-hidden="true" />
        <div className="modal-header">
          <h2 id="bulk-modal-title" className="modal-title">
            <Images size={20} color="#2EB5F7" />
            Carga rápida por lote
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

        <div className="modal-body">
          <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
            Elige varias fotos de tu galería de golpe. Las comprimimos automáticamente para
            sacarlas de tu celular y guardarlas listas en tu catálogo.
          </p>

          <div className="field-group">
            <span className="field-label">Categoría inicial para este lote</span>
            <div className="pill-grid">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`select-pill ${defaultCategory === cat ? 'select-pill--active' : ''}`}
                  onClick={() => handleApplyCategoryToAll(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            multiple
            style={{ display: 'none' }}
            onChange={(e) => {
              void handleSelectFiles(e.target.files);
              e.target.value = '';
            }}
          />

          <button
            type="button"
            className="btn btn--sky btn--full"
            onClick={() => inputRef.current?.click()}
            disabled={Boolean(processingText)}
          >
            {processingText ? (
              <>
                <Loader2 size={18} className="spinner" />
                {processingText}
              </>
            ) : (
              <>
                <Images size={18} />
                {drafts.length > 0 ? 'Agregar más fotos' : 'Seleccionar varias fotos'}
              </>
            )}
          </button>

          {error && (
            <p style={{ margin: 0, color: 'var(--danger)', fontSize: '0.84rem', fontWeight: 700 }}>
              {error}
            </p>
          )}

          {drafts.length > 0 && (
            <div className="field-group">
              <div className="field-label">
                <span>
                  {drafts.length} {drafts.length === 1 ? 'foto lista' : 'fotos listas'}
                </span>
                <span className="compression-pill">Peso total: {formatBytes(totalBytes)}</span>
              </div>

              <div className="bulk-draft-list">
                {drafts.map((item) => (
                  <div key={item.tempId} className="bulk-draft-item">
                    <img
                      src={item.imageDataUrl}
                      alt={item.name}
                      className="bulk-draft-thumb"
                    />
                    <div className="bulk-draft-fields">
                      <div className="bulk-inline-row">
                        <input
                          type="text"
                          className="mini-input"
                          value={item.name}
                          onChange={(e) =>
                            updateDraft(item.tempId, { name: e.target.value })
                          }
                          placeholder="Nombre del producto"
                        />
                        <input
                          type="number"
                          inputMode="decimal"
                          min="0"
                          step="0.5"
                          className="mini-input"
                          value={item.priceText}
                          onChange={(e) =>
                            updateDraft(item.tempId, { priceText: e.target.value })
                          }
                          placeholder={`${currencySymbol} Precio`}
                        />
                      </div>
                      <select
                        className="mini-input"
                        value={item.category}
                        onChange={(e) =>
                          updateDraft(item.tempId, { category: e.target.value })
                        }
                      >
                        {categories.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>
                    <button
                      type="button"
                      className="list-icon-btn list-icon-btn--danger"
                      onClick={() => removeDraft(item.tempId)}
                      aria-label="Quitar foto"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="modal-footer">
          <div className="modal-footer__row">
            <button type="button" className="btn btn--secondary" onClick={onClose}>
              Cancelar
            </button>
            <button
              type="button"
              className="btn btn--primary"
              style={{ flex: 1 }}
              disabled={drafts.length === 0 || Boolean(processingText)}
              onClick={handleSaveAll}
            >
              <Check size={18} />
              Guardar {drafts.length > 0 ? `(${drafts.length})` : ''} en catálogo
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
