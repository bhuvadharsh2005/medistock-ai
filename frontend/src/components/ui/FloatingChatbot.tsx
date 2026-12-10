import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { INITIAL_INVENTORY, PROCUREMENT_ORDERS, STOCKOUT_RISK_QUEUE } from '../../data/mockData';
import { MaterialIcon } from '../MaterialIcon';
import { apiClient } from '../../services/api';

interface ChatMessage {
  readonly id: string;
  readonly sender: 'bot' | 'user';
  readonly text: string;
  readonly link?: { readonly label: string; readonly to: string };
}

const QUICK_PROMPTS: readonly string[] = [
  'Critical stockouts?',
  'Search Insulin',
  'How does FEFO work?',
  'Pending transfers?',
];

function generateBotReply(rawQuery: string): Omit<ChatMessage, 'id' | 'sender'> {
  const q = rawQuery.trim().toLowerCase();

  // 1. Check matching medicine or batch in INITIAL_INVENTORY
  const matchedBatch = INITIAL_INVENTORY.find(
    (b) =>
      b.name.toLowerCase().includes(q) ||
      b.id.toLowerCase().includes(q) ||
      b.batch.toLowerCase().includes(q) ||
      b.facility.toLowerCase().includes(q)
  );
  if (matchedBatch) {
    const days = Math.floor(matchedBatch.qty / matchedBatch.daily);
    return {
      text: `${matchedBatch.name} (${matchedBatch.id} · Batch ${matchedBatch.batch}) at ${matchedBatch.facility}: ${matchedBatch.qty.toLocaleString()} units on hand (${matchedBatch.daily}/day, ~${days}d coverage). Status: ${matchedBatch.status}, expires ${matchedBatch.expiry}.`,
      link: {
        label: `Open ${matchedBatch.facility} Inventory`,
        to: `/inventory?facility=${encodeURIComponent(matchedBatch.facility)}`,
      },
    };
  }

  // 2. Stockout questions
  if (q.includes('stockout') || q.includes('shortage') || q.includes('critical') || q.includes('risk')) {
    const critical = STOCKOUT_RISK_QUEUE.filter((r) => r.riskLevel === 'Critical');
    const summary = critical.map((c) => `${c.medicine} at ${c.facility} (${c.daysLeft} left)`).join('; ');
    return {
      text: `There are ${STOCKOUT_RISK_QUEUE.length} flagged items in the Stockout Risk Queue. Critical: ${summary}.`,
      link: { label: 'View Stockout Predictions', to: '/stockout-predictions' },
    };
  }

  // 3. Expiry / FEFO questions
  if (q.includes('expiry') || q.includes('expire') || q.includes('fefo') || q.includes('waste')) {
    return {
      text: 'Expiry Intelligence uses FEFO (First Expiry, First Out): 4 batches expire within 7 days, 12 within 30 days (1,480 potential waste units, ~$42,800 recoverable value). Ceftriaxone 1g at Mercy Valley expires Dec 13, 2026.',
      link: { label: 'Open Expiry Intelligence', to: '/expiry-intelligence' },
    };
  }

  // 4. Redistribution / transfers
  if (q.includes('transfer') || q.includes('redistrib') || q.includes('donor')) {
    return {
      text: '2 transfer proposals are awaiting human approval: 25u Insulin Glargine (St. Jude → Metro General) and 80u Ceftriaxone 1g (Mercy Valley → Northside Hub).',
      link: { label: 'Review Transfer Proposals', to: '/smart-redistribution' },
    };
  }

  // 5. Procurement / reorder
  if (q.includes('procure') || q.includes('order') || q.includes('reorder') || q.includes('formula')) {
    const top = PROCUREMENT_ORDERS[0];
    return {
      text: `Procurement Planning uses: 30d Demand + Safety Buffer − Current Stock − Pending Transfers. For ${top.medicine}, recommended order is ${top.orderQty} units.`,
      link: { label: 'Open Procurement Planning', to: '/procurement' },
    };
  }

  // 6. Reports / export / facilities / settings
  if (q.includes('report') || q.includes('csv') || q.includes('pdf') || q.includes('export')) {
    return {
      text: 'You can export CSV or PDF briefs across 6 operational categories (Inventory Health, Consumption, Stockout, Expiry, Redistribution, Procurement) in Reports & Analytics.',
      link: { label: 'Go to Reports & Analytics', to: '/reports' },
    };
  }
  if (q.includes('facility') || q.includes('facilities') || q.includes('network') || q.includes('hospital')) {
    return {
      text: 'MediStock AI connects 24 healthcare facilities including Metro General Hospital, St. Jude Regional Medical, Mercy Valley Clinic, and Northside Pharmacy Hub.',
      link: { label: 'Explore Healthcare Network', to: '/facilities' },
    };
  }
  if (q.includes('setting') || q.includes('alert') || q.includes('threshold')) {
    return {
      text: 'You can configure your Default Network Scope, Safety Stock Floor (days), and notification preferences in Settings & Preferences.',
      link: { label: 'Open Settings', to: '/settings' },
    };
  }

  return {
    text: 'I can help you search medicine batches (e.g., "Insulin", "Ceftriaxone", "Metro General"), check stockout risks, explain FEFO expiry rules, or navigate to any MediStock AI module.',
    link: { label: 'Open AI Decision Center', to: '/ai-decision-center' },
  };
}

