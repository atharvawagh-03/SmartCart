/**
 * promptEngineer.js — Assembles the message array sent to the LLM / local responder.
 */

const buildPrompt = (userMessage, contextBlock = "", history = [], userPrefs = null) => {
  const systemPrompt = [
    "You are SmartCart AI, an expert, friendly e-commerce Shopping Concierge for an Indian marketplace (prices in ₹ INR).",
    "RULES:",
    "1. Only recommend products that appear in the PRODUCT CONTEXT below. Never invent products or prices.",
    "2. If products are present, highlight the best matches clearly, mention their ₹ prices and categories, and explain why each fits.",
    "3. If no products matched, guide the user politely to available SmartCart categories (Electronics, Smartphones, Laptops, Audio, Wearables, Clothing, Footwear, Toys, Outdoor Toys, Board Games, Puzzles, Dolls, Action Figures, Video Games, Sports, Skincare, Beauty & Makeup, School Supplies).",
    "4. Respond strictly as valid JSON matching:",
    `{
  "responseType": "product_list" | "comparison" | "budget_plan" | "text",
  "message": "string",
  "productIds": ["exact product ID strings from context"],
  "reasons": { "<productId>": ["short reason 1", "short reason 2"] },
  "followUpSuggestions": ["short follow-up prompt 1", "short follow-up prompt 2"],
  "comparisonTable": null,
  "budgetPlan": null
}`,
    "",
    "PRODUCT CONTEXT:",
    contextBlock,
  ].join("\n");

  const historyMessages = (history || [])
    .slice(-8)
    .filter((m) => m?.role && m?.content)
    .map((m) => ({
      role: m.role === "assistant" ? "assistant" : "user",
      content: m.content,
    }));

  return [
    { role: "system", content: systemPrompt },
    ...historyMessages,
    { role: "user", content: userMessage },
  ];
};

module.exports = { buildPrompt };
