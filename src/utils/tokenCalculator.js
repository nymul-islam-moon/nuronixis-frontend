/**
 * Token calculator for product enrichment validation
 * Approximation: 1 token ≈ 4 characters (0.25 tokens per char)
 * Used by GPT-4o-mini for product enrichment LLM calls
 */

const TOKENS_PER_CHAR = 0.25;
const PROMPT_BASE_TOKENS = 80; // Fixed tokens for prompt structure
const MAX_TOTAL_INPUT_TOKENS = 1000; // Max allowed for entire enrichment

const FIELD_CONFIG = {
  product_name: { max_chars: 200, max_tokens: 50 },
  category: { max_chars: 100, max_tokens: 25 },
  description: { max_chars: 2500, max_tokens: 625 },
};

export function estimateTokens(text) {
  if (!text) return 0;
  return Math.max(1, Math.ceil(text.length * TOKENS_PER_CHAR));
}

export function calculateProductTokens(data) {
  const breakdown = {};
  let total = PROMPT_BASE_TOKENS;

  for (const [field, config] of Object.entries(FIELD_CONFIG)) {
    const value = data[field] || "";
    const chars = value.trim().length;
    const tokens = estimateTokens(value);

    breakdown[field] = {
      chars,
      tokens,
      max_chars: config.max_chars,
      max_tokens: config.max_tokens,
      is_valid: chars <= config.max_chars && tokens <= config.max_tokens,
    };

    total += tokens;
  }

  return {
    total_tokens: total,
    max_tokens: MAX_TOTAL_INPUT_TOKENS,
    is_valid: total <= MAX_TOTAL_INPUT_TOKENS,
    breakdown,
  };
}

export function getFieldError(field, data) {
  const value = data[field] || "";
  const config = FIELD_CONFIG[field];

  if (!config) return null;

  const chars = value.trim().length;
  const tokens = estimateTokens(value);

  if (chars > config.max_chars) {
    return `❌ Too long! ${chars}/${config.max_chars} chars (${tokens}/${config.max_tokens} tokens). Please shorten.`;
  }

  if (tokens > config.max_tokens) {
    return `❌ Too many tokens! ${tokens}/${config.max_tokens} tokens. Please shorten.`;
  }

  return null;
}

export function getProductValidationSummary(data) {
  const tokenData = calculateProductTokens(data);
  const errors = [];

  // Check required fields
  if (!data.product_name?.trim()) {
    errors.push({ field: "product_name", error: "❌ Product name is required" });
  }
  if (!data.post_link?.trim()) {
    errors.push({ field: "post_link", error: "❌ Post link is required" });
  }
  // Every product holds a quantity (0 = stock out, or pre-order with backorder on).
  const stock = String(data.stock ?? "").trim();
  if (stock === "" || !/^\d+$/.test(stock) || Number(stock) > 1000000) {
    errors.push({ field: "stock", error: "❌ Quantity is required — a whole number from 0 to 10,00,000" });
  }

  // Check field sizes
  for (const [field, config] of Object.entries(FIELD_CONFIG)) {
    const error = getFieldError(field, data);
    if (error) {
      errors.push({ field, error });
    }
  }

  // Check total tokens
  if (!tokenData.is_valid) {
    errors.push({
      field: "_tokens",
      error: `❌ Product data too large! ${tokenData.total_tokens}/${tokenData.max_tokens} total tokens. Please reduce description or product name.`,
    });
  }

  // Discount price must be lower than the regular price (mirrors the
  // backend's validate_product_upload check).
  if (data.discount_price && data.price && Number(data.discount_price) >= Number(data.price)) {
    errors.push({ field: "discount_price", error: "❌ Discount price must be less than the regular price" });
  }

  return {
    is_valid: errors.length === 0 && tokenData.is_valid,
    errors,
    tokenData,
  };
}

export function formatTokenInfo(tokens, max_tokens = null) {
  const percentage = max_tokens ? Math.round((tokens / max_tokens) * 100) : 0;
  return `${tokens} tokens${max_tokens ? ` / ${max_tokens} (${percentage}%)` : ""}`;
}
