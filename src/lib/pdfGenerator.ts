import { jsPDF } from 'jspdf';
import { PdfOptions, Product, StoreSettings } from '../types/catalog';
import { formatFileDate, formatPrice } from './formatters';

export interface GeneratedPdfResult {
  blob: Blob;
  filename: string;
  pageCount: number;
  productCount: number;
  sizeBytes: number;
}

// Brand colors matching Novedades Marlene visual identity
const COLORS = {
  bg: [255, 247, 252] as const, // #FFF7FC
  card: [255, 255, 255] as const, // #FFFFFF
  cardBorder: [242, 228, 245] as const, // #F2E4F5
  imageBg: [255, 249, 253] as const, // #FFF9FD
  pink: [255, 79, 154] as const, // #FF4F9A
  pinkSoft: [255, 232, 243] as const,
  sky: [46, 181, 247] as const, // #2EB5F7
  skySoft: [232, 247, 255] as const,
  navy: [27, 29, 59] as const, // #1B1D3B
  muted: [100, 104, 138] as const, // #64688A
  green: [16, 185, 129] as const, // #10B981
  greenSoft: [226, 250, 240] as const,
  slate: [148, 163, 184] as const, // #94A3B8
  slateSoft: [241, 245, 249] as const,
  white: [255, 255, 255] as const,
};

/**
 * Strips non-Latin-1 symbols (such as color emojis) that jsPDF built-in fonts cannot
 * encode, while preserving all Spanish accents, ñ, ü, ¡, ¿, punctuation, and currency.
 */
function sanitizePdfText(value: string): string {
  return value
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Renders the brand pastel cloud/galaxy gradient banner onto an offscreen canvas so
 * jsPDF can embed a rich, smooth gradient header without banding.
 */
function renderGradientBannerDataUrl(
  widthPx: number,
  heightPx: number,
  withSparkles: boolean
): string {
  const canvas = document.createElement('canvas');
  canvas.width = widthPx;
  canvas.height = heightPx;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Exact 135deg pastel galaxy gradient from brand guidelines
  const grad = ctx.createLinearGradient(0, 0, widthPx, heightPx);
  grad.addColorStop(0, '#FF8AC4');
  grad.addColorStop(0.4, '#6FD6FF');
  grad.addColorStop(0.75, '#C8A2FF');
  grad.addColorStop(1, '#FFE680');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, widthPx, heightPx);

  // Subtle pastel cloud glow orbs for depth
  const orbs = [
    { x: widthPx * 0.14, y: heightPx * 0.25, r: heightPx * 0.7, color: 'rgba(255,255,255,0.22)' },
    { x: widthPx * 0.55, y: heightPx * 0.85, r: heightPx * 0.65, color: 'rgba(255,255,255,0.18)' },
    { x: widthPx * 0.88, y: heightPx * 0.22, r: heightPx * 0.55, color: 'rgba(255,255,255,0.24)' },
  ];

  for (const orb of orbs) {
    const radial = ctx.createRadialGradient(orb.x, orb.y, 0, orb.x, orb.y, orb.r);
    radial.addColorStop(0, orb.color);
    radial.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = radial;
    ctx.fillRect(0, 0, widthPx, heightPx);
  }

  // Discreet 4-point sparkle stars matching Novedades Marlene logo
  if (withSparkles) {
    const stars = [
      { x: widthPx * 0.84, y: heightPx * 0.28, size: heightPx * 0.1 },
      { x: widthPx * 0.91, y: heightPx * 0.68, size: heightPx * 0.07 },
      { x: widthPx * 0.78, y: heightPx * 0.74, size: heightPx * 0.055 },
      { x: widthPx * 0.28, y: heightPx * 0.22, size: heightPx * 0.06 },
      { x: widthPx * 0.95, y: heightPx * 0.24, size: heightPx * 0.05 },
    ];

    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    for (const s of stars) {
      ctx.beginPath();
      ctx.moveTo(s.x, s.y - s.size);
      ctx.quadraticCurveTo(s.x, s.y, s.x + s.size, s.y);
      ctx.quadraticCurveTo(s.x, s.y, s.x, s.y + s.size);
      ctx.quadraticCurveTo(s.x, s.y, s.x - s.size, s.y);
      ctx.quadraticCurveTo(s.x, s.y, s.x, s.y - s.size);
      ctx.closePath();
      ctx.fill();
    }
  }

  return canvas.toDataURL('image/jpeg', 0.86);
}

/**
 * Loads the store logo (custom Data URL or default bundled official logo) and draws it
 * inside a clean circular white-framed badge for the PDF cover header.
 */
