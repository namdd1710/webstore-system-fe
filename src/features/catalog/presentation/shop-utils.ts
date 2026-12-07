import type { PublicCategory, PublicMedia, PublicTheme } from '../infrastructure/public-api';

export function mediaUrl(media: PublicMedia | null | undefined): string | undefined {
  const value = media;
  return value && (/^https?:\/\//i.test(value) || /^\/(?!\/)/.test(value)) ? value : undefined;
}
export function formatPrice(price: number | null | undefined, currency = 'VND') {
  if (price === undefined || price === null) return 'Liên hệ báo giá';
  if (price === 0) return 'Miễn phí';
  try {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(price);
  } catch {
    return `${new Intl.NumberFormat('vi-VN').format(price)} ${currency}`;
  }
}
export function themePrice(theme: PublicTheme) {
  const onSale = theme.salePrice != null && theme.price != null && theme.salePrice < theme.price;
  return {
    price: onSale ? theme.salePrice : theme.price,
    onSale,
    currency: theme.currency || 'VND',
  };
}
export function themeCategories(theme: PublicTheme, categories: PublicCategory[]) {
  const categoriesById = new Map(categories.map((category) => [category._id, category]));
  return theme.categoryIds
    .map((categoryId) => categoriesById.get(categoryId))
    .filter((category): category is PublicCategory => Boolean(category));
}
// Render editor content as React text, never as unsanitized HTML from the API.
export function plainText(value: string | null | undefined) {
  return (value ?? '')
    .replace(/<\/(p|div|h[1-6]|li)>|<br\s*\/?>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
}
// Demo URLs must point to real assets/pages, never back to the preview wrapper.
export function safeDemoUrl(value: string | null | undefined): string | undefined {
  if (!value || (!/^https?:\/\//i.test(value) && !/^\/(?!\/)/.test(value))) return undefined;
  try {
    const url = new URL(value, 'http://localhost:3000');
    const pathname = decodeURIComponent(url.pathname)
      .replace(/\/{2,}/g, '/')
      .toLowerCase();
    if (/^\/xem-truoc(?:\/|$)/.test(pathname)) return undefined;
    return value;
  } catch {
    return undefined;
  }
}
export function slugLabel(slug: string) {
  const label = slug.replace(/[-_]/g, ' ');
  return label.charAt(0).toUpperCase() + label.slice(1);
}
