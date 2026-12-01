/**
 * conversationManager.js — Session lifecycle and message persistence.
 */

const ChatSession = require("../../models/ai/ChatSession");
const ChatMessage = require("../../models/ai/ChatMessage");
const ConversationContext = require("../../models/ai/ConversationContext");
const { v4: uuidv4 } = require("uuid");

const getOrCreateSession = async (userId, sessionId = null, firstMessage = "") => {
  try {
    if (sessionId) {
      const existing = await ChatSession.findOne({ sessionId, userId });
      if (existing && existing.status === "active") return existing;
    }

    const title = firstMessage
      ? firstMessage.trim().slice(0, 60)
      : "New Conversation";

    return await ChatSession.create({
      userId,
      sessionId: sessionId || uuidv4(),
      title,
    });
  } catch (err) {
    console.warn("[conversationManager] getOrCreateSession fallback:", err.message);
    return { sessionId: sessionId || uuidv4(), userId, status: "active", messageCount: 0 };
  }
};

const getHistory = async (sessionId, limit = 10) => {
  try {
    const docs = await ChatMessage.find({ sessionId })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();
    return docs.reverse();
  } catch (err) {
    console.warn("[conversationManager] getHistory fallback:", err.message);
    return [];
  }
};

const saveMessage = async (messageData) => {
  try {
    const message = await ChatMessage.create(messageData);
    await ChatSession.findOneAndUpdate(
      { sessionId: messageData.sessionId },
      {
        $inc: { messageCount: 1, totalTokensUsed: messageData.tokensUsed || 0 },
        $set: { lastActivityAt: new Date() },
      }
    );
    return message;
  } catch (err) {
    console.warn("[conversationManager] saveMessage fallback:", err.message);
    return { ...messageData, _id: `mem-${Date.now()}`, createdAt: new Date() };
  }
};

const updateContext = async (sessionId, userId, updates) => {
  try {
    return await ConversationContext.findOneAndUpdate(
      { sessionId },
      { $set: { ...updates, userId } },
      { upsert: true, returnDocument: "after" }
    );
  } catch (err) {
    console.warn("[conversationManager] updateContext fallback:", err.message);
    return { sessionId, userId, ...updates };
  }
};

const getContext = async (sessionId) => {
  try {
    return await ConversationContext.findOne({ sessionId }).lean();
  } catch (err) {
    console.warn("[conversationManager] getContext fallback:", err.message);
    return null;
  }
};

const endSession = async (sessionId, userId) => {
  try {
    await ChatSession.findOneAndUpdate(
      { sessionId, userId },
      { $set: { status: "ended", endedAt: new Date() } }
    );
  } catch (err) {
    console.warn("[conversationManager] endSession fallback:", err.message);
  }
};

module.exports = {
  getOrCreateSession,
  getHistory,
  saveMessage,
  updateContext,
  getContext,
  endSession,
};
