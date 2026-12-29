import { CheckCheck, LayoutGrid, List, Search, X } from 'lucide-react';
import { ViewMode } from '../types/catalog';

export type SortOption = 'newest' | 'available-first' | 'price-asc' | 'price-desc' | 'name-asc';

interface FilterBarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  categories: string[];
  categoryCounts: Record<string, number>;
  totalProducts: number;
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
  viewMode: ViewMode;
  onChangeViewMode: (mode: ViewMode) => void;
  sortBy: SortOption;
  onChangeSortBy: (sort: SortOption) => void;
  filteredCount: number;
  hasSoldOutInView: boolean;
  onMarkAllAvailable: () => void;
}

export function FilterBar({
  searchQuery,
  onSearchChange,
  categories,
  categoryCounts,
  totalProducts,
  selectedCategory,
  onSelectCategory,
  viewMode,
  onChangeViewMode,
  sortBy,
  onChangeSortBy,
  filteredCount,
  hasSoldOutInView,
  onMarkAllAvailable,
}: FilterBarProps) {
  return (
    <section className="controls-section" aria-label="Búsqueda y filtros">
      <div className="app-container controls-stack">
        <div className="search-row">
          <div className="search-box">
            <Search size={18} className="search-box__icon" aria-hidden="true" />
            <input
              id="input-search-catalog"
              type="search"
              className="search-box__input"
              placeholder="Buscar producto, categoría o clave..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              aria-label="Buscar productos"
            />
            {searchQuery && (
              <button
                type="button"
                className="search-box__clear"
                onClick={() => onSearchChange('')}
                aria-label="Limpiar búsqueda"
              >
                <X size={16} />
              </button>
            )}
          </div>

          <div className="view-toggle" role="group" aria-label="Tipo de vista">
            <button
              id="btn-view-grid"
              type="button"
              className={`view-toggle__btn ${viewMode === 'grid' ? 'view-toggle__btn--active' : ''}`}
              onClick={() => onChangeViewMode('grid')}
              aria-label="Vista en cuadrícula"
              title="Vista en cuadrícula"
            >
              <LayoutGrid size={18} />
            </button>
            <button
              id="btn-view-list"
              type="button"
              className={`view-toggle__btn ${viewMode === 'list' ? 'view-toggle__btn--active' : ''}`}
              onClick={() => onChangeViewMode('list')}
              aria-label="Vista en lista"
              title="Vista en lista"
            >
              <List size={18} />
            </button>
          </div>
        </div>

        {/* Category horizontal chips */}
        <div className="chips-scroller" role="tablist" aria-label="Categorías">
          <button
            type="button"
            role="tab"
            aria-selected={selectedCategory === 'Todos'}
            className={`cat-chip ${selectedCategory === 'Todos' ? 'cat-chip--active' : ''}`}
            onClick={() => onSelectCategory('Todos')}
          >
            Todos
            <span className="cat-chip__count">{totalProducts}</span>
          </button>

          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={selectedCategory === cat}
              className={`cat-chip ${selectedCategory === cat ? 'cat-chip--active' : ''}`}
              onClick={() => onSelectCategory(cat)}
            >
              {cat}
              <span className="cat-chip__count">{categoryCounts[cat] ?? 0}</span>
            </button>
          ))}
        </div>

        <div className="subfilter-row">
          <span className="results-meta">
            Mostrando {filteredCount} {filteredCount === 1 ? 'producto' : 'productos'}
          </span>

          <div className="subfilter-actions">
            {hasSoldOutInView && (
              <button
                type="button"
                className="quick-text-btn"
                onClick={onMarkAllAvailable}
                title="Activar todos los productos visibles como disponibles"
              >
                <CheckCheck size={15} />
                Activar todos
              </button>
            )}

            <select
              id="select-sort-order"
              className="sort-select"
              value={sortBy}
              onChange={(e) => onChangeSortBy(e.target.value as SortOption)}
              aria-label="Ordenar productos"
            >
              <option value="newest">Más recientes</option>
              <option value="available-first">Disponibles primero</option>
              <option value="price-asc">Precio: menor a mayor</option>
              <option value="price-desc">Precio: mayor a menor</option>
              <option value="name-asc">Nombre A–Z</option>
            </select>
          </div>
        </div>
      </div>
    </section>
  );
}
