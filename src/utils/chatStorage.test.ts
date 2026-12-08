import { clearChat, loadChat, saveChat } from './chatStorage';

const STORAGE_KEY = 'msignalai.chat.v1';

describe('chatStorage', () => {
  beforeEach(() => localStorage.clear());

  it('round-trips a conversation', () => {
    const chat = {
      sessionId: 's1',
      messages: [
        { sender: 'ai' as const, text: 'hello', kind: 'greeting' as const },
        { sender: 'user' as const, text: 'hi' },
      ],
    };
    saveChat(chat);
    expect(loadChat()).toEqual(chat);
  });

  it('keeps only the most recent 50 messages', () => {
    const messages = Array.from({ length: 60 }, (_, i) => ({ sender: 'user' as const, text: `m${i}` }));
    saveChat({ sessionId: 's1', messages });
    const loaded = loadChat();
    expect(loaded?.messages).toHaveLength(50);
    expect(loaded?.messages[0].text).toBe('m10');
  });

  it('drops malformed messages and ignores corrupt data', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ sessionId: 's1', messages: [{ sender: 'bot', text: 'x' }, { sender: 'user', text: 'ok' }] })
    );
    expect(loadChat()?.messages).toEqual([{ sender: 'user', text: 'ok' }]);

    localStorage.setItem(STORAGE_KEY, '{not json');
    expect(loadChat()).toBeNull();
  });

  it('clears the conversation', () => {
    saveChat({ sessionId: 's1', messages: [] });
    clearChat();
    expect(loadChat()).toBeNull();
  });
});
