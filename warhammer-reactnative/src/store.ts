const STORE_SEARCH_URL = "https://www.warhammer.com/en-GB/plp";

// Where the "View in Warhammer Store" button goes: the unit's own store
// page when the data has one, otherwise a store search for its name.
export function getStoreUrl(unit: { name: string; storeUrl?: string }): string {
  if (unit.storeUrl) return unit.storeUrl;
  return `${STORE_SEARCH_URL}?search=${encodeURIComponent(unit.name)}`;
}
