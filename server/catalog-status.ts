export type CatalogStatus =
  | 'Draft'
  | 'Unverified'
  | 'Inactive'
  | 'Missing active variant'
  | 'Out of stock'
  | 'Published';

export type CatalogProductState = {
  active?: boolean;
  inventoryVerified?: boolean;
  images?: string[];
  variants?: Array<{ active?: boolean; stock?: number }>;
};

export function getCatalogStatus(product: CatalogProductState): {
  status: CatalogStatus;
  visible: boolean;
  reasons: string[];
  missingImages: boolean;
} {
  const activeVariants = (product.variants || []).filter(variant => variant.active !== false);
  const missingImages = !product.images?.some(image => typeof image === 'string' && image.trim());
  const blockers: string[] = [];
  if (!product.active) blockers.push('Product is inactive.');
  if (!product.inventoryVerified) blockers.push('Inventory has not been verified for storefront publication.');
  if (!activeVariants.length) blockers.push('No active size, paper, finish, or frame variant is configured.');

  if (blockers.length) {
    const status: CatalogStatus = !product.active && !product.inventoryVerified
      ? 'Draft'
      : !product.active
        ? 'Inactive'
        : !product.inventoryVerified
          ? 'Unverified'
          : 'Missing active variant';
    return { status, visible: false, reasons: blockers, missingImages };
  }
  if (activeVariants.every(variant => !(Number(variant.stock) > 0))) {
    return {
      status: 'Out of stock',
      visible: true,
      reasons: ['Published and visible, but all active variants are out of stock.'],
      missingImages,
    };
  }

  return {
    status: 'Published',
    visible: true,
    reasons: missingImages ? ['Published, but product images are missing.'] : [],
    missingImages,
  };
}