async function renderCircularLogoDataUrl(logoSource: string): Promise<string | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const size = 256;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(null);
        return;
      }

      const cx = size / 2;
      const cy = size / 2;
      const outerR = size / 2 - 4;
      const innerR = outerR - 10;

      // White circular badge frame
      ctx.beginPath();
      ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();

      // Clip inside inner circle and cover-crop the logo
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
      ctx.clip();

      const scale = Math.max((innerR * 2) / img.naturalWidth, (innerR * 2) / img.naturalHeight);
      const drawW = img.naturalWidth * scale;
      const drawH = img.naturalHeight * scale;
      ctx.drawImage(img, cx - drawW / 2, cy - drawH / 2, drawW, drawH);
      ctx.restore();

      // Crisp navy hairline accent ring
      ctx.beginPath();
      ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(27, 29, 59, 0.18)';
      ctx.lineWidth = 4;
      ctx.stroke();

      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => resolve(null);
    img.src = logoSource;
  });
}

/**
 * Truncates text cleanly into at most `maxLines` using jsPDF metrics.
 */
function fitTextLines(
  doc: jsPDF,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const clean = sanitizePdfText(text);
  if (!clean) return [];
  const lines = doc.splitTextToSize(clean, maxWidth) as string[];
  if (lines.length <= maxLines) return lines;

  const trimmed = lines.slice(0, maxLines);
  const last = trimmed[maxLines - 1];
  trimmed[maxLines - 1] =
    last.length > 3 ? `${last.slice(0, Math.max(1, last.length - 2)).trimEnd()}...` : `${last}...`;
  return trimmed;
}

/**
 * Filters and orders products according to PDF export preferences.
 */
export function filterProductsForPdf(
  products: Product[],
  options: PdfOptions
): Product[] {
  return products.filter((p) => {
    if (options.onlyAvailable && !p.available) return false;
    if (
      options.selectedCategories.length > 0 &&
      !options.selectedCategories.includes(p.category)
    ) {
      return false;
    }
    return true;
  });
}

/**
 * Estimates total PDF pages for the live preview indicator in the PDF modal.
 */
export function estimatePdfPages(
  products: Product[],
  options: PdfOptions
): number {
  const filtered = filterProductsForPdf(products, options);
  if (filtered.length === 0) return 0;

  const perPageFirst = options.columns === 2 ? 4 : 6;
  const perPageNext = options.columns === 2 ? 4 : 9;

  if (filtered.length <= perPageFirst) return 1;
  const remaining = filtered.length - perPageFirst;
  return 1 + Math.ceil(remaining / perPageNext);
}

/**
 * Generates a lightweight, high-legibility native-layout PDF catalog ready for WhatsApp.
 */
