/**
 * ragPipeline.js — Core RAG (Retrieval-Augmented Generation) orchestrator.
 */

const { analyzeQuery } = require("./queryAnalyzer");
const { retrieveProducts } = require("./productRetriever");
const { buildContext } = require("./contextBuilder");
const { buildPrompt } = require("./promptEngineer");
const { chat } = require("./openaiClient");
const { parseResponse } = require("./responseParser");
const { logAICall } = require("./analyticsLogger");
const conversationManager = require("./conversationManager");

const run = async ({ userMessage, userId, sessionId = null, clientContext = {} }) => {
  const startTime = Date.now();

  // ── Step 1: Session, history, and working context ──────────────────────────
  const session = await conversationManager.getOrCreateSession(userId, sessionId, userMessage);
  const history = await conversationManager.getHistory(session.sessionId, 8);
  const existingContext = await conversationManager.getContext(session.sessionId);

  // ── Step 2: Intent analysis ────────────────────────────────────────────────
  const intent = await analyzeQuery(userMessage, existingContext);

  // ── Step 3: Product retrieval ──────────────────────────────────────────────
  const productsShown = existingContext?.productsShown || [];
  const products = await retrieveProducts(intent, { userId, clientContext }, productsShown);
  const retrievedIds = products.map((p) => String(p._id));

  // ── Step 4: Context building & prompt assembly ─────────────────────────────
  const contextBlock = buildContext(products, { userId });
  const messages = buildPrompt(userMessage, contextBlock, history);

  // ── Step 5: Generate response (OpenAI/FreeLLMAPI if configured, else catalog engine)
  const { content: rawContent, usage } = await chat(messages, {
    userMessage,
    products,
    intent,
  });

  // ── Step 6: Parse, guard against hallucinations, and hydrate product cards ─
  const parsed = parseResponse(rawContent, products);

  const latencyMs = Date.now() - startTime;

  // ── Step 7: Persist messages & update session context ──────────────────────
  await conversationManager.saveMessage({
    sessionId: session.sessionId,
    userId,
    role: "user",
    content: userMessage,
    contentType: "text",
  });

  await conversationManager.saveMessage({
    sessionId: session.sessionId,
    userId,
    role: "assistant",
    content: parsed.message,
    contentType: parsed.responseType || "text",
    structuredData: {
      products: parsed.products.map((p) => p._id),
      followUpSuggestions: parsed.followUpSuggestions || [],
      comparisonTable: parsed.comparisonTable || null,
      budgetPlan: parsed.budgetPlan || null,
    },
    tokensUsed: usage.totalTokens,
    responseTimeMs: latencyMs,
  });

  await conversationManager.updateContext(session.sessionId, userId, {
    extractedIntent: {
      primaryIntent: intent.primaryIntent,
      category: intent.category,
      subCategory: intent.subCategory,
      budgetMin: intent.budgetMin,
      budgetMax: intent.budgetMax,
      brands: intent.brands,
      features: intent.features,
      useCase: intent.useCase,
      recipientType: intent.recipientType,
      urgency: intent.urgency,
      missingInfo: intent.missingInfo,
    },
    productsShown: [...new Set([...productsShown.map(String), ...retrievedIds])],
  });

  // ── Step 8: Analytics (fire-and-forget) ────────────────────────────────────
  logAICall({
    sessionId: session.sessionId,
    userId,
    userMessage,
    systemPrompt: messages[0]?.content || "",
    contextInjected: contextBlock,
    fullPrompt: JSON.stringify(messages),
    rawResponse: rawContent,
    parsedResponse: parsed,
    model: process.env.OPENAI_MODEL || "local-catalog-rag",
    promptTokens: usage.promptTokens,
    completionTokens: usage.completionTokens,
    totalTokens: usage.totalTokens,
    costEstimateUsd: 0,
    latencyMs,
    success: true,
    errorMessage: null,
  });

  return {
    sessionId: session.sessionId,
    response: parsed,
    tokensUsed: usage.totalTokens,
  };
};

module.exports = { run };
