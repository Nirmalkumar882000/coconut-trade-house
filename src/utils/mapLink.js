export function getMapSearchUrl(address = '', digiPin = '') {
  const query = [address, digiPin].filter(Boolean).join(' ').trim();
  if (!query) return 'https://www.google.com/maps';
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}
