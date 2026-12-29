# Novedades Marlene — Administrador Móvil de Catálogo y Generador de PDF

Aplicación web *mobile-first*, 100% client-side (sin backend) y lista para GitHub Pages, diseñada para administrar el inventario visual diario de **Novedades Marlene** (*"Venta de juguetes, cosméticos y novedades"*) y generar catálogos en PDF ligeros y profesionales para WhatsApp.

## Características principales

- **Control de existencias en 1 solo toque:** Cambia cualquier producto entre **Disponible** (`#10B981`) y **Agotado** (`#94A3B8`) con un solo toque; los productos agotados atenúan su foto y se excluyen automáticamente del PDF.
- **Almacenamiento local seguro en IndexedDB:** Productos, fotos comprimidas, logo personalizado y datos de contacto se guardan en `IndexedDB` (`idb-keyval`) — nunca en `localStorage` — sin perder datos al cerrar el navegador.
- **Compresión automática en el cliente (Canvas API):** Redimensiona cada foto a máximo `800px` en su lado mayor y la comprime a `image/jpeg` (calidad `0.72`) para mantener la app veloz y el PDF súper ligero.
- **Carga rápida por lote:** Selecciona múltiples fotos de tu galería a la vez para sacarlas del teléfono y agregarlas de golpe al catálogo.
- **Generador nativo de PDF con `jsPDF`:**
  - Portada con el degradado pastel galaxia y el logo oficial de Novedades Marlene.
  - Tarjetas redondeadas con fotos nítidas sin deformación ni cortes entre páginas.
  - Cuadrícula configurable de **2 columnas** (fotos grandes para celular) o **3 columnas** (compacto).
  - Agrupación opcional por categorías, precios destacados, notas cortas y pie de página con contacto de WhatsApp y numeración.
  - **Compartir directo por WhatsApp** usando Web Share API en celular (o descarga + WhatsApp Web en escritorio).
- **Respaldo y restauración (.json):** Exporta e importa todo tu catálogo con fotos y configuración para cambiar de teléfono sin perder nada.

## Desarrollo local

```bash
npm install
npm run dev
```

## Compilar para producción

```bash
npm run build
npm run preview
```

## Despliegue en GitHub Pages

El repositorio incluye [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) y `base: './'` en [`vite.config.ts`](vite.config.ts). Solo activa **Settings → Pages → Source: GitHub Actions** en tu repositorio de GitHub y cada push a `main` publicará automáticamente la app.