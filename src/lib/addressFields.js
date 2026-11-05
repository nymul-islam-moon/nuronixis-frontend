// Ordered address fields — must mirror backend address_fields.py.
export const ADDRESS_FIELDS = [
  { key: "district",       label: "District (জেলা)" },
  { key: "upazila",        label: "Upazila (উপজেলা)" },
  { key: "union_area",     label: "Area / Union (এলাকা)" },
  { key: "post_code",      label: "Post Code (পোস্ট কোড)" },
  { key: "street_address", label: "Street / House (রোড/বাড়ি)" },
  { key: "landmark",       label: "Landmark (ল্যান্ডমার্ক)" },
];
export const DEFAULT_ADDRESS_FIELD_CONFIG = [
  { key: "district",       enabled: true,  required: true  },
  { key: "upazila",        enabled: true,  required: true  },
  { key: "union_area",     enabled: true,  required: false },
  { key: "post_code",      enabled: true,  required: false },
  { key: "street_address", enabled: true,  required: true  },
  { key: "landmark",       enabled: false, required: false },
];
export function mergeAddressConfig(raw) {
  const byKey = new Map();
  (raw || []).forEach((it) => {
    if (it && it.key) byKey.set(it.key, { ...it, enabled: !!it.enabled, required: !!it.required });
  });
  return DEFAULT_ADDRESS_FIELD_CONFIG.map(
    (def) => byKey.get(def.key) || { ...def }
  );
}
