/**
 * responseParser.js — Parses, validates, and hydrates the LLM/catalog response.
 *
 * Enforces the hallucination guard against retrieved MongoDB products and
 * attaches full product objects so the frontend can render inline cards.
 */

const VALID_TYPES = new Set(["text", "product_list", "comparison", "budget_plan", "clarification"]);

function stripCodeFences(raw) {
  if (typeof raw !== "string") return "";
  return raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
}

const parseResponse = (rawContent, retrievedProducts = []) => {
  const productMap = new Map();
  (retrievedProducts || []).forEach((p) => {
    if (p?._id) productMap.set(String(p._id), p);
  });

  try {
    const cleaned = stripCodeFences(rawContent);
    const parsed = JSON.parse(cleaned);

    const reasonsById = parsed.reasons && typeof parsed.reasons === "object" ? parsed.reasons : {};

    // Support either productIds: [id] or products: [id | {_id|id}]
    const rawRefs = Array.isArray(parsed.productIds)
      ? parsed.productIds
      : Array.isArray(parsed.products)
      ? parsed.products
      : [];

    const hydratedProducts = [];
    const seenIds = new Set();

    for (const ref of rawRefs) {
      const id = typeof ref === "string" ? ref : String(ref?._id || ref?.id || "");
      if (!id || seenIds.has(id) || !productMap.has(id)) continue;
      seenIds.add(id);

      const dbProd = productMap.get(id);
      const customReasons = Array.isArray(reasonsById[id])
        ? reasonsById[id]
        : Array.isArray(ref?.reasons)
        ? ref.reasons
        : [];

      hydratedProducts.push({
        _id: String(dbProd._id),
        name: dbProd.name,
        price: dbProd.price,
        category: dbProd.category,
        stock: dbProd.stock,
        image: dbProd.image,
        images: dbProd.image ? [dbProd.image] : [],
        reasons: customReasons,
      });
    }

    let responseType = VALID_TYPES.has(parsed.responseType) ? parsed.responseType : "text";
    if (responseType === "text" && hydratedProducts.length > 0) {
      responseType = "product_list";
    }

    return {
      responseType,
      message:
        typeof parsed.message === "string" && parsed.message.trim()
          ? parsed.message.trim()
          : "Here are the best matching products from our catalog.",
      products: hydratedProducts,
      followUpSuggestions: Array.isArray(parsed.followUpSuggestions)
        ? parsed.followUpSuggestions.slice(0, 4)
        : [],
      clarificationQuestion: parsed.clarificationQuestion || null,
      comparisonTable: parsed.comparisonTable || null,
      budgetPlan: parsed.budgetPlan || null,
    };
  } catch (err) {
    console.error("[responseParser] Parse failed:", err.message);
    return {
      responseType: "text",
      message: "Sorry, I had trouble formatting that answer. Please try rephrasing your question.",
      products: [],
      followUpSuggestions: [],
      clarificationQuestion: null,
      comparisonTable: null,
      budgetPlan: null,
    };
  }
};

module.exports = { parseResponse };
