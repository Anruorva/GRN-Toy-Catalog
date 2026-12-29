import { CheckCircle2, Pencil, Trash2, XCircle } from 'lucide-react';
import { formatPrice } from '../lib/formatters';
import { Product, ViewMode } from '../types/catalog';

interface ProductCardProps {
  product: Product;
  currencySymbol: string;
  viewMode: ViewMode;
  onToggleAvailability: (id: string) => void;
  onEdit: (product: Product) => void;
  onDelete: (product: Product) => void;
}

export function ProductCard({
  product,
  currencySymbol,
  viewMode,
  onToggleAvailability,
  onEdit,
  onDelete,
}: ProductCardProps) {
  const isList = viewMode === 'list';

  return (
    <article
      className={`product-card ${!product.available ? 'product-card--soldout' : ''} ${
        isList ? 'product-card--list' : ''
      }`}
    >
      <div
        className="product-card__media"
        onClick={() => onEdit(product)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onEdit(product);
          }
        }}
        aria-label={`Editar ${product.name}`}
      >
        <img
          src={product.imageDataUrl}
          alt={product.name}
          className="product-card__img"
          loading="lazy"
        />

        {!isList && (
          <div className="product-card__badges">
            <span className="badge-category">{product.category}</span>
            <div className="card-menu-actions" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                className="card-mini-btn"
                onClick={() => onEdit(product)}
                aria-label={`Editar ${product.name}`}
                title="Editar producto"
              >
                <Pencil size={15} />
              </button>
              <button
                type="button"
                className="card-mini-btn"
                onClick={() => onDelete(product)}
                aria-label={`Eliminar ${product.name}`}
                title="Eliminar producto"
              >
                <Trash2 size={15} />
              </button>
            </div>
          </div>
        )}

        {!product.available && <span className="soldout-ribbon">Agotado</span>}
      </div>

      <div className="product-card__body">
        <div className="product-card__top-meta">
          <span className="product-card__price">
            {formatPrice(product.price, currencySymbol)}
          </span>
          {product.code ? (
            <span className="product-card__code">{product.code}</span>
          ) : isList ? (
            <span className="product-card__code">{product.category}</span>
          ) : null}
        </div>

        <h3
          className="product-card__name"
          onClick={() => onEdit(product)}
          title={product.name}
        >
          {product.name}
        </h3>

        {product.description && (
          <p className="product-card__desc">{product.description}</p>
        )}

        <div className="product-card__footer">
          {/* 1-TAP AVAILABILITY SWITCH (min-height 44px) */}
          <button
            type="button"
            role="switch"
            aria-checked={product.available}
            className={`stock-toggle-btn ${
              product.available
                ? 'stock-toggle-btn--available'
                : 'stock-toggle-btn--soldout'
            }`}
            onClick={() => onToggleAvailability(product.id)}
            aria-label={
              product.available
                ? `Marcar ${product.name} como agotado`
                : `Marcar ${product.name} como disponible`
            }
          >
            <span className="stock-toggle__left">
              {product.available ? (
                <CheckCircle2 size={16} strokeWidth={2.4} />
              ) : (
                <XCircle size={16} strokeWidth={2.4} />
              )}
              <span>{product.available ? 'Disponible' : 'Agotado'}</span>
            </span>

            <span className="stock-switch-track" aria-hidden="true">
              <span className="stock-switch-thumb" />
            </span>
          </button>

          {isList && (
            <div className="product-card__list-actions">
              <button
                type="button"
                className="list-icon-btn"
                onClick={() => onEdit(product)}
                aria-label={`Editar ${product.name}`}
              >
                <Pencil size={16} />
              </button>
              <button
                type="button"
                className="list-icon-btn list-icon-btn--danger"
                onClick={() => onDelete(product)}
                aria-label={`Eliminar ${product.name}`}
              >
                <Trash2 size={16} />
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
