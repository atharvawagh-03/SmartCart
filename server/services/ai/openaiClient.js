/**
 * openaiClient.js — Centralised LLM client with built-in catalog fallback.
 *
 * 1. If OPENAI_API_KEY is configured, calls any OpenAI-compatible Chat
 *    Completions endpoint (supports OpenAI, FreeLLMAPI via OPENAI_BASE_URL,
 *    Groq, etc.) using native fetch.
 * 2. If no API key is configured (or the external API fails), automatically
 *    generates an intelligent, structured catalog response directly from the
 *    retrieved MongoDB products so the Shopping Concierge always works.
 */

const { formatINR } = require("./contextBuilder");

function buildReasonsForProduct(product, intent) {
  const reasons = [];
  if (intent?.budgetMax && product.price <= intent.budgetMax) {
    reasons.push(`Fits within ${formatINR(intent.budgetMax)} budget`);
  }
  if (product.category) {
    reasons.push(`In ${product.category}`);
  }
  if ((product.views || 0) >= 1000) {
    reasons.push("Popular customer pick");
  } else if (product.stock > 0) {
    reasons.push(`${product.stock} units in stock`);
  }
  return reasons.slice(0, 2);
}

function buildFollowUps(intent, products) {
  const cats = [...new Set(products.map((p) => p.category).filter(Boolean))];
  const suggestions = [];

  if (cats.length > 0) {
    const primaryCat = cats[0];
    suggestions.push(`Show more ${primaryCat}`);
    if (!intent?.budgetMax) {
      const median = products[Math.floor(products.length / 2)]?.price || 2000;
      const cap = median > 10000 ? Math.ceil(median / 5000) * 5000 : Math.ceil(median / 500) * 500;
      suggestions.push(`${primaryCat} under ${formatINR(cap)}`);
    }
  }

  if (products.length >= 2 && intent?.primaryIntent !== "compare") {
    suggestions.push(`Compare top ${cats[0] || "options"}`);
  }

  if (cats.length > 1) {
    suggestions.push(`Explore ${cats[1]}`);
  }

  return suggestions.slice(0, 3);
}

