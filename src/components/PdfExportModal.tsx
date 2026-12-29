import {
  CheckCircle2,
  Download,
  FileText,
  Grid2x2,
  Grid3x3,
  Loader2,
  Share2,
  Sparkles,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  formatBytes,
  formatSpanishDate,
  normalizeWhatsAppDigits,
} from '../lib/formatters';
import {
  estimatePdfPages,
  filterProductsForPdf,
  generateCatalogPdf,
  GeneratedPdfResult,
} from '../lib/pdfGenerator';
import { PdfOptions, Product, StoreSettings } from '../types/catalog';

interface PdfExportModalProps {
  products: Product[];
  settings: StoreSettings;
  onClose: () => void;
  onNotify: (message: string) => void;
}

export function PdfExportModal({
  products,
  settings,
  onClose,
  onNotify,
}: PdfExportModalProps) {
  const [options, setOptions] = useState<PdfOptions>({
    title: 'Catálogo Disponible',
    subtitle: formatSpanishDate(),
    onlyAvailable: true,
    selectedCategories: [],
    columns: 2,
    showPrices: true,
    showDescriptions: true,
    groupByCategory: true,
    includeFooterContact: true,
  });

  const [isGenerating, setIsGenerating] = useState(false);
  const [generated, setGenerated] = useState<GeneratedPdfResult | null>(null);
  const [error, setError] = useState('');

  const availableCategories = useMemo(() => {
    const used = new Set(products.map((p) => p.category));
    return settings.categories.filter((c) => used.has(c)).concat(
      [...used].filter((c) => !settings.categories.includes(c))
    );
  }, [products, settings.categories]);

  const matchingProducts = useMemo(
    () => filterProductsForPdf(products, options),
    [products, options]
  );

  const estimatedPages = useMemo(
    () => estimatePdfPages(products, options),
    [products, options]
  );

  const updateOption = <K extends keyof PdfOptions>(key: K, value: PdfOptions[K]) => {
    setOptions((prev) => ({ ...prev, [key]: value }));
    setGenerated(null);
    setError('');
  };

  const toggleCategory = (cat: string) => {
    setGenerated(null);
    setOptions((prev) => {
      const exists = prev.selectedCategories.includes(cat);
      const next = exists
        ? prev.selectedCategories.filter((c) => c !== cat)
        : [...prev.selectedCategories, cat];
      return { ...prev, selectedCategories: next };
    });
  };

  const handleGenerate = async () => {
    setError('');
    setIsGenerating(true);
    try {
      const result = await generateCatalogPdf(products, settings, options);
      setGenerated(result);
      onNotify(
        `PDF listo (${formatBytes(result.sizeBytes)} · ${result.pageCount} ${
          result.pageCount === 1 ? 'página' : 'páginas'
        })`
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo generar el catálogo en PDF.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const triggerDownload = (pdf: GeneratedPdfResult) => {
    const url = URL.createObjectURL(pdf.blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = pdf.filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleShareWhatsApp = async () => {
    if (!generated) return;

    const shareFile = new File([generated.blob], generated.filename, {
      type: 'application/pdf',
    });

    const shareText =
      settings.whatsappMessage.trim() ||
      `¡Hola! Te comparto el catálogo disponible de ${settings.storeName} (${options.subtitle}).`;

    // Native mobile Web Share API (shares the PDF file directly into WhatsApp on Android & iOS!)
    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function' &&
      typeof navigator.canShare === 'function' &&
      navigator.canShare({ files: [shareFile] })
    ) {
      try {
        await navigator.share({
          title: `${settings.storeName} — ${options.title}`,
          text: shareText,
          files: [shareFile],
        });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
      }
    }

    // Desktop fallback: download PDF first and open WhatsApp Web with pre-filled text
    triggerDownload(generated);
    const phoneDigits = normalizeWhatsAppDigits(settings.whatsappNumber);
    const waBase = phoneDigits ? `https://wa.me/${phoneDigits}` : 'https://wa.me/';
    const waUrl = `${waBase}?text=${encodeURIComponent(shareText)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
    onNotify('PDF descargado. Adjúntalo en la ventana de WhatsApp que se abrió.');
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdf-modal-title"
      onClick={onClose}
    >
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-handle" aria-hidden="true" />
        <div className="modal-header">
          <h2 id="pdf-modal-title" className="modal-title">
            <FileText size={20} color="#FF4F9A" />
            Generar Catálogo PDF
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
          {/* Live export summary */}
          <div className="pdf-summary-card">
            <div>
              <strong style={{ fontSize: '0.96rem', display: 'block' }}>
                {matchingProducts.length}{' '}
                {matchingProducts.length === 1
                  ? 'producto seleccionado'
                  : 'productos seleccionados'}
              </strong>
              <span className="field-hint">
                {matchingProducts.length > 0
                  ? `Aprox. ${estimatedPages} ${
                      estimatedPages === 1 ? 'página' : 'páginas'
                    } · Optimizado para WhatsApp`
                  : 'Activa al menos 1 producto para crear el catálogo'}
              </span>
            </div>
            <Sparkles size={22} color="#FF4F9A" />
          </div>

          {/* Ready state card with Download + WhatsApp Share */}
          {generated && (
            <div className="pdf-ready-card">
              <CheckCircle2 size={32} color="#10B981" />
              <div>
                <h3 style={{ fontSize: '1.05rem', marginBottom: 2 }}>
                  ¡Tu catálogo PDF está listo!
                </h3>
                <span className="field-hint">
                  {generated.filename} · <strong>{formatBytes(generated.sizeBytes)}</strong> ·{' '}
                  {generated.pageCount}{' '}
                  {generated.pageCount === 1 ? 'página' : 'páginas'}
                </span>
              </div>

              <div className="modal-footer__row" style={{ width: '100%', marginTop: 4 }}>
                <button
                  id="btn-download-pdf"
                  type="button"
                  className="btn btn--secondary"
                  style={{ flex: 1 }}
                  onClick={() => triggerDownload(generated)}
                >
                  <Download size={18} />
                  Descargar PDF
                </button>
                <button
                  id="btn-share-whatsapp"
                  type="button"
                  className="btn btn--whatsapp"
                  style={{ flex: 1 }}
                  onClick={() => void handleShareWhatsApp()}
                >
                  <Share2 size={18} />
                  WhatsApp
                </button>
              </div>
            </div>
          )}

          {/* Catalog Title & Date */}
          <div className="field-row-2">
            <div className="field-group">
              <label htmlFor="pdf-title-input" className="field-label">
                Título de portada
              </label>
              <input
                id="pdf-title-input"
                type="text"
                className="text-input"
                value={options.title}
                onChange={(e) => updateOption('title', e.target.value)}
                maxLength={48}
              />
            </div>

            <div className="field-group">
              <label htmlFor="pdf-date-input" className="field-label">
                Fecha / Subtítulo
              </label>
              <input
                id="pdf-date-input"
                type="text"
                className="text-input"
                value={options.subtitle}
                onChange={(e) => updateOption('subtitle', e.target.value)}
                maxLength={40}
              />
            </div>
          </div>

          {/* Layout Columns Chooser */}
          <div className="field-group">
            <span className="field-label">Diseño de cuadrícula</span>
            <div className="layout-choice-grid">
              <button
                type="button"
                className={`layout-choice-card ${
                  options.columns === 2 ? 'layout-choice-card--active' : ''
                }`}
                onClick={() => updateOption('columns', 2)}
              >
                <Grid2x2 size={22} color="#FF4F9A" />
                <strong style={{ fontSize: '0.88rem' }}>2 columnas</strong>
                <span className="field-hint">Fotos grandes · Ideal celular</span>
              </button>

              <button
                type="button"
                className={`layout-choice-card ${
                  options.columns === 3 ? 'layout-choice-card--active' : ''
                }`}
                onClick={() => updateOption('columns', 3)}
              >
                <Grid3x3 size={22} color="#2EB5F7" />
                <strong style={{ fontSize: '0.88rem' }}>3 columnas</strong>
                <span className="field-hint">Más compacto · Menos hojas</span>
              </button>
            </div>
          </div>

          {/* Category Filter Chips */}
          {availableCategories.length > 1 && (
            <div className="field-group">
              <span className="field-label">
                Categorías a incluir
                <span className="field-hint">
                  {options.selectedCategories.length === 0 ? 'Todas' : 'Personalizado'}
                </span>
              </span>
              <div className="pill-grid">
                <button
                  type="button"
                  className={`select-pill ${
                    options.selectedCategories.length === 0 ? 'select-pill--active' : ''
                  }`}
                  onClick={() => updateOption('selectedCategories', [])}
                >
                  Todas
                </button>
                {availableCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={`select-pill ${
                      options.selectedCategories.includes(cat) ? 'select-pill--active' : ''
                    }`}
                    onClick={() => toggleCategory(cat)}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Export Toggles */}
          <div className="field-group">
            <button
              type="button"
              role="switch"
              aria-checked={options.onlyAvailable}
              className="toggle-row"
              onClick={() => updateOption('onlyAvailable', !options.onlyAvailable)}
            >
              <span className="toggle-row__info">
                <span className="toggle-row__title">Solo productos disponibles</span>
                <span className="toggle-row__sub">
                  Oculta automáticamente los marcados como Agotado
                </span>
              </span>
              <span
                className={`switch-pill ${options.onlyAvailable ? 'switch-pill--on' : ''}`}
              >
                <span className="switch-pill__knob" />
              </span>
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={options.showPrices}
              className="toggle-row"
              onClick={() => updateOption('showPrices', !options.showPrices)}
            >
              <span className="toggle-row__info">
                <span className="toggle-row__title">Mostrar precios</span>
                <span className="toggle-row__sub">Etiqueta rosa con precio en cada tarjeta</span>
              </span>
              <span className={`switch-pill ${options.showPrices ? 'switch-pill--on' : ''}`}>
                <span className="switch-pill__knob" />
              </span>
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={options.groupByCategory}
              className="toggle-row"
              onClick={() => updateOption('groupByCategory', !options.groupByCategory)}
            >
              <span className="toggle-row__info">
                <span className="toggle-row__title">Agrupar por categoría</span>
                <span className="toggle-row__sub">
                  Separa Juguetes, Cosméticos y Novedades con encabezados
                </span>
              </span>
              <span
                className={`switch-pill ${options.groupByCategory ? 'switch-pill--on' : ''}`}
              >
                <span className="switch-pill__knob" />
              </span>
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={options.showDescriptions}
              className="toggle-row"
              onClick={() => updateOption('showDescriptions', !options.showDescriptions)}
            >
              <span className="toggle-row__info">
                <span className="toggle-row__title">Mostrar notas cortas</span>
                <span className="toggle-row__sub">
                  Incluye detalles adicionales debajo del nombre
                </span>
              </span>
              <span
                className={`switch-pill ${options.showDescriptions ? 'switch-pill--on' : ''}`}
              >
                <span className="switch-pill__knob" />
              </span>
            </button>
          </div>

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
          <button
            id="btn-generate-pdf-submit"
            type="button"
            className="pdf-galaxy-cta"
            style={{ width: '100%' }}
            disabled={isGenerating || matchingProducts.length === 0}
            onClick={() => void handleGenerate()}
          >
            {isGenerating ? (
              <>
                <Loader2 size={20} className="spinner" />
                Armando catálogo PDF...
              </>
            ) : (
              <>
                <Sparkles size={19} />
                {generated ? 'Regenerar Catálogo PDF' : 'Crear Catálogo PDF ahora'}
                <span className="pdf-galaxy-cta__pill">{matchingProducts.length}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
