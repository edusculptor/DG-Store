import { useState } from 'react';
import { User } from 'firebase/auth';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  MessageSquarePlus,
  RotateCcw,
  Send,
  Star,
  X,
} from 'lucide-react';
import { HARDWARE_OPTIONS } from '../data/catalog';
import { TestimonialDraft, TestimonialItem } from '../types/store';

interface TestimonialsSectionProps {
  user: User | null;
  testimonials: TestimonialItem[];
  activeId: string;
  onSelectActive: (id: string) => void;
  onSelectLatest: () => void;
  onSubmitTestimonial: (draft: TestimonialDraft) => Promise<{
    item: TestimonialItem;
    syncedToCloud: boolean;
  }>;
}

function formatReviewDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return 'Recent';
  }
}

export function TestimonialsSection({
  user,
  testimonials,
  activeId,
  onSelectActive,
  onSelectLatest,
  onSubmitTestimonial,
}: TestimonialsSectionProps) {
  const [composerOpen, setComposerOpen] = useState(false);

  const [author, setAuthor] = useState(user?.displayName || '');
  const [role, setRole] = useState('');
  const [business, setBusiness] = useState('');
  const [hardwareUsed, setHardwareUsed] = useState(HARDWARE_OPTIONS[0]);
  const [rating, setRating] = useState<number>(5);
  const [quote, setQuote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [justPostedNote, setJustPostedNote] = useState('');

  const safeList = testimonials.length > 0 ? testimonials : [];
  const activeIndex = Math.max(
    0,
    safeList.findIndex((item) => item.id === activeId)
  );
  const featured = safeList[activeIndex] ?? safeList[0];
  const latestItem = safeList[0];
  const isViewingLatest = featured && latestItem && featured.id === latestItem.id;

  const avgRating =
    safeList.length > 0
      ? (safeList.reduce((acc, t) => acc + (t.rating || 5), 0) / safeList.length).toFixed(1)
      : '5.0';

  const handlePrev = () => {
    if (safeList.length <= 1) return;
    const nextIdx = (activeIndex - 1 + safeList.length) % safeList.length;
    onSelectActive(safeList[nextIdx].id);
  };

  const handleNext = () => {
    if (safeList.length <= 1) return;
    const nextIdx = (activeIndex + 1) % safeList.length;
    onSelectActive(safeList[nextIdx].id);
  };

  const handleInlineSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (author.trim().length < 2 || business.trim().length < 2 || quote.trim().length < 8) {
      setErrorMsg(
        'Please enter your name, business name, and a brief review (at least 8 characters).'
      );
      return;
    }

    setErrorMsg('');
    setSubmitting(true);
    try {
      const result = await onSubmitTestimonial({
        author,
        role: role.trim() || 'Business Owner',
        business,
        hardwareUsed,
        rating,
        quote,
      });

      setAuthor(user?.displayName || '');
      setRole('');
      setBusiness('');
      setQuote('');
      setRating(5);
      setComposerOpen(false);
      setJustPostedNote(
        result.syncedToCloud
          ? 'Your review is now live and featured as the latest review.'
          : 'Your review is now live on the website (saved locally; publish updated Firestore testimonials rule to sync globally).'
      );
    } catch {
      setErrorMsg('Unable to publish your review right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="reviews" className="py-16 px-6 bg-[#F7F7F5] border-b border-[#E4E4DF]">
      <div className="max-w-[1200px] mx-auto">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#52545C]">
              Customer Testimonials · Live Merchant Feed
            </p>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111214]">
              Latest Reviews from DG Store Businesses
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="inline-flex items-center gap-2 text-xs text-[#111214]">
              <Star className="w-4 h-4 fill-amber-400 text-amber-400" aria-hidden="true" />
              <span className="font-mono font-semibold tabular-nums">
                {avgRating} / 5.0
              </span>
              <span className="text-[#52545C]">Overall Card Rating</span>
              <span className="text-[#52545C]" aria-hidden="true">
                ·
              </span>
              <span className="font-mono text-[#52545C] tabular-nums">
                {safeList.length} Reviews
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setComposerOpen((prev) => !prev);
                setErrorMsg('');
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#111214] text-white text-xs font-semibold hover:bg-[#27292E] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {composerOpen ? (
                <>
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Close Review Form</span>
                </>
              ) : (
                <>
                  <MessageSquarePlus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Post a Review</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Submission Feedback Banner */}
        {justPostedNote && (
          <div
            role="status"
            className="mt-6 flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900"
          >
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
              <span className="font-medium">{justPostedNote}</span>
            </div>
            <button
              type="button"
              onClick={() => setJustPostedNote('')}
              aria-label="Dismiss review confirmation"
              className="text-emerald-800 hover:text-emerald-950 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Inline Review Composer */}
        {composerOpen && (
          <form
            onSubmit={handleInlineSubmit}
            className="mt-6 rounded-xl border border-[#D8D7D0] bg-white p-6 sm:p-7"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-[#EFEFE9]">
              <div>
                <h3 className="font-display text-lg font-bold text-[#111214]">
                  Share Your Experience with DG Store
                </h3>
                <p className="text-xs text-[#52545C] mt-0.5">
                  Posted reviews immediately become the featured latest review shown on the site.
                </p>
              </div>

              <div className="flex items-center gap-1" role="radiogroup" aria-label="Star rating">
                {[1, 2, 3, 4, 5].map((starVal) => (
                  <button
                    key={starVal}
                    type="button"
                    onClick={() => setRating(starVal)}
                    aria-label={`${starVal} out of 5 stars`}
                    className="p-1.5 rounded-md hover:bg-[#F7F7F5] transition-colors cursor-pointer"
                  >
                    <Star
                      className={`w-5 h-5 ${
                        starVal <= rating
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-[#D8D7D0]'
                      }`}
                    />
                  </button>
                ))}
                <span className="ml-2 font-mono text-xs font-semibold text-[#111214] tabular-nums">
                  {rating}.0 / 5
                </span>
              </div>
            </div>

            {errorMsg && (
              <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-700">
                {errorMsg}
              </p>
            )}

            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label htmlFor="inline-rev-author" className="block text-xs font-medium text-[#111214]">
                  Your Name
                </label>
                <input
                  id="inline-rev-author"
                  type="text"
                  required
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  placeholder="Ananya Verma"
                  className="mt-1.5 w-full rounded-lg border border-[#D8D7D0] px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="inline-rev-biz" className="block text-xs font-medium text-[#111214]">
                  Business Name
                </label>
                <input
                  id="inline-rev-biz"
                  type="text"
                  required
                  value={business}
                  onChange={(e) => setBusiness(e.target.value)}
                  placeholder="Kala Coffee Bar"
                  className="mt-1.5 w-full rounded-lg border border-[#D8D7D0] px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="inline-rev-role" className="block text-xs font-medium text-[#111214]">
                  Role (Optional)
                </label>
                <input
                  id="inline-rev-role"
                  type="text"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="Owner / Store Manager"
                  className="mt-1.5 w-full rounded-lg border border-[#D8D7D0] px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="inline-rev-hw" className="block text-xs font-medium text-[#111214]">
                  Hardware Used
                </label>
                <select
                  id="inline-rev-hw"
                  value={hardwareUsed}
                  onChange={(e) => setHardwareUsed(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#D8D7D0] bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                >
                  {HARDWARE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2 lg:col-span-4">
                <label htmlFor="inline-rev-quote" className="block text-xs font-medium text-[#111214]">
                  Your Review
                </label>
                <textarea
                  id="inline-rev-quote"
                  rows={3}
                  required
                  value={quote}
                  onChange={(e) => setQuote(e.target.value)}
                  placeholder="How has the DG Store NFC card or standee worked at your counter?"
                  className="mt-1.5 w-full rounded-lg border border-[#D8D7D0] px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-4 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                className="px-4 py-2 rounded-lg border border-[#D8D7D0] text-xs font-medium text-[#52545C] hover:text-[#111214] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors cursor-pointer disabled:opacity-60"
              >
                <Send className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{submitting ? 'Publishing...' : 'Publish Review'}</span>
              </button>
            </div>
          </form>
        )}

        {/* Featured Active / Latest Review Spotlight */}
        {featured && (
          <div className="mt-6 rounded-xl border border-[#E4E4DF] bg-white p-7 sm:p-9">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#EFEFE9]">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-0.5" aria-label={`${featured.rating} out of 5 stars`}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star
                      key={n}
                      className={`w-4 h-4 ${
                        n <= featured.rating ? 'fill-amber-400 text-amber-400' : 'text-[#D8D7D0]'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-xs font-semibold text-blue-700">
                  {isViewingLatest ? 'Latest Review on Site' : 'Selected Review'}
                </span>
                <span className="text-xs text-[#52545C]" aria-hidden="true">
                  ·
                </span>
                <span className="text-xs text-[#52545C]">{featured.hardwareUsed}</span>
                <span className="text-xs text-[#52545C]" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono text-xs text-[#52545C] tabular-nums">
                  {formatReviewDate(featured.createdAt)}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {!isViewingLatest && (
                  <button
                    type="button"
                    onClick={onSelectLatest}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8D7D0] text-xs font-medium text-[#111214] hover:bg-[#F7F7F5] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Show Latest</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handlePrev}
                  aria-label="Show previous review"
                  className="p-2 rounded-lg border border-[#D8D7D0] text-[#111214] hover:bg-[#F7F7F5] transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="px-1.5 font-mono text-xs text-[#52545C] tabular-nums">
                  {activeIndex + 1} / {safeList.length}
                </span>
                <button
                  type="button"
                  onClick={handleNext}
                  aria-label="Show next review"
                  className="p-2 rounded-lg border border-[#D8D7D0] text-[#111214] hover:bg-[#F7F7F5] transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <blockquote className="mt-6 font-display text-xl sm:text-2xl font-semibold text-[#111214] leading-snug max-w-4xl">
              “{featured.quote}”
            </blockquote>

            {featured.beforeAfter && (
              <p className="mt-3 text-sm text-[#52545C]">{featured.beforeAfter}</p>
            )}

            <div className="mt-6 pt-5 border-t border-[#EFEFE9] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-sm">
                <span className="font-semibold text-[#111214]">{featured.author}</span>
                <span className="text-[#52545C]">
                  {' '}
                  · {featured.role}, {featured.business}
                </span>
              </div>
              {featured.metric && (
                <span className="font-mono text-xs font-semibold text-blue-700 tabular-nums">
                  {featured.metric}
                </span>
              )}
            </div>
          </div>
        )}

        {/* Clickable Switcher Strip of All Reviews */}
        {safeList.length > 1 && (
          <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-4">
            {safeList.slice(0, 6).map((item, idx) => {
              const isSelected = featured?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectActive(item.id)}
                  className={`text-left rounded-xl border p-5 transition-colors cursor-pointer flex flex-col justify-between ${
                    isSelected
                      ? 'border-blue-600 bg-white'
                      : 'border-[#E4E4DF] bg-white/75 hover:bg-white hover:border-[#C7C7BF]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-[#52545C]">
                      <span className="font-medium text-[#111214]">
                        {idx === 0 ? 'Latest' : `#${idx + 1}`} · {item.rating}.0★
                      </span>
                      <span className="font-mono tabular-nums">
                        {formatReviewDate(item.createdAt)}
                      </span>
                    </div>
                    <p className="mt-2.5 text-sm text-[#111214] line-clamp-2 leading-relaxed">
                      “{item.quote}”
                    </p>
                  </div>

                  <p className="mt-3 pt-3 border-t border-[#EFEFE9] text-xs text-[#52545C] truncate">
                    <span className="font-semibold text-[#111214]">{item.author}</span> ·{' '}
                    {item.business}
                  </p>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
