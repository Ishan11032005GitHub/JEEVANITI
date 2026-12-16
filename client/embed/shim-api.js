// Shopify embed: data comes from Liquid (window.JVH_DATA) instead of the Node API.
export function useApi(path) {
  const d = window.JVH_DATA || {};
  if (path.startsWith('/products')) return [d.products || [], null];
  if (path.startsWith('/astrologers')) return [d.astrologers || [], null];
  return [null, null];
}
export const rupees = (n) => (n == null ? '' : '₹' + Number(n).toLocaleString('en-IN'));
