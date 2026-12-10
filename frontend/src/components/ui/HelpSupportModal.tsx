import React, { useState } from 'react';
import { MaterialIcon } from '../MaterialIcon';
import { PillSelect, SelectOption } from './PillSelect';
import { apiClient } from '../../services/api';

const QUERY_TOPIC_OPTIONS: readonly SelectOption[] = [
  { value: 'Inventory & Stockouts', label: 'Inventory & Stockouts' },
  { value: 'Expiry & FEFO', label: 'Expiry & FEFO' },
  { value: 'Smart Redistribution', label: 'Smart Redistribution' },
  { value: 'Technical / Account', label: 'Technical / Account' },
];

interface FaqItem {
  readonly id: string;
  readonly question: string;
  readonly answer: string;
}

const FAQ_ITEMS: readonly FaqItem[] = [
  {
    id: 'faq-1',
    question: 'How are stockout risks calculated?',
    answer:
      'Stockout risk compares projected days of remaining stock (Available Qty ÷ Daily Consumption) against the supplier Lead Time. Medicines falling below lead time are flagged Critical.',
  },
  {
    id: 'faq-2',
    question: 'What does FEFO mean in Expiry Intelligence?',
    answer:
      'FEFO stands for First Expiry, First Out. Batches closest to expiration are prioritized for local dispensing or inter-facility transfer before newer stock.',
  },
  {
    id: 'faq-3',
    question: 'Are AI redistribution transfers automatic?',
    answer:
      'No. MediStock AI generates verified donor-to-receiver proposals, but every transfer and procurement order requires explicit human approval.',
  },
  {
    id: 'faq-4',
    question: 'How is the Recommended Order Quantity computed?',
    answer:
      'Order Qty = 30-day Forecasted Demand + Safety Stock Buffer − Current Stock − Pending Transfer Credit, shown transparently in Procurement Planning.',
  },
  {
    id: 'faq-5',
    question: 'Can I export inventory and compliance reports?',
    answer:
      'Yes. Use Export CSV on Medicine Inventory or visit Reports & Analytics to export CSV and PDF briefs filtered by facility and period.',
  },
];

export interface HelpSupportModalProps {
  readonly dialogRef: React.RefObject<HTMLDialogElement>;
}

