import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User } from 'lucide-react';
import useStore from '../store/useStore';

export default function CEO() {
  const { user } = useStore();
  const [messages, setMessages] = useState([
    {
      role: 'ceo',
      content: `${user?.name || 'You'}. I'm here. What do you need? Make it quick — we both have work to do.`,
    },
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isTyping) return;

    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setIsTyping(true);

    try {
      const history = messages.map(m => ({
        role: m.role === 'ceo' ? 'assistant' : 'user',
        content: m.content,
      }));

      const response = await window.api.chatWithCEO({
        message: userMessage,
        history,
      });

      setMessages(prev => [...prev, { role: 'ceo', content: response }]);
    } catch (error) {
      console.error('CEO chat error:', error);
      setMessages(prev => [...prev, {
        role: 'ceo',
        content: "Connection issues. But you don't need me to tell you what to do. You already know.",
      }]);
    } finally {
      setIsTyping(false);
      inputRef.current?.focus();
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="max-w-2xl mx-auto h-full flex flex-col">
      {/* Header */}
      <div className="mb-6 animate-fade-in">
        <h2 className="font-display text-2xl text-text-primary">CEO Direct Line</h2>
        <p className="text-sm font-mono text-text-secondary mt-1">
          Speak freely. Your CEO remembers everything.
        </p>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto mb-4 space-y-4 pr-2">
        {messages.map((msg, index) => (
          <div
            key={index}
            className={`flex gap-3 animate-fade-in ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {msg.role === 'ceo' && (
              <div className="w-8 h-8 rounded-lg bg-accent-gold/15 flex items-center justify-center flex-shrink-0 mt-1">
                <Bot size={16} className="text-accent-gold" />
              </div>
            )}

            <div
              className={`max-w-[80%] rounded-xl px-4 py-3 ${
                msg.role === 'user'
                  ? 'bg-bg-elevated text-text-primary border border-border-subtle'
                  : 'bg-accent-gold/8 border border-accent-gold/20 text-text-primary'
              }`}
            >
              <p className={`text-sm leading-relaxed ${
                msg.role === 'ceo' ? 'font-mono' : ''
              }`}>
                {msg.content}
              </p>
            </div>

            {msg.role === 'user' && (
              <div className="w-8 h-8 rounded-lg bg-bg-elevated flex items-center justify-center flex-shrink-0 mt-1 border border-border-subtle">
                <User size={16} className="text-text-secondary" />
              </div>
            )}
          </div>
        ))}

        {/* Typing indicator */}
        {isTyping && (
          <div className="flex gap-3 items-start animate-fade-in">
            <div className="w-8 h-8 rounded-lg bg-accent-gold/15 flex items-center justify-center flex-shrink-0">
              <Bot size={16} className="text-accent-gold" />
            </div>
            <div className="bg-accent-gold/8 border border-accent-gold/20 rounded-xl px-4 py-3">
              <div className="flex gap-1.5">
                {[0, 1, 2].map(i => (
                  <div
                    key={i}
                    className="w-2 h-2 rounded-full bg-accent-gold/50"
                    style={{
                      animation: `pulse 1.2s ease-in-out ${i * 0.15}s infinite`,
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="glass-card p-3 flex gap-3">
        <input
          ref={inputRef}
          id="ceo-chat-input"
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Talk to your CEO..."
          className="flex-1 bg-transparent border-none outline-none text-sm text-text-primary placeholder:text-text-muted font-mono px-2"
          disabled={isTyping}
        />
        <button
          id="ceo-chat-send"
          onClick={handleSend}
          disabled={!input.trim() || isTyping}
          className="p-2.5 rounded-lg bg-accent-gold/15 text-accent-gold hover:bg-accent-gold/25 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
        >
          <Send size={16} />
        </button>
      </div>
    </div>
  );
}
