// frontend/src/pages/AIChatPage.tsx
import React, { useState, useEffect, useRef } from 'react';
import styles from './AIChatPage.module.css';
import appStyles from '../App.module.css';
import { sendChatMessage } from '../services/api';
import { v4 as uuidv4 } from 'uuid';
import ChatMarkdown from '../components/ChatMarkdown';
import Disclaimer from '../components/Disclaimer';
import { ChatHistoryItem } from '../types';
import { StoredChatMessage, loadChat, saveChat, clearChat } from '../utils/chatStorage';

const GREETING: StoredChatMessage = {
  sender: 'ai',
  kind: 'greeting',
  text: "Hello! I'm MSignalAI. I can look at a stock's technicals, fundamentals and news for you. Please note that I can't give buy or sell advice.",
};

const ERROR_MESSAGE: StoredChatMessage = {
  sender: 'ai',
  kind: 'error',
  text: "I'm sorry, I couldn't get a response from the AI. Please try again.",
};

const SUGGESTED_QUESTIONS = [
  'Analyze AAPL for me',
  "What's the technical outlook for NVDA?",
  'Summarize the recent news on TSLA',
  'How do the fundamentals of MSFT look?',
];

// Matches the limits of the backend request schema.
const MAX_HISTORY_MESSAGES = 20;
const MAX_HISTORY_TEXT_LENGTH = 8000;

// Only real conversation turns are sent back to the server as history.
const buildHistory = (messages: StoredChatMessage[]): ChatHistoryItem[] =>
  messages
    .filter((m) => !m.kind)
    .slice(-MAX_HISTORY_MESSAGES)
    .map((m) => ({ sender: m.sender, text: m.text.slice(0, MAX_HISTORY_TEXT_LENGTH) }));

const AIChatPage: React.FC = () => {
  const [sessionId, setSessionId] = useState<string>(() => loadChat()?.sessionId ?? uuidv4());
  const [messages, setMessages] = useState<StoredChatMessage[]>(() => {
    const stored = loadChat();
    return stored && stored.messages.length > 0 ? stored.messages : [GREETING];
  });
  const [userMessage, setUserMessage] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const contentRef = useRef<HTMLDivElement>(null);
  // Used to ignore replies that arrive after the user started a new chat.
  const sessionIdRef = useRef<string>(sessionId);

  // Keep the conversation across page refreshes.
  useEffect(() => {
    saveChat({ sessionId, messages });
  }, [sessionId, messages]);

  // Scroll the message list (not the window) to the latest message. scrollIntoView also scrolled
  // the page, which pushed the chat header under the sticky site header.
  useEffect(() => {
    const content = contentRef.current;
    if (content) content.scrollTo({ top: content.scrollHeight, behavior: 'smooth' });
  }, [messages, isLoading]);

  const sendMessage = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || isLoading) return;

    const history = buildHistory(messages);
    const requestSessionId = sessionIdRef.current;

    setMessages((prev) => [...prev, { sender: 'user', text }]);
    setUserMessage('');
    setIsLoading(true);

    try {
      const aiResponse = await sendChatMessage(text, requestSessionId, history);
      if (sessionIdRef.current === requestSessionId) {
        setMessages((prev) => [...prev, { sender: 'ai', text: aiResponse }]);
      }
    } catch (error) {
      console.error('Error sending message to AI:', error);
      if (sessionIdRef.current === requestSessionId) {
        setMessages((prev) => [...prev, ERROR_MESSAGE]);
      }
    } finally {
      if (sessionIdRef.current === requestSessionId) {
        setIsLoading(false);
      }
    }
  };

  const handleNewChat = () => {
    const newSessionId = uuidv4();
    sessionIdRef.current = newSessionId;
    clearChat();
    setSessionId(newSessionId);
    setMessages([GREETING]);
    setUserMessage('');
    setIsLoading(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // Do not send while an IME (e.g. Chinese or Japanese input) is composing text.
    if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
      e.preventDefault();
      sendMessage(userMessage);
    }
  };

  const hasUserMessage = messages.some((m) => m.sender === 'user');

  return (
    <div className={`${appStyles.App} ${styles.chatPageContainer}`}>
      <div className={styles.chatBox}>
        <div className={styles.header}>
          <h2>Ask MSignalAI</h2>
          <button
            type="button"
            className={styles.newChatButton}
            onClick={handleNewChat}
            disabled={!hasUserMessage && !isLoading}
          >
            New chat
          </button>
        </div>
        <div className={styles.disclaimer}>
          <Disclaimer variant="banner" />
        </div>
        <div className={styles.content} ref={contentRef}>
          <div className={styles.messages} aria-live="polite">
            {messages.map((msg, index) => (
              <div key={index} className={`${styles.message} ${styles[msg.sender]}`}>
                {msg.sender === 'ai' ? <ChatMarkdown text={msg.text} /> : msg.text}
              </div>
            ))}

            {!hasUserMessage && !isLoading && (
              <div className={styles.suggestions}>
                <span className={styles.suggestionsLabel}>Try asking:</span>
                {SUGGESTED_QUESTIONS.map((question) => (
                  <button
                    key={question}
                    type="button"
                    className={styles.suggestion}
                    onClick={() => sendMessage(question)}
                  >
                    {question}
                  </button>
                ))}
              </div>
            )}

            {isLoading && (
              <div className={`${styles.message} ${styles.ai}`}>
                <span className={styles.loadingDots}>. . .</span>
              </div>
            )}
          </div>
        </div>
        <div className={styles.footer}>
          <input
            type="text"
            value={userMessage}
            onChange={(e) => setUserMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={isLoading ? 'Waiting for AI...' : 'Type your message...'}
            className={styles.inputBox}
            disabled={isLoading}
            maxLength={4000}
            aria-label="Message"
          />
          <button
            onClick={() => sendMessage(userMessage)}
            className={styles.sendButton}
            disabled={isLoading || !userMessage.trim()}
          >
            {isLoading ? 'Sending...' : 'Send'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AIChatPage;
