export const DEFAULT_PRODUCT_IMAGES = {
  'Ripe Coconut': '/images/ripe-coconut.jpg',
  'Tender Coconut': '/images/tender-coconut.jpg',
  Kopparai: '/images/kopparai.jpg',
  Husk: '/images/husk.jpg',
};

export function getProductImage(product) {
  if (product?.imageUrl) return product.imageUrl;
  return DEFAULT_PRODUCT_IMAGES[product?.coconutType] || '/images/ripe-coconut.jpg';
}