export async function generateCatalogPdf(
  allProducts: Product[],
  settings: StoreSettings,
  options: PdfOptions
): Promise<GeneratedPdfResult> {
  const products = filterProductsForPdf(allProducts, options);
  if (products.length === 0) {
    throw new Error('No hay productos seleccionados para incluir en el catálogo.');
  }

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'letter',
    compress: true,
  });

  const pageW = doc.internal.pageSize.getWidth(); // 215.9mm
  const pageH = doc.internal.pageSize.getHeight(); // 279.4mm
  const marginX = 12;
  const contentW = pageW - marginX * 2; // 191.9mm
  const footerLineY = pageH - 16; // 263.4mm
  const maxContentY = footerLineY - 5; // 258.4mm

  const heroBannerImg = renderGradientBannerDataUrl(1200, 260, true);
  const miniBannerImg = renderGradientBannerDataUrl(1200, 90, false);
  const logoBadgeImg = await renderCircularLogoDataUrl(
    settings.logoDataUrl || './logo-marlene.png'
  );

  const storeName = sanitizePdfText(settings.storeName || 'Novedades Marlene');
  const tagline = sanitizePdfText(
    settings.tagline || 'Venta de juguetes, cosméticos y novedades'
  );
  const catalogTitle = sanitizePdfText(options.title || 'Catálogo Disponible');
  const catalogSubtitle = sanitizePdfText(options.subtitle || '');

  const paintPageBackground = () => {
    doc.setFillColor(...COLORS.bg);
    doc.rect(0, 0, pageW, pageH, 'F');
  };

  const drawHeroHeader = (): number => {
    const bannerX = marginX;
    const bannerY = 10;
    const bannerW = contentW;
    const bannerH = 38;

    // Gradient background banner
    if (heroBannerImg) {
      doc.addImage(heroBannerImg, 'JPEG', bannerX, bannerY, bannerW, bannerH, undefined, 'FAST');
    } else {
      doc.setFillColor(...COLORS.pink);
      doc.roundedRect(bannerX, bannerY, bannerW, bannerH, 5, 5, 'F');
    }

    // Subtle crisp frame around banner
    doc.setDrawColor(255, 255, 255);
    doc.setLineWidth(0.7);
    doc.roundedRect(bannerX, bannerY, bannerW, bannerH, 4, 4, 'S');

    // Circular official logo badge
    let textStartX = bannerX + 8;
    if (logoBadgeImg) {
      const logoSize = 28;
      const logoX = bannerX + 6;
      const logoY = bannerY + (bannerH - logoSize) / 2;
      doc.addImage(logoBadgeImg, 'PNG', logoX, logoY, logoSize, logoSize, undefined, 'FAST');
      textStartX = logoX + logoSize + 6;
    }

    // Store title with subtle white readability backing pill
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(19);
    doc.setTextColor(...COLORS.navy);
    doc.text(storeName, textStartX, bannerY + 13.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(...COLORS.navy);
    doc.text(tagline, textStartX, bannerY + 19.5);

    // Date / catalog title white pill inside banner
    const pillText = catalogSubtitle
      ? `${catalogTitle}  ·  ${catalogSubtitle}`
      : catalogTitle;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    const pillTextW = doc.getTextWidth(pillText);
    const pillW = Math.min(bannerX + bannerW - textStartX - 6, pillTextW + 8);
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(textStartX, bannerY + 23.5, pillW, 7.5, 3.5, 3.5, 'F');
    doc.setTextColor(...COLORS.pink);
    doc.text(pillText, textStartX + 4, bannerY + 28.5);

    // Product count badge on top-right
    const countLabel = `${products.length} ${products.length === 1 ? 'producto' : 'productos'}`;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    const countW = doc.getTextWidth(countLabel) + 8;
    const countX = bannerX + bannerW - countW - 5;
    doc.setFillColor(...COLORS.navy);
    doc.roundedRect(countX, bannerY + 6, countW, 7, 3.5, 3.5, 'F');
    doc.setTextColor(...COLORS.white);
    doc.text(countLabel, countX + 4, bannerY + 10.7);

    return bannerY + bannerH + 6;
  };

  const drawContinuationHeader = (): number => {
    const barY = 10;
    const barH = 12;

    if (miniBannerImg) {
      doc.addImage(miniBannerImg, 'JPEG', marginX, barY, contentW, barH, undefined, 'FAST');
    } else {
      doc.setFillColor(...COLORS.pink);
      doc.roundedRect(marginX, barY, contentW, barH, 3, 3, 'F');
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(...COLORS.navy);
    doc.text(storeName, marginX + 5, barY + 7.7);

    if (catalogSubtitle) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      const dateW = doc.getTextWidth(catalogSubtitle) + 7;
      const dateX = marginX + contentW - dateW - 4;
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(dateX, barY + 2.5, dateW, 7, 3, 3, 'F');
      doc.setTextColor(...COLORS.pink);
      doc.text(catalogSubtitle, dateX + 3.5, barY + 7.2);
    }

    return barY + barH + 6;
  };

  // Start page 1
  paintPageBackground();
  let cursorY = drawHeroHeader();

  const startNewPage = (): number => {
    doc.addPage();
    paintPageBackground();
    return drawContinuationHeader();
  };

  const cols = options.columns;
  const colGap = cols === 2 ? 7 : 5;
  const rowGap = cols === 2 ? 6 : 5;
  const cardW = (contentW - colGap * (cols - 1)) / cols;
  const cardH = cols === 2 ? 95 : 72;

  const drawProductCard = (product: Product, x: number, y: number) => {
    // Card container
    doc.setFillColor(...COLORS.card);
    doc.setDrawColor(...COLORS.cardBorder);
    doc.setLineWidth(0.45);
    doc.roundedRect(x, y, cardW, cardH, 4, 4, 'FD');

    const pad = cols === 2 ? 3.5 : 2.8;
    const innerW = cardW - pad * 2;
    const imgBoxH = cols === 2 ? 56 : 39;
    const imgBoxX = x + pad;
    const imgBoxY = y + pad;

    // Soft image frame background
    doc.setFillColor(...COLORS.imageBg);
    doc.roundedRect(imgBoxX, imgBoxY, innerW, imgBoxH, 3, 3, 'F');

    // Aspect-ratio-preserved product photo centered in frame
    if (product.imageDataUrl) {
      const natW = product.imageWidth || 800;
      const natH = product.imageHeight || 800;
      const scale = Math.min((innerW - 1.5) / natW, (imgBoxH - 1.5) / natH);
      const drawW = natW * scale;
      const drawH = natH * scale;
      const drawX = imgBoxX + (innerW - drawW) / 2;
      const drawY = imgBoxY + (imgBoxH - drawH) / 2;

      const format = product.imageDataUrl.startsWith('data:image/png') ? 'PNG' : 'JPEG';
      try {
        doc.addImage(
          product.imageDataUrl,
          format,
          drawX,
          drawY,
          drawW,
          drawH,
          undefined,
          'FAST'
        );
      } catch {
        // Skip broken image gracefully without crashing export
      }
    }

    // Category pill on top-left of image frame
    const catLabel = sanitizePdfText(product.category || 'Novedades');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(cols === 2 ? 7 : 6.2);
    const catW = Math.min(innerW - 4, doc.getTextWidth(catLabel) + 5);
    doc.setFillColor(...COLORS.skySoft);
    doc.roundedRect(imgBoxX + 1.8, imgBoxY + 1.8, catW, cols === 2 ? 5.2 : 4.5, 2.2, 2.2, 'F');
    doc.setTextColor(...COLORS.navy);
    doc.text(catLabel, imgBoxX + 4.2, imgBoxY + (cols === 2 ? 5.3 : 4.8));

    // Optional Sold Out badge if admin chose to include unavailable products
    if (!product.available) {
      const soldLabel = 'AGOTADO';
      const soldW = doc.getTextWidth(soldLabel) + 5;
      doc.setFillColor(...COLORS.slate);
      doc.roundedRect(
        imgBoxX + innerW - soldW - 1.8,
        imgBoxY + 1.8,
        soldW,
        cols === 2 ? 5.2 : 4.5,
        2.2,
        2.2,
        'F'
      );
      doc.setTextColor(...COLORS.white);
      doc.text(
        soldLabel,
        imgBoxX + innerW - soldW + 0.7,
        imgBoxY + (cols === 2 ? 5.3 : 4.8)
      );
    }

    // Product title
    let textY = imgBoxY + imgBoxH + (cols === 2 ? 5.2 : 4.3);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(cols === 2 ? 10 : 8.2);
    doc.setTextColor(...COLORS.navy);
    const titleLines = fitTextLines(doc, product.name, innerW, 2);
    const titleLineH = cols === 2 ? 4.2 : 3.4;
    for (const line of titleLines) {
      doc.text(line, imgBoxX, textY);
      textY += titleLineH;
    }

    // Optional description
    if (options.showDescriptions && product.description.trim()) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(cols === 2 ? 7.6 : 6.4);
      doc.setTextColor(...COLORS.muted);
      const maxDescLines = titleLines.length > 1 ? 1 : 2;
      const descLines = fitTextLines(doc, product.description, innerW, maxDescLines);
      const descLineH = cols === 2 ? 3.5 : 2.9;
      textY += 0.5;
      for (const line of descLines) {
        doc.text(line, imgBoxX, textY);
        textY += descLineH;
      }
    }

    // Bottom price & status row pinned to bottom of card
    const bottomRowY = y + cardH - (cols === 2 ? 10.2 : 8.4);
    const pillH = cols === 2 ? 7 : 5.8;

    if (options.showPrices) {
      const priceLabel = sanitizePdfText(
        formatPrice(product.price, settings.currencySymbol || '$')
      );
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(cols === 2 ? 10.5 : 8.5);
      const priceW = Math.min(innerW * 0.65, doc.getTextWidth(priceLabel) + 7);
      const priceColor: readonly [number, number, number] = product.available
        ? COLORS.pink
        : COLORS.slate;
      doc.setFillColor(priceColor[0], priceColor[1], priceColor[2]);
      doc.roundedRect(imgBoxX, bottomRowY, priceW, pillH, 3, 3, 'F');
      doc.setTextColor(...COLORS.white);
      doc.text(priceLabel, imgBoxX + 3.5, bottomRowY + (cols === 2 ? 4.8 : 4.1));
    }

    // Availability pill or SKU code on bottom-right
    const rightLabel = product.code.trim()
      ? sanitizePdfText(product.code.trim())
      : product.available
        ? 'Disponible'
        : 'Agotado';

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(cols === 2 ? 7.2 : 6.2);
    const rightW = doc.getTextWidth(rightLabel) + 5;
    const rightX = imgBoxX + innerW - rightW;

    if (product.code.trim()) {
      doc.setFillColor(...COLORS.pinkSoft);
      doc.roundedRect(rightX, bottomRowY + 0.6, rightW, pillH - 1.2, 2.5, 2.5, 'F');
      doc.setTextColor(...COLORS.navy);
    } else if (product.available) {
      doc.setFillColor(...COLORS.greenSoft);
      doc.roundedRect(rightX, bottomRowY + 0.6, rightW, pillH - 1.2, 2.5, 2.5, 'F');
      doc.setTextColor(...COLORS.green);
    } else {
      doc.setFillColor(...COLORS.slateSoft);
      doc.roundedRect(rightX, bottomRowY + 0.6, rightW, pillH - 1.2, 2.5, 2.5, 'F');
      doc.setTextColor(...COLORS.slate);
    }
    doc.text(rightLabel, rightX + 2.5, bottomRowY + (cols === 2 ? 4.5 : 3.9));
  };

  // Group items either by category or as a single flat list
  const groups: Array<{ title: string | null; items: Product[] }> = [];
  if (options.groupByCategory) {
    const byCat = new Map<string, Product[]>();
    for (const item of products) {
      const cat = item.category || 'Novedades';
      const list = byCat.get(cat) ?? [];
      list.push(item);
      byCat.set(cat, list);
    }
    // Preserve category order from settings first, then any extra categories
    const orderedCats = [
      ...settings.categories.filter((c) => byCat.has(c)),
      ...[...byCat.keys()].filter((c) => !settings.categories.includes(c)),
    ];
    for (const cat of orderedCats) {
      const items = byCat.get(cat);
      if (items && items.length > 0) {
        groups.push({ title: cat, items });
      }
    }
  } else {
    groups.push({ title: null, items: products });
  }

  for (const group of groups) {
    if (group.title) {
      const catHeaderH = 9.5;
      // Avoid orphan category header without at least one full row of cards
      if (cursorY + catHeaderH + cardH > maxContentY) {
        cursorY = startNewPage();
      }

      // Draw category divider pill
      doc.setFillColor(...COLORS.pinkSoft);
      doc.roundedRect(marginX, cursorY, contentW, 7.5, 3, 3, 'F');
      doc.setFillColor(...COLORS.pink);
      doc.roundedRect(marginX, cursorY, 2.5, 7.5, 1.2, 1.2, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(...COLORS.navy);
      const headingText = `${sanitizePdfText(group.title)} (${group.items.length})`;
      doc.text(headingText, marginX + 6, cursorY + 5.1);

      cursorY += catHeaderH;
    }

    // Render rows of `cols` cards
    for (let i = 0; i < group.items.length; i += cols) {
      if (cursorY + cardH > maxContentY) {
        cursorY = startNewPage();
      }

      const rowSlice = group.items.slice(i, i + cols);
      rowSlice.forEach((product, colIdx) => {
        const cardX = marginX + colIdx * (cardW + colGap);
        drawProductCard(product, cardX, cursorY);
      });

      cursorY += cardH + rowGap;
    }

    if (group.title) {
      cursorY += 2;
    }
  }

  // Stamp clean contact footer and page numbers on every page
  const totalPages = doc.getNumberOfPages();
  const cleanPhone = sanitizePdfText(settings.whatsappNumber);
  const cleanSocial = sanitizePdfText(settings.socialHandle);

  let footerLeft = `${storeName}  ·  ${tagline}`;
  if (options.includeFooterContact) {
    const parts: string[] = [];
    if (cleanPhone) parts.push(`Pedidos WhatsApp: ${cleanPhone}`);
    if (cleanSocial) parts.push(cleanSocial);
    if (parts.length > 0) {
      footerLeft = `${parts.join('  ·  ')}  ·  Sujeto a disponibilidad`;
    } else {
      footerLeft = `${storeName}  ·  Envía captura del producto por WhatsApp para apartar`;
    }
  }

  for (let page = 1; page <= totalPages; page++) {
    doc.setPage(page);
    doc.setDrawColor(...COLORS.cardBorder);
    doc.setLineWidth(0.4);
    doc.line(marginX, footerLineY, pageW - marginX, footerLineY);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...COLORS.muted);
    doc.text(footerLeft, marginX, footerLineY + 6);

    const pageLabel = `Página ${page} de ${totalPages}`;
    const pageLabelW = doc.getTextWidth(pageLabel);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...COLORS.navy);
    doc.text(pageLabel, pageW - marginX - pageLabelW, footerLineY + 6);
  }

  const blob = doc.output('blob');
  const filename = `Catalogo-Novedades-Marlene-${formatFileDate()}.pdf`;

  return {
    blob,
    filename,
    pageCount: totalPages,
    productCount: products.length,
    sizeBytes: blob.size,
  };
}
