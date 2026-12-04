import { useState } from 'react';
import { User } from 'firebase/auth';
import { CheckCircle2, Mail, MapPin, Phone, Send } from 'lucide-react';
import { submitContactFormToFirestore } from '../services/firestoreService';

import { ContactSubmissionRecord } from '../types/store';

interface AboutAndContactSectionProps {
  user: User | null;
  onContactSubmitted?: (record: ContactSubmissionRecord) => void;
}

export function AboutAndContactSection({
  user,
  onContactSubmitted,
}: AboutAndContactSectionProps) {
  const [fullName, setFullName] = useState(user?.displayName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [message, setMessage] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedId, setSubmittedId] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim() || !phone.trim() || !message.trim()) {
      setErrorMsg('Please complete your name, email, phone number, and message.');
      return;
    }

    setErrorMsg('');
    setSubmitting(true);
    try {
      const res = await submitContactFormToFirestore(user, {
        fullName,
        email,
        phone,
        businessName,
        message,
      });
      setSubmittedId(res.record.id);
      if (onContactSubmitted) {
        onContactSubmitted(res.record);
      }
      setMessage('');
      setPhone('');
      setBusinessName('');
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Could not save your inquiry. Please verify your Firebase Firestore rules.';
      setErrorMsg(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="py-16 px-6 bg-white border-b border-[#E4E4DF]">
      <div className="max-w-[1200px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
        {/* About Us Column */}
        <div
          id="about"
          className="lg:col-span-5 rounded-xl border border-[#E4E4DF] bg-[#F7F7F5] p-7 sm:p-8 flex flex-col justify-between"
        >
          <div>
            <p className="text-xs font-medium text-[#52545C]">About DG Store</p>
            <h2 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111214]">
              Engineering Frictionless Google Review Hardware
            </h2>
            <p className="mt-4 text-sm text-[#52545C] leading-relaxed">
              DG Store designs and manufactures precision NTAG215 contactless review cards,
              weighted countertop standees, and branded table discs for cafes, clinics,
              salons, and multi-location retail teams.
            </p>
            <p className="mt-3 text-sm text-[#52545C] leading-relaxed">
              Every unit is individually encoded with your Google Business review link,
              paired with a custom-printed QR backup, and finished in your exact brand
              palette—with zero recurring software subscriptions.
            </p>
          </div>

          <div className="mt-8 pt-6 border-t border-[#E4E4DF] space-y-3 text-xs text-[#52545C]">
            <div className="flex items-center gap-2.5 text-[#111214]">
              <Mail className="w-4 h-4 text-blue-600 shrink-0" aria-hidden="true" />
              <span>support@dgstore-nfc.in</span>
            </div>
            <div className="flex items-center gap-2.5 text-[#111214]">
              <Phone className="w-4 h-4 text-blue-600 shrink-0" aria-hidden="true" />
              <span className="font-mono tabular-nums">+91 98200 44120</span>
            </div>
            <div className="flex items-center gap-2.5 text-[#111214]">
              <MapPin className="w-4 h-4 text-blue-600 shrink-0" aria-hidden="true" />
              <span>Bengaluru &amp; Mumbai Hardware Fulfillment</span>
            </div>
          </div>
        </div>

        {/* Contact Us Form Column (Persists directly to Firestore) */}
        <div
          id="contact"
          className="lg:col-span-7 rounded-xl border border-[#E4E4DF] bg-white p-7 sm:p-8"
        >
          <p className="text-xs font-medium text-[#52545C]">Contact Us</p>
          <h2 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-[#111214]">
            Request Custom Bulk Orders or Support
          </h2>
          <p className="mt-1.5 text-sm text-[#52545C]">
            Submit your business details below. Your inquiry is stored securely in our Firebase
            backend for immediate follow-up.
          </p>

          {submittedId && (
            <div
              role="status"
              className="mt-5 flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"
            >
              <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-semibold">Inquiry submitted successfully</p>
                <p className="mt-0.5 text-xs text-emerald-800">
                  Reference ID: <span className="font-mono">{submittedId}</span>. Our team will
                  reach out shortly.
                </p>
              </div>
            </div>
          )}

          {errorMsg && (
            <p className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
              {errorMsg}
            </p>
          )}

          <form onSubmit={handleSubmit} className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="contact-name" className="block text-xs font-medium text-[#111214]">
                Full Name
              </label>
              <input
                id="contact-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Rohan Sharma"
                className="mt-1.5 w-full rounded-lg border border-[#D8D7D0] px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="contact-email" className="block text-xs font-medium text-[#111214]">
                Email Address
              </label>
              <input
                id="contact-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="rohan@company.in"
                className="mt-1.5 w-full rounded-lg border border-[#D8D7D0] px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="contact-phone" className="block text-xs font-medium text-[#111214]">
                Phone / WhatsApp Number
              </label>
              <input
                id="contact-phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="mt-1.5 w-full rounded-lg border border-[#D8D7D0] px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="contact-biz" className="block text-xs font-medium text-[#111214]">
                Business Name (Optional)
              </label>
              <input
                id="contact-biz"
                type="text"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="Aura Roastery & Cafe"
                className="mt-1.5 w-full rounded-lg border border-[#D8D7D0] px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="contact-msg" className="block text-xs font-medium text-[#111214]">
                How Can We Help?
              </label>
              <textarea
                id="contact-msg"
                rows={3}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tell us about your desired card quantity, custom logo engraving, or franchise requirements..."
                className="mt-1.5 w-full rounded-lg border border-[#D8D7D0] px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2 pt-1">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors cursor-pointer disabled:opacity-60"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
                <span>{submitting ? 'Submitting...' : 'Submit Inquiry'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
