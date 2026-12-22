import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bot, Send, Sparkles, X, ArrowRight, Minimize2 } from 'lucide-react';
import { api, extractApiError } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const QUICK_PROMPTS = [
  'I want a birthday party within ₹15,000 for 50 guests',
  'Suggest wedding packages around ₹1,00,000',
  'How does advance payment work?',
  'Plan a Haldi & Mehndi celebration for 80 guests',
];

export const VeloraAIAssistant = () => {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content:
        'Welcome to VELORA! I am your **Velora AI Assistant**. Tell me which occasion you are planning, your estimated budget, venue type, and guest count — I will recommend real packages and estimate costs for you.',
      recommendedPackages: [],
      suggestedCustomizations: [],
    },
  ]);

  const scrollRef = useRef(null);
  const navigate = useNavigate();
  const { isAuthenticated, isAdmin } = useAuth();

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open]);

  // Show on public & customer pages (never clutter admin workspace)
  if (isAdmin && window.location.pathname.startsWith('/admin')) {
    return null;
  }

  const sendMessage = async (textOverride) => {
    const text = (textOverride ?? input).trim();
    if (!text || loading) return;

    const nextHistory = [...messages, { role: 'user', content: text }];
    setMessages(nextHistory);
    if (!textOverride) setInput('');
    setLoading(true);

    try {
      const { data } = await api.post('/ai/chat', {
        messages: nextHistory.map((m) => ({ role: m.role, content: m.content })),
      });
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: data.reply,
          recommendedPackages: data.recommendedPackages || [],
          suggestedCustomizations: data.suggestedCustomizations || [],
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: extractApiError(
            err,
            'Our AI concierge is temporarily unavailable. You can still browse all packages directly on our Packages page.'
          ),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleBookPackage = (pkg) => {
    setOpen(false);
    const target = `/customer/book?occasionId=${pkg.occasionId}&packageId=${pkg._id}`;
    if (!isAuthenticated) {
      navigate(`/login?redirect=${encodeURIComponent(target)}`);
    } else {
      navigate(target);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-40">
      {!open && (
        <button
          onClick={() => setOpen(true)}
          className="group flex items-center gap-2.5 bg-[#3D0E1B] hover:bg-[#5A1828] text-[#FAF6F0] px-4 py-3 rounded-full shadow-2xl border border-[#C8A253] transition-all cursor-pointer"
          aria-label="Open Velora AI Assistant"
        >
          <span className="w-8 h-8 rounded-full bg-[#C8A253] text-[#2B211E] flex items-center justify-center">
            <Sparkles className="w-4 h-4" />
          </span>
          <span className="text-sm font-medium pr-1 hidden sm:inline">Velora AI Assistant</span>
        </button>
      )}

      {open && (
        <div className="w-[calc(100vw-2.5rem)] sm:w-[390px] h-[540px] max-h-[82vh] bg-[#FAF6F0] rounded-2xl shadow-2xl border border-[#C8A253]/60 flex flex-col overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-[#3D0E1B] to-[#5A1828] text-[#FAF6F0] px-4 py-3.5 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-[#C8A253] text-[#2B211E] flex items-center justify-center">
                <Bot className="w-4 h-4" />
              </div>
              <div>
                <h4 className="font-serif text-base font-semibold leading-tight text-[#E8D5A3]">
                  Velora AI Assistant
                </h4>
                <p className="text-[11px] text-[#FAF6F0]/75">Live Catalog &amp; Budget Concierge</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
                aria-label="Minimize chatbot"
              >
                <Minimize2 className="w-4 h-4" />
              </button>
              <button
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
                aria-label="Close chatbot"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3.5">
            {messages.map((m, idx) => (
              <div key={idx} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
                <div
                  className={`max-w-[88%] px-3.5 py-2.5 rounded-2xl text-xs sm:text-sm leading-relaxed whitespace-pre-line ${
                    m.role === 'user'
                      ? 'bg-[#5A1828] text-[#FAF6F0] rounded-br-xs'
                      : 'bg-white text-[#2B211E] border border-[#EFE7DA] rounded-bl-xs shadow-xs'
                  }`}
                >
                  {m.content}
                </div>

                {m.recommendedPackages?.length > 0 && (
                  <div className="w-full mt-2 space-y-2">
                    {m.recommendedPackages.map((pkg) => (
                      <div
                        key={pkg._id}
                        className="bg-white border border-[#C8A253]/50 rounded-xl p-3 flex items-center justify-between gap-2 shadow-xs"
                      >
                        <div className="min-w-0">
                          <div className="text-[10px] uppercase tracking-wider text-[#5A1828] font-semibold">
                            {pkg.occasionName} • {pkg.tier}
                          </div>
                          <div className="text-xs font-bold text-[#2B211E] truncate">{pkg.name}</div>
                          <div className="text-xs font-semibold text-[#C8A253]">{pkg.formattedPrice}</div>
                        </div>
                        <button
                          onClick={() => handleBookPackage(pkg)}
                          className="shrink-0 inline-flex items-center gap-1 bg-[#5A1828] hover:bg-[#3D0E1B] text-[#FAF6F0] text-[11px] font-medium px-2.5 py-1.5 rounded-lg cursor-pointer"
                        >
                          Book <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {m.suggestedCustomizations?.length > 0 && (
                  <div className="w-full mt-1.5 flex flex-wrap gap-1.5">
                    {m.suggestedCustomizations.map((c) => (
                      <span
                        key={c._id}
                        className="text-[10px] bg-[#EFE7DA] text-[#3D0E1B] px-2 py-0.5 rounded-full border border-[#C8A253]/40"
                      >
                        + {c.name} ({c.formattedPrice})
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-2 text-xs text-[#6E5A52] bg-white px-3 py-2 rounded-xl border border-[#EFE7DA] w-fit">
                <span className="w-2 h-2 rounded-full bg-[#C8A253] animate-bounce" />
                Curating options from VELORA catalog...
              </div>
            )}
          </div>

          {/* Quick prompts */}
          <div className="px-3 py-2 bg-[#EFE7DA]/50 border-t border-[#EFE7DA] flex gap-1.5 overflow-x-auto">
            {QUICK_PROMPTS.map((q, i) => (
              <button
                key={i}
                onClick={() => sendMessage(q)}
                className="shrink-0 text-[11px] bg-white hover:bg-[#5A1828] hover:text-[#FAF6F0] text-[#3D0E1B] border border-[#C8A253]/40 px-2.5 py-1 rounded-full transition-colors cursor-pointer"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-3 bg-white border-t border-[#EFE7DA] flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about packages, budget, or decor..."
              className="flex-1 text-sm bg-[#FAF6F0] border border-[#EFE7DA] rounded-xl px-3.5 py-2 focus:outline-none focus:border-[#5A1828]"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="p-2.5 rounded-xl bg-[#5A1828] hover:bg-[#3D0E1B] text-[#FAF6F0] disabled:opacity-50 cursor-pointer"
              aria-label="Send message"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
