'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Send, Bot, User, Trash2, Loader2 } from 'lucide-react';
import { aiChatService } from '@/lib/services';
import toast from 'react-hot-toast';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!input.trim() || loading) return;

      const userContent = input.trim();
      const userMessage: Message = {
        id: `user-${Date.now()}`,
        role: 'user',
        content: userContent,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, userMessage]);
      setInput('');
      setLoading(true);

      try {
        // Build history from existing messages to maintain conversation context
        const history = messages.map((msg) => ({
          role: msg.role,
          content: msg.content,
        }));
        const response = await aiChatService.sendMessage(userContent, history);
        const raw = response.data;

        // NestJS wraps response: { statusCode, message, data: { reply, ... } }
        // Unwrap it to get the actual AI reply
        let reply = '';
        const unwrapped = raw?.data || raw;

        if (typeof unwrapped === 'string') {
          reply = unwrapped;
        } else if (unwrapped?.reply) {
          reply = unwrapped.reply;
        } else if (unwrapped?.response) {
          reply = unwrapped.response;
        } else if (unwrapped?.text) {
          reply = unwrapped.text;
        } else if (unwrapped?.content) {
          reply = unwrapped.content;
        } else if (typeof unwrapped === 'object') {
          // Try to find any long string field as fallback
          const stringVal = Object.values(unwrapped).find((v): v is string => typeof v === 'string' && v.length > 10);
          reply = stringVal || JSON.stringify(unwrapped);
        } else {
          reply = String(unwrapped);
        }

        if (!reply) reply = 'No response from AI.';

        const assistantMessage: Message = {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          content: reply,
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, assistantMessage]);
      } catch (err: any) {
        const errorMsg = err?.response?.data?.message || err?.message || 'Failed to connect to AI server';
        toast.error(`AI Error: ${errorMsg}`);
        console.error('AI Chat error:', err);
      } finally {
        setLoading(false);
      }
    },
    [input, loading, messages]
  );

  const handleClear = () => {
    if (!confirm('Clear all chat messages?')) return;
    setMessages([]);
    toast.success('Chat cleared');
  };

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)]">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">AI Chat Assistant</h1>
          <p className="text-slate-500">Powered by AI — ask me anything about your inventory</p>
        </div>
        {messages.length > 0 && (
          <button
            onClick={handleClear}
            className="flex items-center gap-2 px-3 py-2 text-sm text-slate-600 hover:text-red-600 border border-slate-200 rounded-lg hover:border-red-200 transition-colors"
          >
            <Trash2 size={16} />
            Clear Chat
          </button>
        )}
      </div>

      {/* Chat Container */}
      <div className="flex-1 bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col overflow-hidden">
        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center py-12">
              <Bot size={48} className="text-indigo-300 mb-4" />
              <h3 className="text-lg font-semibold text-slate-700 mb-2">
                Hello! How can I help you?
              </h3>
              <p className="text-sm text-slate-400 max-w-md">
                I'm connected to your AI backend. Ask me anything about your products,
                sales, inventory, or any other questions!
              </p>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.role === 'assistant' && (
                  <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center flex-shrink-0">
                    <Bot size={18} className="text-indigo-600" />
                  </div>
                )}
                <div
                  className={`max-w-[80%] px-4 py-3 rounded-2xl ${
                    msg.role === 'user'
                      ? 'bg-indigo-600 text-white rounded-br-md'
                      : 'bg-slate-100 text-slate-800 rounded-bl-md'
                  }`}
                >
                  <div className="text-sm whitespace-pre-wrap leading-relaxed">
                    {msg.content}
                  </div>
                  <p
                    className={`text-[10px] mt-1 ${
                      msg.role === 'user' ? 'text-indigo-200' : 'text-slate-400'
                    }`}
                  >
                    {msg.timestamp.toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
                {msg.role === 'user' && (
                  <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center flex-shrink-0">
                    <User size={18} className="text-white" />
                  </div>
                )}
              </div>
            ))
          )}

          {/* Loading indicator */}
          {loading && (
            <div className="flex gap-3 justify-start">
              <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center flex-shrink-0">
                <Bot size={18} className="text-indigo-600" />
              </div>
              <div className="bg-slate-100 rounded-2xl rounded-bl-md px-4 py-3">
                <Loader2 size={18} className="text-indigo-600 animate-spin" />
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="border-t border-slate-200 p-4">
          <form onSubmit={handleSend} className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask AI about your inventory..."
              disabled={loading}
              className="flex-1 px-4 py-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent disabled:opacity-50 text-sm"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              className="px-4 py-2.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
            >
              <Send size={18} />
              <span className="hidden sm:inline">Send</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
