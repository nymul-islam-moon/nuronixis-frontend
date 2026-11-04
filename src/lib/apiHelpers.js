/**
 * Helpers for extracting data from API responses.
 *
 * The backend API functions in src/api are inconsistent — some return the full
 * ApiResponse envelope {success, data, message}, others already unwrap data.data
 * before returning. These helpers handle all shapes defensively so hooks don't
 * need to know which shape each function uses.
 *
 * Shapes handled by extractList:
 *   []                              — already a plain array
 *   {success, data: [...]}          — ok([]) envelope (fetchPageProducts etc.)
 *   {success, data: {items, ...}}   — paginated() envelope
 *   {items: [...], pagination: ...} — pre-unwrapped paginated (fetchPages)
 *
 * Shapes handled by extractData:
 *   {success, data: T}              — ok(T) envelope
 *   T                               — pre-unwrapped object (fetchPage, fetchMySubscription)
 */

export function extractList(response) {
  if (!response) return [];
  if (Array.isArray(response)) return response;
  if (Array.isArray(response.data)) return response.data;
  if (Array.isArray(response.data?.items)) return response.data.items;
  if (Array.isArray(response.items)) return response.items;
  return [];
}

export function extractData(response) {
  if (response == null) return null;
  // Full envelope: has a boolean .success field
  if (typeof response.success === "boolean") return response.data ?? null;
  // Pre-unwrapped: the object itself is the payload
  return response;
}

export function extractPagination(response) {
  if (!response) return { count: 0, offset: 0, limit: 20, has_next: false };
  return (
    response.data?.pagination ??
    response.pagination ??
    { count: 0, offset: 0, limit: 20, has_next: false }
  );
}
