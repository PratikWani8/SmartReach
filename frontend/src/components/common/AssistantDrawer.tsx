import React, { useState, useEffect } from 'react';
import { Bot, Send, X, Sparkles, Loader2 } from 'lucide-react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { api } from '../../services/api';
import { useUIStore } from '../../stores/uiStore';
import { useAuthStore } from '../../stores/authStore';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  dataSourceNote?: string;
  createdAt?: string;
}

const SUGGESTED_PROMPTS: Record<string, string[]> = {
  farmer: [
    'Which market has the highest demand for tomatoes?',
    'Which products should I dispatch first?',
    'Find opportunities for shared transportation.',
    'Summarize my sales performance.',
  ],
  retailer: [
    'Summarize my recent orders and shipment status.',
    'Which produce listings have the highest freshness?',
    'How can I verify product batch traceability?',
  ],
  transporter: [
    'Which assigned deliveries are highest priority?',
    'Find open shared loads I can haul.',
    'How can I reduce transportation expenses?',
  ],
  admin: [
    'Summarize platform supply-chain activity.',
    'Are there any high spoilage alerts right now?',
    'How many active users and shipments exist?',
  ],
};

export const AssistantDrawer: React.FC = () => {
  const { assistantOpen, setAssistantOpen } = useUIStore();
  const user = useAuthStore((s) => s.user);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);

  const historyQuery = useQuery({
    queryKey: ['assistant-history'],
    queryFn: async () => {
      const res = await api.get('/assistant/history');
      return res.data.data as Array<{ prompt: string; response: string; dataSourceNote?: string; createdAt: string }>;
    },
    enabled: assistantOpen && !!user,
  });

  useEffect(() => {
    if (historyQuery.data && messages.length === 0) {
      const loaded: Message[] = [];
      historyQuery.data
        .slice()
        .reverse()
        .forEach((item) => {
          loaded.push({ role: 'user', content: item.prompt, createdAt: item.createdAt });
          loaded.push({
            role: 'assistant',
            content: item.response,
            dataSourceNote: item.dataSourceNote,
            createdAt: item.createdAt,
          });
        });
      setMessages(loaded);
    }
  }, [historyQuery.data]);

  const chatMutation = useMutation({
    mutationFn: async (prompt: string) => {
      const res = await api.post('/assistant/chat', { message: prompt });
      return res.data.data as { response: string; dataSourceNote?: string };
    },
    onSuccess: (data) => {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: data.response, dataSourceNote: data.dataSourceNote },
      ]);
    },
    onError: () => {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: 'Unable to process that request right now. Please try again shortly.',
        },
      ]);
    },
  });

  const handleSend = (text?: string) => {
    const prompt = (text ?? input).trim();
    if (!prompt || chatMutation.isPending) return;
    setMessages((prev) => [...prev, { role: 'user', content: prompt }]);
    setInput('');
    chatMutation.mutate(prompt);
  };

  if (!assistantOpen) return null;

  const prompts = SUGGESTED_PROMPTS[user?.role || 'farmer'] || SUGGESTED_PROMPTS.farmer;

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-white border-l border-light-border shadow-2xl flex flex-col">
      <div className="px-5 py-4 bg-deep-forest text-cream flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-primary-olive flex items-center justify-center">
            <Bot className="w-4 h-4 text-soft-yellow" />
          </div>
          <div>
            <h3 className="font-heading font-semibold text-sm">SmartReach AI Assistant</h3>
            <p className="text-[11px] text-cream/75 capitalize">
              Grounded in your {user?.role} workspace data
            </p>
          </div>
        </div>
        <button
          onClick={() => setAssistantOpen(false)}
          className="p-1.5 rounded-lg hover:bg-white/10 transition-colors"
          aria-label="Close AI Assistant"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-light-surface">
        {messages.length === 0 && (
          <div className="bg-white rounded-xl border border-light-border p-4 space-y-3">
            <div className="flex items-center gap-2 text-deep-forest font-semibold text-xs">
              <Sparkles className="w-4 h-4 text-primary-olive" />
              <span>Ask about your live supply chain data</span>
            </div>
            <p className="text-xs text-muted-text leading-relaxed">
              I query your authenticated inventory, orders, AI demand forecasts, spoilage
              estimates, shipments, and shared load opportunities directly from SmartReach.
            </p>
            <div className="space-y-1.5">
              {prompts.map((p) => (
                <button
                  key={p}
                  onClick={() => handleSend(p)}
                  className="w-full text-left text-xs px-3 py-2 rounded-lg bg-cream/70 hover:bg-soft-yellow/60 border border-light-border text-dark-olive transition-colors"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[88%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                m.role === 'user'
                  ? 'bg-primary-olive text-white'
                  : 'bg-white border border-light-border text-dark-olive shadow-subtle'
              }`}
            >
              {m.content}
              {m.dataSourceNote && (
                <div className="mt-2 pt-1.5 border-t border-light-border text-[10px] text-muted-text">
                  Source: {m.dataSourceNote}
                </div>
              )}
            </div>
          </div>
        ))}

        {chatMutation.isPending && (
          <div className="flex items-center gap-2 text-xs text-muted-text px-2">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-primary-olive" />
            <span>Querying SmartReach operational records...</span>
          </div>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="p-3 bg-white border-t border-light-border flex items-center gap-2"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about forecasts, spoilage, loads..."
          className="flex-1 px-3 py-2 text-sm rounded-lg border border-light-border bg-light-surface focus:outline-none focus:ring-2 focus:ring-primary-olive/40"
        />
        <button
          type="submit"
          disabled={!input.trim() || chatMutation.isPending}
          className="p-2.5 rounded-lg bg-primary-olive text-white hover:bg-deep-forest disabled:opacity-50 transition-colors"
          aria-label="Send message"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};