export const HelpSupportModal: React.FC<HelpSupportModalProps> = ({ dialogRef }) => {
  const [activeTab, setActiveTab] = useState<'faq' | 'contact'>('faq');
  const [faqSearch, setFaqSearch] = useState('');
  const [openFaqId, setOpenFaqId] = useState<string | null>('faq-1');

  // Send Query form state
  const [queryTopic, setQueryTopic] = useState('Inventory & Stockouts');
  const [queryEmail, setQueryEmail] = useState('');
  const [queryMessage, setQueryMessage] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [querySent, setQuerySent] = useState(false);
  const [ticketId, setTicketId] = useState<number | null>(null);

  const q = faqSearch.trim().toLowerCase();
  const filteredFaqs = FAQ_ITEMS.filter(
    (f) => !q || f.question.toLowerCase().includes(q) || f.answer.toLowerCase().includes(q)
  );

  const handleSendQuery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!queryEmail.trim() || !queryEmail.includes('@')) {
      setFormError('Please enter a valid email address.');
      return;
    }
    if (queryMessage.trim().length < 8) {
      setFormError('Please enter a message of at least 8 characters.');
      return;
    }
    setFormError(null);
    try {
      const created = await apiClient.createSupportTicket({
        subject: queryTopic,
        message: `[${queryEmail.trim()}] ${queryMessage.trim()}`,
        contact_channel: 'in_app',
      });
      setTicketId(created.id);
      setQuerySent(true);
      setQueryMessage('');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to submit support ticket.');
    }
  };

  const gmailHref =
    'https://mail.google.com/mail/?view=cm&fs=1&to=support@medistock-ai.org&su=MediStock%20AI%20Support%20Query';
  const whatsappHref =
    'https://wa.me/15550199000?text=Hello%20MediStock%20AI%20Support%2C%20I%20need%20help%20with%20my%20supply%20dashboard.';

  return (
    <dialog
      ref={dialogRef}
      id="help-modal"
      aria-labelledby="help-title"
      className="rounded-xl bg-light-surface-container-lowest/95 backdrop-blur-xl p-6 max-w-xl w-full border border-light-outline-variant/60 shadow-2xl backdrop:bg-light-scrim/40"
    >
      <header className="flex items-start justify-between gap-4 mb-4">
        <div>
          <h2 id="help-title" className="font-title text-title-lg text-light-on-surface">
            MediStock AI Help &amp; Support
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant mt-0.5">
            Search FAQs, reach support via Gmail or WhatsApp, or send a direct query.
          </p>
        </div>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close help"
          className="w-8 h-8 rounded-full hover:bg-light-surface-container inline-flex items-center justify-center text-light-on-surface-variant ms-btn-icon"
        >
          <MaterialIcon name="close" className="text-[20px]" />
        </button>
      </header>

      {/* Tabs */}
      <div className="flex items-center gap-2 p-1 rounded-full bg-light-surface-container/80 border border-light-outline-variant/40 mb-4 w-fit">
        <button
          type="button"
          onClick={() => setActiveTab('faq')}
          className={`px-4 py-1.5 rounded-full font-label text-label-md transition-all duration-150 ${
            activeTab === 'faq'
              ? 'bg-light-surface-container-lowest text-light-primary shadow-sm font-semibold'
              : 'text-light-on-surface-variant hover:text-light-on-surface'
          }`}
        >
          FAQs ({FAQ_ITEMS.length})
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveTab('contact');
            setQuerySent(false);
          }}
          className={`px-4 py-1.5 rounded-full font-label text-label-md transition-all duration-150 ${
            activeTab === 'contact'
              ? 'bg-light-surface-container-lowest text-light-primary shadow-sm font-semibold'
              : 'text-light-on-surface-variant hover:text-light-on-surface'
          }`}
        >
          Contact &amp; Send Query
        </button>
      </div>

      {activeTab === 'faq' ? (
        <div className="flex flex-col gap-3">
          <div className="relative">
            <MaterialIcon
              name="search"
              className="text-[18px] text-light-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            />
            <input
              type="search"
              value={faqSearch}
              onChange={(e) => setFaqSearch(e.target.value)}
              placeholder="Search common questions..."
              className="w-full pl-10 pr-4 py-2 rounded-full bg-light-surface-container/70 border border-light-outline-variant/50 text-body-sm focus:bg-light-surface-container-lowest focus:border-light-primary"
            />
          </div>

          <div className="flex flex-col gap-2 max-h-72 overflow-y-auto pr-1">
            {filteredFaqs.length === 0 ? (
              <p className="py-6 text-center text-body-sm text-light-on-surface-variant">
                No FAQs match &ldquo;{faqSearch}&rdquo;. Try Contact &amp; Send Query.
              </p>
            ) : (
              filteredFaqs.map((item) => {
                const isOpen = openFaqId === item.id;
                return (
                  <div
                    key={item.id}
                    className="rounded-DEFAULT border border-light-outline-variant/50 bg-light-surface-container-low/50 overflow-hidden"
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqId(isOpen ? null : item.id)}
                      className="w-full px-4 py-3 text-left flex items-center justify-between gap-3 hover:bg-light-surface-container/60 transition-colors duration-150"
                    >
                      <span className="font-label text-label-lg text-light-on-surface">
                        {item.question}
                      </span>
                      <MaterialIcon
                        name="expand_more"
                        className={`text-[18px] text-light-on-surface-variant shrink-0 transition-transform duration-150 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-4 pb-3 text-body-sm text-light-on-surface-variant border-t border-light-outline-variant/30 pt-2">
                        {item.answer}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {/* Quick Direct Channels: Gmail & WhatsApp */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <a
              href={gmailHref}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 p-3 rounded-DEFAULT border border-light-outline-variant/60 bg-light-surface-container-low/60 hover:bg-light-surface-container transition-colors duration-150 ms-btn"
            >
              <span className="w-9 h-9 rounded-full bg-light-error-container text-light-on-error-container inline-flex items-center justify-center shrink-0">
                <MaterialIcon name="mail" className="text-[18px]" />
              </span>
              <div className="min-w-0">
                <p className="font-label text-label-md text-light-on-surface">Email via Gmail</p>
                <p className="text-label-sm text-light-on-surface-variant truncate">support@medistock-ai.org</p>
              </div>
            </a>

            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 p-3 rounded-DEFAULT border border-light-outline-variant/60 bg-light-surface-container-low/60 hover:bg-light-surface-container transition-colors duration-150 ms-btn"
            >
              <span className="w-9 h-9 rounded-full bg-success-container text-on-success-container inline-flex items-center justify-center shrink-0">
                <MaterialIcon name="chat" className="text-[18px]" />
              </span>
              <div className="min-w-0">
                <p className="font-label text-label-md text-light-on-surface">WhatsApp Support</p>
                <p className="text-label-sm text-light-on-surface-variant truncate">Instant supply desk chat</p>
              </div>
            </a>
          </div>

          {/* Direct Query Form */}
          {querySent ? (
            <div className="p-4 rounded-DEFAULT bg-success-container/60 border border-success/30 flex items-center gap-3">
              <MaterialIcon name="check_circle" className="text-[20px] text-success shrink-0" />
              <div className="flex-1">
                <p className="font-label text-label-md text-on-success-container">
                  {ticketId ? `Support Ticket #${ticketId} Submitted` : 'Query Submitted'}
                </p>
                <p className="text-body-sm text-on-success-container/90">
                  Your support request has been logged for Dr. Elena Vance&apos;s team.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQuerySent(false)}
                className="px-3 py-1 rounded-full bg-light-surface-container-lowest text-label-sm font-medium"
              >
                New Query
              </button>
            </div>
          ) : (
            <form onSubmit={handleSendQuery} className="flex flex-col gap-3">
              {formError && (
                <div role="alert" className="p-2.5 rounded-DEFAULT bg-light-error-container text-light-on-error-container text-body-sm">
                  {formError}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-label-sm text-light-on-surface-variant mb-1">Topic</label>
                  <PillSelect
                    ariaLabel="Query Topic"
                    value={queryTopic}
                    options={QUERY_TOPIC_OPTIONS}
                    onChange={setQueryTopic}
                    variant="field"
                  />
                </div>
                <div>
                  <label className="block text-label-sm text-light-on-surface-variant mb-1">Your Email</label>
                  <input
                    type="email"
                    required
                    value={queryEmail}
                    onChange={(e) => setQueryEmail(e.target.value)}
                    placeholder="name@hospital.org"
                    className="w-full rounded-DEFAULT border-light-outline-variant text-body-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-label-sm text-light-on-surface-variant mb-1">Message</label>
                <textarea
                  rows={3}
                  required
                  value={queryMessage}
                  onChange={(e) => setQueryMessage(e.target.value)}
                  placeholder="Describe your question or facility issue..."
                  className="w-full rounded-DEFAULT border-light-outline-variant text-body-sm"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full bg-light-primary text-light-on-primary text-label-lg ms-btn"
                >
                  Send Query
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      <footer className="flex justify-end pt-4 mt-4 border-t border-light-outline-variant/40">
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          className="px-4 py-2 rounded-full border border-light-outline-variant text-label-md text-light-on-surface ms-btn"
        >
          Close
        </button>
      </footer>
    </dialog>
  );
};