export const FloatingChatbot: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<readonly ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'bot',
      text: 'Hi! I am the MediStock AI Assistant. Ask me about any medicine batch, stockout risk, FEFO expiry, or feature on this platform.',
    },
  ]);

  const listEndRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (isOpen) {
      listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    try {
      const res = await apiClient.queryAssistant(trimmed);
      const citeText = res.citations.length > 0 ? ` [Sources: ${res.citations.join(', ')}]` : '';
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now() + 1}`,
          sender: 'bot',
          text: `${res.answer}${citeText}`,
          link: res.link,
        },
      ]);
    } catch {
      const reply = generateBotReply(trimmed);
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now() + 1}`,
          sender: 'bot',
          ...reply,
        },
      ]);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-3">
      {isOpen && (
        <section
          aria-label="MediStock AI Assistant"
          className="w-[340px] sm:w-[370px] rounded-xl bg-light-surface-container-lowest/95 backdrop-blur-xl border border-light-outline-variant/60 shadow-2xl flex flex-col overflow-hidden ms-fade-up"
        >
          {/* Chat Header */}
          <header className="px-4 py-3 bg-gradient-to-r from-light-primary to-light-secondary text-light-on-primary flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-full bg-white/15 inline-flex items-center justify-center">
                <MaterialIcon name="auto_awesome" className="text-[18px]" />
              </span>
              <div>
                <h3 className="font-title text-title-md leading-tight">MediStock AI Assistant</h3>
                <p className="text-label-sm opacity-85">Project &amp; Inventory Helper</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close assistant"
              className="w-8 h-8 rounded-full hover:bg-white/15 inline-flex items-center justify-center"
            >
              <MaterialIcon name="close" className="text-[18px]" />
            </button>
          </header>

          {/* Messages */}
          <div className="p-3.5 h-72 overflow-y-auto flex flex-col gap-2.5 bg-light-surface/60">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col gap-1.5 max-w-[88%] ${
                  m.sender === 'user' ? 'self-end items-end' : 'self-start items-start'
                }`}
              >
                <div
                  className={`px-3.5 py-2 rounded-DEFAULT text-body-sm ${
                    m.sender === 'user'
                      ? 'bg-light-primary text-light-on-primary'
                      : 'bg-light-surface-container-lowest border border-light-outline-variant/50 text-light-on-surface shadow-sm'
                  }`}
                >
                  {m.text}
                </div>
                {m.link && (
                  <button
                    type="button"
                    onClick={() => {
                      navigate(m.link!.to);
                      setIsOpen(false);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-light-primary-container text-light-on-primary-container text-label-sm font-medium hover:opacity-90 ms-btn"
                  >
                    <span>{m.link.label}</span>
                    <MaterialIcon name="arrow_forward" className="text-[14px]" />
                  </button>
                )}
              </div>
            ))}
            <div ref={listEndRef} />
          </div>

          {/* Quick Prompt Chips */}
          <div className="px-3 py-2 border-t border-light-outline-variant/30 flex flex-wrap gap-1.5 bg-light-surface-container-lowest">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => sendMessage(prompt)}
                className="px-2.5 py-1 rounded-full bg-light-surface-container text-light-on-surface-variant hover:bg-light-primary-container hover:text-light-on-primary-container text-label-sm transition-colors duration-150"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="p-2.5 border-t border-light-outline-variant/40 bg-light-surface-container-lowest flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about medicines, stockouts, or pages..."
              className="flex-1 px-3.5 py-2 rounded-full bg-light-surface-container/80 border border-light-outline-variant/40 text-body-sm focus:bg-light-surface-container-lowest focus:border-light-primary"
            />
            <button
              type="submit"
              aria-label="Send message"
              className="w-9 h-9 rounded-full bg-light-primary text-light-on-primary inline-flex items-center justify-center shrink-0 ms-btn-icon"
            >
              <MaterialIcon name="arrow_forward" className="text-[18px]" />
            </button>
          </form>
        </section>
      )}

      {/* Floating Launcher Button */}
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        aria-label={isOpen ? 'Close MediStock AI Assistant' : 'Open MediStock AI Assistant'}
        className="inline-flex items-center gap-2 px-4 py-3 rounded-full bg-light-primary text-light-on-primary shadow-lg ms-btn"
      >
        <MaterialIcon name={isOpen ? 'close' : 'auto_awesome'} className="text-[20px]" />
        <span className="font-label text-label-md font-semibold">
          {isOpen ? 'Close' : 'Ask MediStock AI'}
        </span>
      </button>
    </div>
  );
};
