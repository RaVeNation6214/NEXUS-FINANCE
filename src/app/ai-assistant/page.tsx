'use client';

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Send, Bot, User, Zap, TrendingUp, BarChart3, Briefcase,
  FlaskConical, Loader2, Copy, RefreshCw, Star, Sparkles,
  ChevronRight, MessageSquare,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { ChatMessage } from '@/types';
import toast from 'react-hot-toast';
import ReactMarkdown from 'react-markdown';

const QUICK_PROMPTS = [
  { icon: TrendingUp, label: 'Analyze AAPL', prompt: 'Analyze Apple (AAPL) stock: current technical setup, key levels, and near-term outlook.' },
  { icon: BarChart3, label: 'Market overview', prompt: 'Give me a comprehensive market overview: what are the major themes driving markets today, and what should investors watch for?' },
  { icon: Briefcase, label: 'Portfolio advice', prompt: 'Analyze my portfolio performance and provide specific suggestions to improve risk-adjusted returns.' },
  { icon: FlaskConical, label: 'Strategy ideas', prompt: 'Suggest 3 algorithmic trading strategies suitable for the current market environment with backtesting parameters.' },
  { icon: TrendingUp, label: 'BTC analysis', prompt: 'Provide a technical and fundamental analysis of Bitcoin (BTC). Include key support/resistance levels and macro factors.' },
  { icon: BarChart3, label: 'Risk assessment', prompt: 'Assess the risk profile of my current portfolio. What are the main risks and how can I hedge them?' },
  { icon: Sparkles, label: 'AI market insights', prompt: 'What are the top 5 AI-related investment opportunities right now across stocks, ETFs, and crypto?' },
  { icon: FlaskConical, label: 'Momentum strategy', prompt: 'Explain a momentum-based trading strategy with specific parameters for backtesting on tech stocks.' },
];

const SUGGESTED_FOLLOW_UPS = [
  'What are the key risk factors?',
  'How does this compare to historical data?',
  'What technical indicators confirm this?',
  'What would change this outlook?',
];

function MessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === 'user';

  const copyToClipboard = () => {
    navigator.clipboard.writeText(message.content);
    toast.success('Copied to clipboard');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn('flex gap-3 group', isUser ? 'flex-row-reverse' : 'flex-row')}
    >
      {/* Avatar */}
      <div className={cn(
        'flex-shrink-0 w-8 h-8 rounded-xl flex items-center justify-center',
        isUser
          ? 'bg-nexus-primary text-nexus-bg'
          : 'bg-gradient-to-br from-nexus-primary/20 to-nexus-secondary/20 border border-nexus-primary/30'
      )}>
        {isUser ? <User className="w-4 h-4" /> : <Zap className="w-4 h-4 text-nexus-primary" />}
      </div>

      {/* Bubble */}
      <div className={cn('flex-1 max-w-[80%]', isUser ? 'flex flex-col items-end' : '')}>
        <div className={cn(
          'px-4 py-3 rounded-2xl text-sm leading-relaxed',
          isUser
            ? 'bg-nexus-primary/20 text-nexus-text border border-nexus-primary/20 rounded-tr-sm'
            : 'bg-nexus-card border border-nexus-border rounded-tl-sm'
        )}>
          {isUser ? (
            <p className="text-nexus-text">{message.content}</p>
          ) : (
            <div className="prose prose-invert prose-sm max-w-none">
              <ReactMarkdown
                components={{
                  p: ({ children }) => <p className="text-nexus-text mb-2 last:mb-0">{children}</p>,
                  strong: ({ children }) => <strong className="text-nexus-primary font-bold">{children}</strong>,
                  em: ({ children }) => <em className="text-nexus-text-muted italic">{children}</em>,
                  ul: ({ children }) => <ul className="list-disc list-inside space-y-1 my-2 text-nexus-text">{children}</ul>,
                  ol: ({ children }) => <ol className="list-decimal list-inside space-y-1 my-2 text-nexus-text">{children}</ol>,
                  li: ({ children }) => <li className="text-nexus-text-muted">{children}</li>,
                  h1: ({ children }) => <h1 className="text-base font-bold text-nexus-text mt-3 mb-1">{children}</h1>,
                  h2: ({ children }) => <h2 className="text-sm font-bold text-nexus-primary mt-3 mb-1">{children}</h2>,
                  h3: ({ children }) => <h3 className="text-sm font-bold text-nexus-text-muted mt-2 mb-1">{children}</h3>,
                  code: ({ children }) => <code className="bg-nexus-bg px-1.5 py-0.5 rounded text-nexus-up text-xs font-mono">{children}</code>,
                  blockquote: ({ children }) => <blockquote className="border-l-2 border-nexus-primary pl-3 my-2 text-nexus-text-muted">{children}</blockquote>,
                  hr: () => <hr className="border-nexus-border my-3" />,
                }}
              >
                {message.content}
              </ReactMarkdown>
            </div>
          )}
        </div>
        <div className={cn(
          'flex items-center gap-2 mt-1 opacity-0 group-hover:opacity-100 transition-opacity',
          isUser ? 'flex-row-reverse' : ''
        )}>
          <span className="text-[10px] text-nexus-text-dim">
            {new Date(message.timestamp).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
          </span>
          <button onClick={copyToClipboard} className="p-1 rounded hover:bg-nexus-border text-nexus-text-dim hover:text-nexus-text transition-colors">
            <Copy className="w-3 h-3" />
          </button>
        </div>
      </div>
    </motion.div>
  );
}

