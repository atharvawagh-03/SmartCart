/**
 * productRetriever.js — Smart product fetching & ranking layer for the RAG pipeline.
 *
 * Queries MongoDB's Product collection based on extracted categories, keywords,
 * brands, and budget constraints, then scores and returns top candidates.
 */

const Product = require("../../models/Product");

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function scoreProduct(product, intent) {
  let score = 0;
  const nameLower = (product.name || "").toLowerCase();
  const catLower = (product.category || "").toLowerCase();

  // Brand match
  for (const brand of intent.brands || []) {
    if (nameLower.includes(brand.toLowerCase())) {
      score += 45;
    }
  }

  // Keyword match in product name / category
  for (const kw of intent.keywords || []) {
    const k = kw.toLowerCase();
    if (nameLower.includes(k)) score += 30;
    else if (catLower.includes(k)) score += 15;
  }

  // Category match (stronger boost for primary matched category)
  if (intent.categories && intent.categories.length > 0) {
    const idx = intent.categories.findIndex(
      (c) => c.toLowerCase() === catLower
    );
    if (idx !== -1) {
      score += Math.max(10, 50 - idx * 10);
    }
  }

  // Popularity boost from views
  score += Math.min(20, (product.views || 0) / 100);

  // Stock boost
  if ((product.stock || 0) > 0) {
    score += 10;
  }

  // Budget fit bonus
  if (intent.budgetMax && product.price <= intent.budgetMax) {
    score += 12;
  }

  return score;
}

const retrieveProducts = async (intent, userContext = {}, excludeIds = []) => {
  if (intent.primaryIntent === "question") {
    return [];
  }

  const baseFilter = { stock: { $gt: 0 } };
  const orConditions = [];

  if (intent.categories && intent.categories.length > 0) {
    orConditions.push({ category: { $in: intent.categories } });
  }

  const searchTerms = [...new Set([...(intent.brands || []), ...(intent.keywords || [])])];
  if (searchTerms.length > 0) {
    const regexes = searchTerms.map((t) => new RegExp(escapeRegex(t), "i"));
    regexes.forEach((rx) => {
      orConditions.push({ name: rx });
      orConditions.push({ category: rx });
    });
  }

  const matchQuery = { ...baseFilter };
  if (orConditions.length > 0) {
    matchQuery.$or = orConditions;
  }

  if (intent.budgetMin || intent.budgetMax) {
    matchQuery.price = {};
    if (intent.budgetMin) matchQuery.price.$gte = intent.budgetMin;
    if (intent.budgetMax) matchQuery.price.$lte = intent.budgetMax;
  }

  let candidates = await Product.find(matchQuery)
    .sort({ views: -1 })
    .limit(40)
    .lean();

  // If strict budget yielded 0 products, relax budget filter so we can show nearest alternatives
  if (candidates.length === 0 && matchQuery.price) {
    const relaxedQuery = { ...matchQuery };
    delete relaxedQuery.price;
    candidates = await Product.find(relaxedQuery)
      .sort({ price: 1, views: -1 })
      .limit(20)
      .lean();
  }

  // If still 0 (e.g. an unusual phrasing), try keyword-only across all products
  if (candidates.length === 0 && searchTerms.length > 0) {
    const kwRegex = new RegExp(searchTerms.map(escapeRegex).join("|"), "i");
    candidates = await Product.find({
      stock: { $gt: 0 },
      $or: [{ name: kwRegex }, { category: kwRegex }],
    })
      .sort({ views: -1 })
      .limit(20)
      .lean();
  }

  // Score and sort
  let scored = candidates
    .map((p) => ({ ...p, _score: scoreProduct(p, intent) }))
    .sort((a, b) => b._score - a._score);

  // Exclude previously shown products only when user explicitly asked for more/other options
  if (intent.wantsMore && excludeIds && excludeIds.length > 0) {
    const excludeSet = new Set(excludeIds.map(String));
    const fresh = scored.filter((p) => !excludeSet.has(String(p._id)));
    if (fresh.length > 0) {
      scored = fresh;
    }
  }

  // For budget/setup intent with multiple categories, ensure affordable diversity across categories
  if (intent.primaryIntent === "budget" && intent.categories?.length > 1) {
    const byCategory = new Map();
    for (const p of scored) {
      if (intent.budgetMax && p.price > intent.budgetMax) continue;
      if (!byCategory.has(p.category)) byCategory.set(p.category, []);
      byCategory.get(p.category).push(p);
    }

    const picked = [];
    // Pick up to 2 affordable/well-scored options per category so the budget allocator can build a multi-item bundle
    for (const [, items] of byCategory.entries()) {
      const byPriceAsc = [...items].sort((a, b) => a.price - b.price);
      picked.push(byPriceAsc[0]);
      if (byPriceAsc.length > 1) picked.push(byPriceAsc[1]);
    }
    if (picked.length >= 2) {
      return picked.slice(0, 10);
    }
  }

  return scored.slice(0, 6);
};

module.exports = { retrieveProducts };
