import { useState } from 'react';
import { User } from 'firebase/auth';
import { ArrowUpRight, CheckCircle2, MessageSquarePlus, Send, Star, X } from 'lucide-react';
import { HARDWARE_OPTIONS } from '../data/catalog';
import { TestimonialDraft, TestimonialItem } from '../types/store';

interface FloatingTestimonialWidgetProps {
  user: User | null;
  onSubmitTestimonial: (draft: TestimonialDraft) => Promise<{
    item: TestimonialItem;
    syncedToCloud: boolean;
  }>;
}

export function FloatingTestimonialWidget({
  user,
  onSubmitTestimonial,
}: FloatingTestimonialWidgetProps) {
  const [open, setOpen] = useState(false);

  const [author, setAuthor] = useState(user?.displayName || '');
  const [role, setRole] = useState('');
  const [business, setBusiness] = useState('');
  const [hardwareUsed, setHardwareUsed] = useState(HARDWARE_OPTIONS[0]);
  const [rating, setRating] = useState(5);
  const [quote, setQuote] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedReview, setSubmittedReview] = useState<TestimonialItem | null>(null);

  const handleOpen = () => {
    setSubmittedReview(null);
    setErrorMsg('');
    if (!author && user?.displayName) {
      setAuthor(user.displayName);
    }
    setOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (author.trim().length < 2 || business.trim().length < 2 || quote.trim().length < 8) {
      setErrorMsg('Please enter your name, business name, and at least 8 characters of feedback.');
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
      setSubmittedReview(result.item);
      setRole('');
      setBusiness('');
      setQuote('');
      setRating(5);
    } catch {
      setErrorMsg('Could not publish your review right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleJumpToReviews = () => {
    setOpen(false);
    document.getElementById('reviews')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <>
      {/* Persistent Floating Action Button */}
      <button
        type="button"
        onClick={handleOpen}
        aria-label="Post a testimonial"
        className="fixed bottom-5 right-5 z-30 inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#111214] text-white text-xs font-semibold shadow-lg hover:bg-blue-600 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
      >
        <MessageSquarePlus className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>Post Testimonial</span>
      </button>

      {/* Floating Modal / Popover Composer */}
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-end justify-end p-4 sm:p-6 bg-black/35"
          role="dialog"
          aria-modal="true"
          aria-label="Post a customer testimonial"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#D8D7D0] bg-white shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-[#F7F7F5] border-b border-[#E4E4DF] flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-base font-bold text-[#111214]">
                  Post Your Review
                </h2>
                <p className="text-xs text-[#52545C]">
                  Updates the live featured review on DG Store
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close testimonial form"
                className="p-2 rounded-lg text-[#52545C] hover:text-[#111214] hover:bg-[#EAEAE5] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {submittedReview ? (
              <div className="p-6 space-y-4">
                <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                  <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-semibold text-emerald-950">
                      Review published live
                    </p>
                    <p className="mt-1 text-xs text-emerald-800 leading-relaxed">
                      Your review for <span className="font-semibold">{submittedReview.business}</span> is now featured as the latest review on the website.
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setSubmittedReview(null)}
                    className="px-4 py-2 rounded-lg border border-[#D8D7D0] text-xs font-medium text-[#52545C] hover:text-[#111214] cursor-pointer"
                  >
                    Post Another
                  </button>
                  <button
                    type="button"
                    onClick={handleJumpToReviews}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#111214] text-white text-xs font-semibold hover:bg-blue-600 transition-colors cursor-pointer"
                  >
                    <span>View Live Review</span>
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
                <div>
                  <span className="block text-xs font-medium text-[#111214]">Your Rating</span>
                  <div className="mt-1.5 flex items-center gap-1" role="radiogroup" aria-label="Rating">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setRating(n)}
                        aria-label={`${n} stars`}
                        className="p-1 rounded hover:bg-[#F7F7F5] cursor-pointer"
                      >
                        <Star
                          className={`w-5 h-5 ${
                            n <= rating ? 'fill-amber-400 text-amber-400' : 'text-[#D8D7D0]'
                          }`}
                        />
                      </button>
                    ))}
                    <span className="ml-2 font-mono text-xs text-[#52545C] tabular-nums">
                      {rating}.0 / 5
                    </span>
                  </div>
                </div>

                {errorMsg && (
                  <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                    {errorMsg}
                  </p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="float-rev-name" className="block text-xs font-medium text-[#111214]">
                      Your Name
                    </label>
                    <input
                      id="float-rev-name"
                      type="text"
                      required
                      value={author}
                      onChange={(e) => setAuthor(e.target.value)}
                      placeholder="Rohan Mehta"
                      className="mt-1 w-full rounded-lg border border-[#D8D7D0] px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="float-rev-role" className="block text-xs font-medium text-[#111214]">
                      Role (Optional)
                    </label>
                    <input
                      id="float-rev-role"
                      type="text"
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      placeholder="Founder"
                      className="mt-1 w-full rounded-lg border border-[#D8D7D0] px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="float-rev-biz" className="block text-xs font-medium text-[#111214]">
                      Business Name
                    </label>
                    <input
                      id="float-rev-biz"
                      type="text"
                      required
                      value={business}
                      onChange={(e) => setBusiness(e.target.value)}
                      placeholder="Bloom Bakehouse"
                      className="mt-1 w-full rounded-lg border border-[#D8D7D0] px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="float-rev-hw" className="block text-xs font-medium text-[#111214]">
                      Product
                    </label>
                    <select
                      id="float-rev-hw"
                      value={hardwareUsed}
                      onChange={(e) => setHardwareUsed(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[#D8D7D0] bg-white px-2.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
                    >
                      {HARDWARE_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="float-rev-quote" className="block text-xs font-medium text-[#111214]">
                    Review Message
                  </label>
                  <textarea
                    id="float-rev-quote"
                    rows={3}
                    required
                    value={quote}
                    onChange={(e) => setQuote(e.target.value)}
                    placeholder="Share how customers responded when tapping your DG Store NFC card or standee..."
                    className="mt-1 w-full rounded-lg border border-[#D8D7D0] px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div className="pt-1 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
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
          </div>
        </div>
      )}
    </>
  );
}