function TypingIndicator() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex gap-3"
    >
      <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-nexus-primary/20 to-nexus-secondary/20 border border-nexus-primary/30 flex items-center justify-center flex-shrink-0">
        <Zap className="w-4 h-4 text-nexus-primary animate-pulse" />
      </div>
      <div className="bg-nexus-card border border-nexus-border rounded-2xl rounded-tl-sm px-4 py-3">
        <div className="flex items-center gap-1.5">
          {[0, 0.15, 0.3].map((delay) => (
            <motion.div
              key={delay}
              className="w-2 h-2 rounded-full bg-nexus-primary"
              animate={{ y: [0, -4, 0] }}
              transition={{ duration: 0.6, delay, repeat: Infinity, ease: 'easeInOut' }}
            />
          ))}
        </div>
      </div>
    </motion.div>
  );
}

export default function AIAssistantPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: '0',
      role: 'assistant',
      content: `# Welcome to NEXUS AI 🚀

I'm your intelligent financial analyst powered by Google Gemini. I can help you with:

**📊 Market Analysis**
- Deep dives into stocks, crypto, forex, and commodities
- Technical and fundamental analysis

**💼 Portfolio Management**
- Performance analysis and optimization
- Risk assessment and diversification advice

**⚗️ Strategy Development**
- Algorithm design and backtesting guidance
- Signal identification and parameter tuning

**📚 Financial Education**
- Explain complex concepts in plain language
- Market dynamics and macro trends

What would you like to explore today?`,
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const sendMessage = async (content?: string) => {
    const text = content || input.trim();
    if (!text || isLoading) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: text,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [...messages, userMsg].map(m => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
      }

      const data = await response.json();

      const assistantMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: data.content || 'I apologize, I could not generate a response. Please try again.',
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, assistantMsg]);
    } catch (error: any) {
      toast.error('Failed to get response. Please check your API key.');
      const errorMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: `I encountered an error: ${error.message}. Please verify your Gemini API key is set correctly.`,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const clearChat = () => {
    setMessages([{
      id: '0',
      role: 'assistant',
      content: 'Chat cleared. How can I assist you?',
      timestamp: new Date(),
    }]);
  };

  return (
    <div className="flex h-full overflow-hidden">
      {/* Sidebar */}
      <div className="w-64 flex-shrink-0 border-r border-nexus-border bg-nexus-surface flex flex-col">
        <div className="p-4 border-b border-nexus-border">
          <div className="flex items-center gap-2.5 mb-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-nexus-primary/20 to-nexus-secondary/20 border border-nexus-primary/30 flex items-center justify-center">
              <Zap className="w-5 h-5 text-nexus-primary" />
            </div>
            <div>
              <p className="text-sm font-bold text-nexus-text">NEXUS AI</p>
              <p className="text-[11px] text-nexus-up flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-nexus-up animate-pulse" />
                Powered by Gemini
              </p>
            </div>
          </div>
          <div className="flex flex-col gap-2 text-xs text-nexus-text-dim bg-nexus-bg rounded-xl p-3 border border-nexus-border">
            <div className="flex justify-between">
              <span>Model</span>
              <span className="text-nexus-text font-medium">Gemini 1.5 Flash</span>
            </div>
            <div className="flex justify-between">
              <span>Messages</span>
              <span className="text-nexus-text font-medium">{messages.length}</span>
            </div>
          </div>
        </div>

        {/* Quick Prompts */}
        <div className="flex-1 overflow-y-auto p-4">
          <p className="text-xs text-nexus-text-dim uppercase tracking-wide font-medium mb-3">Quick Prompts</p>
          <div className="space-y-1.5">
            {QUICK_PROMPTS.map((p) => (
              <motion.button
                key={p.label}
                whileTap={{ scale: 0.97 }}
                onClick={() => sendMessage(p.prompt)}
                disabled={isLoading}
                className="w-full flex items-center gap-2 p-2.5 rounded-xl text-left text-xs text-nexus-text-muted hover:text-nexus-text hover:bg-nexus-border/50 transition-all group"
              >
                <p.icon className="w-3.5 h-3.5 flex-shrink-0 text-nexus-primary" />
                <span>{p.label}</span>
                <ChevronRight className="w-3 h-3 ml-auto opacity-0 group-hover:opacity-100 transition-opacity" />
              </motion.button>
            ))}
          </div>

          <div className="mt-4">
            <p className="text-xs text-nexus-text-dim uppercase tracking-wide font-medium mb-3">Actions</p>
            <button
              onClick={clearChat}
              className="w-full flex items-center gap-2 p-2.5 rounded-xl text-xs text-nexus-text-muted hover:text-nexus-down hover:bg-nexus-down/10 transition-all"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Clear Chat</span>
            </button>
          </div>
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          <AnimatePresence initial={false}>
            {messages.map((msg) => (
              <MessageBubble key={msg.id} message={msg} />
            ))}
            {isLoading && (
              <motion.div key="typing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <TypingIndicator />
              </motion.div>
            )}
          </AnimatePresence>
          <div ref={messagesEndRef} />
        </div>

        {/* Suggested follow-ups */}
        {messages.length > 1 && !isLoading && (
          <div className="px-6 pb-3 flex gap-2 flex-wrap">
            {SUGGESTED_FOLLOW_UPS.map(s => (
              <button
                key={s}
                onClick={() => sendMessage(s)}
                className="text-xs px-3 py-1.5 bg-nexus-card border border-nexus-border rounded-full text-nexus-text-muted hover:text-nexus-primary hover:border-nexus-primary/40 transition-all"
              >
                {s}
              </button>
            ))}
          </div>
        )}

        {/* Input Area */}
        <div className="flex-shrink-0 p-4 border-t border-nexus-border bg-nexus-surface">
          <div className="flex gap-3 items-end">
            <div className="flex-1 relative">
              <textarea
                ref={textareaRef}
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask about markets, portfolio analysis, trading strategies..."
                disabled={isLoading}
                rows={1}
                className="w-full px-4 py-3 pr-12 text-sm bg-nexus-card border border-nexus-border rounded-2xl text-nexus-text placeholder:text-nexus-text-dim focus:outline-none focus:border-nexus-primary/50 transition-colors resize-none overflow-hidden"
                style={{ minHeight: 48, maxHeight: 120 }}
                onInput={(e) => {
                  const target = e.target as HTMLTextAreaElement;
                  target.style.height = 'auto';
                  target.style.height = `${Math.min(target.scrollHeight, 120)}px`;
                }}
              />
              <div className="absolute right-3 bottom-3 text-xs text-nexus-text-dim">
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin text-nexus-primary" />
                ) : (
                  <span className="opacity-50">↵</span>
                )}
              </div>
            </div>
            <button
              onClick={() => sendMessage()}
              disabled={!input.trim() || isLoading}
              className={cn(
                'flex-shrink-0 w-12 h-12 rounded-2xl flex items-center justify-center transition-all',
                input.trim() && !isLoading
                  ? 'bg-nexus-primary text-nexus-bg hover:bg-nexus-primary/80 shadow-lg shadow-nexus-primary/20'
                  : 'bg-nexus-card border border-nexus-border text-nexus-text-dim cursor-not-allowed'
              )}
            >
              {isLoading
                ? <Loader2 className="w-5 h-5 animate-spin" />
                : <Send className="w-5 h-5" />
              }
            </button>
          </div>
          <p className="text-[11px] text-nexus-text-dim text-center mt-2">
            NEXUS AI may make mistakes. Always verify financial information independently.
          </p>
        </div>
      </div>
    </div>
  );
}
