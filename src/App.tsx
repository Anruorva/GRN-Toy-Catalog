import {
  FileText,
  Images,
  PackageOpen,
  Plus,
  Sparkles,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BulkUploadModal } from './components/BulkUploadModal';
import { FilterBar, SortOption } from './components/FilterBar';
import { Header } from './components/Header';
import { PdfExportModal } from './components/PdfExportModal';
import { ProductCard } from './components/ProductCard';
import { ProductModal } from './components/ProductModal';
import { SettingsModal } from './components/SettingsModal';
import { Toast, ToastState } from './components/Toast';
import { buildInitialDemoProducts } from './lib/demoSeed';
import {
  estimateStorageBytes,
  loadPersistedState,
  markDbInitialized,
  saveProductsToDb,
  saveSettingsToDb,
} from './lib/storage';
import {
  AvailabilityFilter,
  DEFAULT_SETTINGS,
  Product,
  StoreSettings,
  ViewMode,
} from './types/catalog';

export function App() {
  const [products, setProducts] = useState<Product[]>([]);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);
  const [isLoading, setIsLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Todos');
  const [availabilityFilter, setAvailabilityFilter] =
    useState<AvailabilityFilter>('all');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [sortBy, setSortBy] = useState<SortOption>('newest');

  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);

  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback(
    (message: string, undo?: { label?: string; action: () => void }) => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      setToast({
        id: Date.now(),
        message,
        undoLabel: undo?.label,
        onUndo: undo?.action,
      });
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, undo ? 5200 : 2800);
    },
    []
  );

  // Hydrate strictly from IndexedDB; seed sample items once on first visit
  useEffect(() => {
    let active = true;

    const bootstrap = async () => {
      try {
        const persisted = await loadPersistedState();
        if (!active) return;

        setSettings(persisted.settings);

        if (!persisted.initialized && persisted.products.length === 0) {
          const demoProducts = await buildInitialDemoProducts();
          if (!active) return;
          setProducts(demoProducts);
          await saveProductsToDb(demoProducts);
          await markDbInitialized();
        } else {
          setProducts(persisted.products);
        }
      } catch {
        if (active) {
          showToast('No se pudo abrir la base de datos local.');
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    void bootstrap();
    return () => {
      active = false;
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, [showToast]);

  const persistProducts = useCallback(
    (updater: (prev: Product[]) => Product[]) => {
      setProducts((prev) => {
        const next = updater(prev);
        void saveProductsToDb(next);
        return next;
      });
    },
    []
  );

  const handleSaveSettings = useCallback(
    (nextSettings: StoreSettings) => {
      setSettings(nextSettings);
      void saveSettingsToDb(nextSettings);
      showToast('Configuración de la tienda guardada');
    },
    [showToast]
  );

  // 1-TAP stock toggle
  const handleToggleAvailability = useCallback(
    (productId: string) => {
      let toggledName = '';
      let nextState = true;

      persistProducts((prev) =>
        prev.map((item) => {
          if (item.id !== productId) return item;
          toggledName = item.name;
          nextState = !item.available;
          return { ...item, available: nextState, updatedAt: Date.now() };
        })
      );

      if (toggledName) {
        showToast(
          nextState
            ? `Disponible: ${toggledName}`
            : `Agotado: ${toggledName}`
        );
      }
    },
    [persistProducts, showToast]
  );

  const handleSaveProduct = useCallback(
    (saved: Product, newCategory?: string) => {
      const existed = products.some((p) => p.id === saved.id);
      persistProducts((prev) =>
        existed
          ? prev.map((item) => (item.id === saved.id ? saved : item))
          : [saved, ...prev]
      );

      if (newCategory) {
        setSettings((prev) => {
          if (prev.categories.includes(newCategory)) return prev;
          const next = { ...prev, categories: [...prev.categories, newCategory] };
          void saveSettingsToDb(next);
          return next;
        });
      }

      setIsProductModalOpen(false);
      setEditingProduct(null);
      showToast(existed ? 'Producto actualizado' : 'Producto agregado al catálogo');
    },
    [persistProducts, products, showToast]
  );

  const handleBulkImport = useCallback(
    (imported: Product[]) => {
      persistProducts((prev) => [...imported, ...prev]);
      setIsBulkModalOpen(false);
      showToast(
        `${imported.length} ${
          imported.length === 1 ? 'producto agregado' : 'productos agregados'
        } al catálogo`
      );
    },
    [persistProducts, showToast]
  );

  const handleDeleteProduct = useCallback(
    (target: Product) => {
      const previousIndex = products.findIndex((p) => p.id === target.id);
      persistProducts((prev) => prev.filter((item) => item.id !== target.id));
      setIsProductModalOpen(false);
      setEditingProduct(null);

      showToast(`Eliminado: ${target.name}`, {
        label: 'Deshacer',
        action: () => {
          persistProducts((prev) => {
            if (prev.some((item) => item.id === target.id)) return prev;
            const copy = [...prev];
            const insertAt =
              previousIndex >= 0 && previousIndex <= copy.length
                ? previousIndex
                : 0;
            copy.splice(insertAt, 0, target);
            return copy;
          });
        },
      });
    },
    [persistProducts, products, showToast]
  );

  const handleClearDemoProducts = useCallback(() => {
    persistProducts((prev) => prev.filter((p) => !p.isDemo));
    showToast('Productos de ejemplo eliminados. ¡Tu catálogo está listo!');
  }, [persistProducts, showToast]);

  const handleReloadDemoProducts = useCallback(async () => {
    const demo = await buildInitialDemoProducts();
    persistProducts((prev) => [...demo, ...prev]);
    showToast('Productos de ejemplo cargados');
  }, [persistProducts, showToast]);

  const handleRestoreBackup = useCallback(
    (restoredProducts: Product[], restoredSettings: StoreSettings) => {
      setProducts(restoredProducts);
      setSettings(restoredSettings);
      void saveProductsToDb(restoredProducts);
      void saveSettingsToDb(restoredSettings);
      showToast(`Respaldo restaurado (${restoredProducts.length} productos)`);
    },
    [showToast]
  );

  const availableCount = useMemo(
    () => products.filter((p) => p.available).length,
    [products]
  );
  const soldOutCount = products.length - availableCount;
  const hasDemoProducts = useMemo(
    () => products.some((p) => p.isDemo),
    [products]
  );

  const allCategories = useMemo(() => {
    const extras = products
      .map((p) => p.category)
      .filter((c) => c && !settings.categories.includes(c));
    return [...settings.categories, ...Array.from(new Set(extras))];
  }, [products, settings.categories]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of products) {
      counts[p.category] = (counts[p.category] ?? 0) + 1;
    }
    return counts;
  }, [products]);

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const filtered = products.filter((item) => {
      if (availabilityFilter === 'available' && !item.available) return false;
      if (availabilityFilter === 'soldout' && item.available) return false;
      if (selectedCategory !== 'Todos' && item.category !== selectedCategory) {
        return false;
      }
      if (query) {
        const haystack =
          `${item.name} ${item.category} ${item.description} ${item.code}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });

    const sorted = [...filtered];
    switch (sortBy) {
      case 'available-first':
        sorted.sort(
          (a, b) => Number(b.available) - Number(a.available) || b.createdAt - a.createdAt
        );
        break;
      case 'price-asc':
        sorted.sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
        break;
      case 'price-desc':
        sorted.sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
        break;
      case 'name-asc':
        sorted.sort((a, b) => a.name.localeCompare(b.name, 'es'));
        break;
      case 'newest':
      default:
        sorted.sort((a, b) => b.createdAt - a.createdAt);
        break;
    }

    return sorted;
  }, [products, availabilityFilter, selectedCategory, searchQuery, sortBy]);

  const hasSoldOutInView = useMemo(
    () => filteredProducts.some((p) => !p.available),
    [filteredProducts]
  );

  const handleMarkVisibleAvailable = useCallback(() => {
    const ids = new Set(filteredProducts.map((p) => p.id));
    persistProducts((prev) =>
      prev.map((item) =>
        ids.has(item.id) && !item.available
          ? { ...item, available: true, updatedAt: Date.now() }
          : item
      )
    );
    showToast('Todos los productos visibles marcados como disponibles');
  }, [filteredProducts, persistProducts, showToast]);

  const storageBytes = useMemo(
    () => estimateStorageBytes(products, settings),
    [products, settings]
  );

  if (isLoading) {
    return (
      <div className="loading-screen">
        <img
          src="./logo-marlene.png"
          alt="Novedades Marlene"
          className="loading-logo"
        />
        <h2>Cargando tu catálogo...</h2>
        <p style={{ margin: 0, color: 'var(--text-secondary)', fontWeight: 600 }}>
          Preparando tus fotos guardadas en el dispositivo
        </p>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <Header
        settings={settings}
        totalCount={products.length}
        availableCount={availableCount}
        soldOutCount={soldOutCount}
        availabilityFilter={availabilityFilter}
        onSelectAvailability={setAvailabilityFilter}
        onOpenBulkUpload={() => setIsBulkModalOpen(true)}
        onOpenSettings={() => setIsSettingsModalOpen(true)}
      />

      {hasDemoProducts && (
        <div className="app-container">
          <div className="demo-banner">
            <div className="demo-banner__text">
              <Sparkles size={18} className="demo-banner__icon" />
              <span>
                Catálogo de demostración listo para probar existencias en 1 toque y el PDF.
              </span>
            </div>
            <button
              type="button"
              className="demo-banner__btn"
              onClick={handleClearDemoProducts}
            >
              Limpiar ejemplos
            </button>
          </div>
        </div>
      )}

      <FilterBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        categories={allCategories}
        categoryCounts={categoryCounts}
        totalProducts={products.length}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
        viewMode={viewMode}
        onChangeViewMode={setViewMode}
        sortBy={sortBy}
        onChangeSortBy={setSortBy}
        filteredCount={filteredProducts.length}
        hasSoldOutInView={hasSoldOutInView}
        onMarkAllAvailable={handleMarkVisibleAvailable}
      />

      <main className="app-container catalog-main">
        {filteredProducts.length > 0 ? (
          <div
            className={`product-grid ${
              viewMode === 'list' ? 'product-grid--list' : ''
            }`}
          >
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                currencySymbol={settings.currencySymbol}
                viewMode={viewMode}
                onToggleAvailability={handleToggleAvailability}
                onEdit={(item) => {
                  setEditingProduct(item);
                  setIsProductModalOpen(true);
                }}
                onDelete={handleDeleteProduct}
              />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <div className="empty-state__icon">
              <PackageOpen size={30} />
            </div>
            <h2 className="empty-state__title">
              {products.length === 0
                ? 'Tu catálogo está listo para empezar'
                : 'No encontramos coincidencias'}
            </h2>
            <p className="empty-state__desc">
              {products.length === 0
                ? 'Agrega tus primeros productos o importa varias fotos de golpe desde tu galería.'
                : 'Prueba limpiando la búsqueda o cambiando la categoría o filtro de existencias.'}
            </p>
            <div className="empty-state__actions">
              {products.length === 0 ? (
                <>
                  <button
                    type="button"
                    className="btn btn--primary"
                    onClick={() => {
                      setEditingProduct(null);
                      setIsProductModalOpen(true);
                    }}
                  >
                    <Plus size={18} />
                    Agregar producto
                  </button>
                  <button
                    type="button"
                    className="btn btn--sky"
                    onClick={() => setIsBulkModalOpen(true)}
                  >
                    <Images size={18} />
                    Subir varias fotos
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="btn btn--secondary"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('Todos');
                    setAvailabilityFilter('all');
                  }}
                >
                  Mostrar todo el catálogo
                </button>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Sticky Thumb-Zone Bottom Dock */}
      <nav className="bottom-dock" aria-label="Acciones principales">
        <div className="bottom-dock__inner">
          <button
            id="btn-open-pdf-modal"
            type="button"
            className="pdf-galaxy-cta"
            disabled={products.length === 0}
            onClick={() => setIsPdfModalOpen(true)}
          >
            <FileText size={20} strokeWidth={2.3} />
            <span>Generar PDF</span>
            <span className="pdf-galaxy-cta__pill">
              {availableCount} disp.
            </span>
          </button>

          <button
            id="btn-add-product"
            type="button"
            className="add-fab-btn"
            onClick={() => {
              setEditingProduct(null);
              setIsProductModalOpen(true);
            }}
            aria-label="Agregar nuevo producto"
          >
            <Plus size={22} strokeWidth={2.6} />
            <span>Agregar</span>
          </button>
        </div>
      </nav>

      {/* Modals */}
      {isProductModalOpen && (
        <ProductModal
          product={editingProduct}
          categories={allCategories}
          currencySymbol={settings.currencySymbol}
          onSave={handleSaveProduct}
          onDelete={handleDeleteProduct}
          onClose={() => {
            setIsProductModalOpen(false);
            setEditingProduct(null);
          }}
        />
      )}

      {isBulkModalOpen && (
        <BulkUploadModal
          categories={allCategories}
          currencySymbol={settings.currencySymbol}
          onImportProducts={handleBulkImport}
          onClose={() => setIsBulkModalOpen(false)}
        />
      )}

      {isPdfModalOpen && (
        <PdfExportModal
          products={products}
          settings={settings}
          onClose={() => setIsPdfModalOpen(false)}
          onNotify={(msg) => showToast(msg)}
        />
      )}

      {isSettingsModalOpen && (
        <SettingsModal
          settings={settings}
          products={products}
          storageBytes={storageBytes}
          hasDemoProducts={hasDemoProducts}
          onSaveSettings={handleSaveSettings}
          onRestoreBackup={handleRestoreBackup}
          onClearDemoProducts={handleClearDemoProducts}
          onReloadDemoProducts={() => void handleReloadDemoProducts()}
          onClose={() => setIsSettingsModalOpen(false)}
        />
      )}

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}

export default App;
