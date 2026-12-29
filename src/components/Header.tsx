import { Images, Settings, Sparkles } from 'lucide-react';
import { AvailabilityFilter, StoreSettings } from '../types/catalog';

interface HeaderProps {
  settings: StoreSettings;
  totalCount: number;
  availableCount: number;
  soldOutCount: number;
  availabilityFilter: AvailabilityFilter;
  onSelectAvailability: (filter: AvailabilityFilter) => void;
  onOpenBulkUpload: () => void;
  onOpenSettings: () => void;
}

export function Header({
  settings,
  totalCount,
  availableCount,
  soldOutCount,
  availabilityFilter,
  onSelectAvailability,
  onOpenBulkUpload,
  onOpenSettings,
}: HeaderProps) {
  const logoSrc = settings.logoDataUrl || './logo-marlene.png';

  return (
    <header className="hero-header">
      <div className="app-container hero-header__inner">
        <div className="hero-header__top">
          <div className="brand-lockup">
            <div className="brand-logo-wrap">
              <img
                src={logoSrc}
                alt={`Logo oficial de ${settings.storeName}`}
                className="brand-logo-img"
              />
              <span className="brand-sparkle-dot" aria-hidden="true">
                <Sparkles size={13} strokeWidth={2.5} />
              </span>
            </div>

            <div className="brand-text">
              <h1 className="brand-title">{settings.storeName}</h1>
              <p className="brand-tagline">{settings.tagline}</p>
            </div>
          </div>

          <div className="header-actions">
            <button
              id="btn-open-bulk-upload"
              type="button"
              className="icon-glass-btn"
              onClick={onOpenBulkUpload}
              title="Subir varias fotos a la vez"
              aria-label="Subir varias fotos a la vez"
            >
              <Images size={19} />
              <span className="icon-glass-btn__label">Lote</span>
            </button>

            <button
              id="btn-open-settings"
              type="button"
              className="icon-glass-btn"
              onClick={onOpenSettings}
              title="Configuración de tienda y respaldo"
              aria-label="Configuración de tienda y respaldo"
            >
              <Settings size={19} />
              <span className="icon-glass-btn__label">Ajustes</span>
            </button>
          </div>
        </div>

        {/* Interactive 3-stat quick summary bar */}
        <div className="stats-strip" role="group" aria-label="Resumen rápido de existencias">
          <button
            id="stat-filter-all"
            type="button"
            className={`stat-pill ${availabilityFilter === 'all' ? 'stat-pill--active' : ''}`}
            onClick={() => onSelectAvailability('all')}
          >
            <span className="stat-pill__value">
              <span className="stat-pill__dot stat-pill__dot--pink" />
              {totalCount}
            </span>
            <span className="stat-pill__label">En catálogo</span>
          </button>

          <button
            id="stat-filter-available"
            type="button"
            className={`stat-pill ${availabilityFilter === 'available' ? 'stat-pill--active' : ''}`}
            onClick={() => onSelectAvailability('available')}
          >
            <span className="stat-pill__value">
              <span className="stat-pill__dot stat-pill__dot--green" />
              {availableCount}
            </span>
            <span className="stat-pill__label">Disponibles</span>
          </button>

          <button
            id="stat-filter-soldout"
            type="button"
            className={`stat-pill ${availabilityFilter === 'soldout' ? 'stat-pill--active' : ''}`}
            onClick={() => onSelectAvailability('soldout')}
          >
            <span className="stat-pill__value">
              <span className="stat-pill__dot stat-pill__dot--slate" />
              {soldOutCount}
            </span>
            <span className="stat-pill__label">Agotados</span>
          </button>
        </div>
      </div>
    </header>
  );
}
