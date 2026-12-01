/**
 * contextBuilder.js — Formats retrieved products into an LLM-ready context block.
 */

const formatINR = (amount) =>
  `₹${Math.round(Number(amount) || 0).toLocaleString("en-IN")}`;

const formatProduct = (p, idx) => {
  return [
    `[PRODUCT ${idx + 1}]`,
    `ID: ${p._id}`,
    `Name: ${p.name}`,
    `Price: ${formatINR(p.price)}`,
    `Category: ${p.category}`,
    `Stock: ${p.stock > 0 ? `${p.stock} available` : "Out of stock"}`,
    `Popularity: ${p.views || 0} views`,
  ].join("\n");
};

const buildContext = (products = [], userContext = {}) => {
  if (!products || products.length === 0) {
    return "No exact matching products were found in the current inventory query.";
  }

  const productBlock = products.map(formatProduct).join("\n\n");
  return productBlock;
};

module.exports = { buildContext, formatINR };
