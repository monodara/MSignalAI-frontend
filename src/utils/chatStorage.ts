// frontend/src/utils/chatStorage.ts
// Keeps the AI chat conversation in localStorage so it survives a page refresh.

export type ChatMessageKind = 'greeting' | 'error';

export interface StoredChatMessage {
  sender: 'user' | 'ai';
  text: string;
  /** UI-only messages that must not be sent back to the model as history. */
  kind?: ChatMessageKind;
}

export interface StoredChat {
  sessionId: string;
  messages: StoredChatMessage[];
}

const STORAGE_KEY = 'msignalai.chat.v1';
const MAX_STORED_MESSAGES = 50;

const isStoredMessage = (value: any): value is StoredChatMessage =>
  value &&
  (value.sender === 'user' || value.sender === 'ai') &&
  typeof value.text === 'string' &&
  (value.kind === undefined || value.kind === 'greeting' || value.kind === 'error');

export const loadChat = (): StoredChat | null => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.sessionId !== 'string' || !Array.isArray(parsed.messages)) return null;
    return { sessionId: parsed.sessionId, messages: parsed.messages.filter(isStoredMessage) };
  } catch {
    return null;
  }
};

export const saveChat = (chat: StoredChat): void => {
  try {
    const trimmed = { ...chat, messages: chat.messages.slice(-MAX_STORED_MESSAGES) };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // Storage can be full or disabled (private mode). The chat still works, it just isn't kept.
  }
};

export const clearChat = (): void => {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
};