function generateLocalCatalogResponse({ userMessage = "", products = [], intent = {} }) {
  // 1. Greeting or help prompt
  if (intent.primaryIntent === "question") {
    return {
      responseType: "text",
      message:
        "Hello! I'm your SmartCart Shopping Concierge. Tell me what you're looking for (like toys, laptops, skincare, sports gear, or a budget setup) and I'll find real in-stock products with prices for you.",
      productIds: [],
      reasons: {},
      followUpSuggestions: [
        "Where can I get toys?",
        "Laptops under ₹75,000",
        "Best noise-cancelling headphones",
        "Skincare essentials under ₹1,500",
      ],
      comparisonTable: null,
      budgetPlan: null,
    };
  }

  // 2. No products matched in database
  if (!products || products.length === 0) {
    return {
      responseType: "text",
      message:
        `I couldn't find an exact inventory match for "${userMessage}". You can browse our Catalog across 31 departments including Electronics, Smartphones, Laptops, Audio, Toys, Board Games, Video Games, Skincare, Fashion, Footwear, and Sports.`,
      productIds: [],
      reasons: {},
      followUpSuggestions: [
        "Show me Toys & Games",
        "Suggest top Smartphones",
        "Best Audio & Headphones",
        "Sports gear under ₹3,000",
      ],
      comparisonTable: null,
      budgetPlan: null,
    };
  }

  const reasonsMap = {};
  products.forEach((p) => {
    reasonsMap[String(p._id)] = buildReasonsForProduct(p, intent);
  });

  // 3. Budget / setup bundle mode
  if (intent.primaryIntent === "budget" && intent.budgetMax) {
    const sortedAsc = [...products].sort((a, b) => a.price - b.price);
    const chosen = [];
    const chosenCats = new Set();
    let runningTotal = 0;

    // Pass 1: greedily pick the best-value item from distinct categories first so multi-item setups fit
    for (const p of sortedAsc) {
      if (!chosenCats.has(p.category) && runningTotal + p.price <= intent.budgetMax && chosen.length < 4) {
        chosen.push(p);
        chosenCats.add(p.category);
        runningTotal += p.price;
      }
    }

    // Pass 2: if budget room remains and we have < 4 items, add extra useful items
    if (chosen.length < 4) {
      for (const p of sortedAsc) {
        if (!chosen.includes(p) && runningTotal + p.price <= intent.budgetMax && chosen.length < 4) {
          chosen.push(p);
          runningTotal += p.price;
        }
      }
    }

    if (chosen.length === 0 && sortedAsc.length > 0) {
      chosen.push(sortedAsc[0]);
      runningTotal = sortedAsc[0].price;
    }

    const totalCost = chosen.reduce((sum, p) => sum + p.price, 0);
    const remaining = Math.max(0, intent.budgetMax - totalCost);
    const fitsBudget = totalCost <= intent.budgetMax;

    const itemLines = chosen.map((p) => `${p.name} (${formatINR(p.price)})`).join(", ");
    const message = fitsBudget
      ? `Here's a balanced ${chosen.length}-item setup within your ${formatINR(intent.budgetMax)} budget: ${itemLines}. Total comes to ${formatINR(totalCost)} (saving ${formatINR(remaining)}).`
      : `Our closest matching items start at ${formatINR(totalCost)} (${itemLines}), which is slightly above ${formatINR(intent.budgetMax)}.`;

    return {
      responseType: "budget_plan",
      message,
      productIds: chosen.map((p) => String(p._id)),
      reasons: reasonsMap,
      followUpSuggestions: buildFollowUps(intent, chosen),
      comparisonTable: null,
      budgetPlan: {
        totalBudget: intent.budgetMax,
        allocatedTotal: totalCost,
        remainingBudget: remaining,
        items: chosen.map((p) => ({
          id: String(p._id),
          name: p.name,
          category: p.category,
          price: p.price,
        })),
      },
    };
  }

  // 4. Compare mode
  if (intent.primaryIntent === "compare" && products.length >= 2) {
    const toCompare = products.slice(0, 3);
    const bestValue = [...toCompare].sort((a, b) => a.price - b.price)[0];
    const mostPopular = [...toCompare].sort((a, b) => (b.views || 0) - (a.views || 0))[0];

    const summaryParts = toCompare.map((p) => `${p.name} at ${formatINR(p.price)}`);
    const message = `Comparing ${toCompare.length} top matches: ${summaryParts.join(" vs ")}. ${mostPopular.name} is the most popular pick, while ${bestValue.name} offers the lowest price at ${formatINR(bestValue.price)}.`;

    return {
      responseType: "comparison",
      message,
      productIds: toCompare.map((p) => String(p._id)),
      reasons: reasonsMap,
      followUpSuggestions: buildFollowUps(intent, toCompare),
      comparisonTable: {
        headers: ["Product", "Category", "Price", "Stock"],
        rows: toCompare.map((p) => [
          p.name,
          p.category,
          formatINR(p.price),
          p.stock > 0 ? `${p.stock} in stock` : "Out of stock",
        ]),
      },
      budgetPlan: null,
    };
  }

  // 5. Standard search / recommendation response
  const topProducts = products.slice(0, 4);
  const categoriesFound = [...new Set(topProducts.map((p) => p.category).filter(Boolean))];
  const overBudgetNote =
    intent.budgetMax && topProducts.every((p) => p.price > intent.budgetMax)
      ? `No items were strictly under ${formatINR(intent.budgetMax)}, so here are our closest affordable options instead. `
      : "";

  const categoryText =
    categoriesFound.length > 0
      ? `You can find these in the ${categoriesFound.join(", ")} ${categoriesFound.length === 1 ? "category" : "categories"} on SmartCart. `
      : "";

  const topNames = topProducts
    .slice(0, 3)
    .map((p) => `${p.name} (${formatINR(p.price)})`)
    .join(", ");

  const message = `${overBudgetNote}${categoryText}Top in-stock picks: ${topNames}. You can add any of them straight to your cart below.`;

  return {
    responseType: "product_list",
    message,
    productIds: topProducts.map((p) => String(p._id)),
    reasons: reasonsMap,
    followUpSuggestions: buildFollowUps(intent, topProducts),
    comparisonTable: null,
    budgetPlan: null,
  };
}

const chat = async (messages, options = {}) => {
  const { userMessage = "", products = [], intent = {} } = options;
  const apiKey = process.env.OPENAI_API_KEY;

  if (apiKey && apiKey.trim() && !apiKey.includes("your_")) {
    try {
      const baseUrl = (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/+$/, "");
      const model = options.model || process.env.OPENAI_MODEL || "gpt-4o-mini";

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 12000);

      const res = await fetch(`${baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey.trim()}`,
        },
        body: JSON.stringify({
          model,
          messages,
          temperature: options.temperature ?? 0.3,
          max_tokens: options.maxTokens ?? 900,
          response_format: { type: "json_object" },
        }),
        signal: controller.signal,
      });

      clearTimeout(timeout);

      if (res.ok) {
        const data = await res.json();
        const choice = data?.choices?.[0];
        if (choice?.message?.content) {
          return {
            content: choice.message.content,
            usage: {
              promptTokens: data.usage?.prompt_tokens || 0,
              completionTokens: data.usage?.completion_tokens || 0,
              totalTokens: data.usage?.total_tokens || 0,
            },
          };
        }
      } else {
        console.warn(`[openaiClient] Upstream returned ${res.status}, using local catalog engine.`);
      }
    } catch (err) {
      console.warn(`[openaiClient] External LLM call failed (${err.message}), using local catalog engine.`);
    }
  }

  const localPayload = generateLocalCatalogResponse({ userMessage, products, intent });
  return {
    content: JSON.stringify(localPayload),
    usage: {
      promptTokens: 0,
      completionTokens: 0,
      totalTokens: 0,
    },
  };
};

module.exports = { chat };
