import { Phone, Mail, MessageCircle, ShieldCheck, ChevronDown } from 'lucide-react';
import { useState } from 'react';

const FAQS = [
  {
    q: 'How do I book a hostel bed?',
    a: 'Search or browse the hostels page, click "View details" on any hostel, then click "Reserve a room". Pick your dates, room type and stay type (nightly or monthly), and confirm. You\'ll see the hostel\'s phone number right after booking so you can call or message them directly.',
  },
  {
    q: 'How do monthly stays work?',
    a: 'In the booking screen, switch the toggle from "Nightly" to "Monthly". The total is then calculated by the month — a 6-week stay counts as 2 months at the hostel\'s monthly rate. Monthly rates are shown on every hostel card that offers them.',
  },
  {
    q: 'I own a hostel — how do I list it?',
    a: 'Click "List your hostel" in the header. Fill in your hostel details, beds, and pricing. If you sign in first, your hostel goes live on the site immediately. Without an account, our team reviews it within 2–3 working days.',
  },
  {
    q: 'Can I cancel a booking?',
    a: 'Yes — hostels marked "Free cancellation" can be cancelled up to 48 hours before check-in at no charge. Call the hostel directly using the number on your booking confirmation.',
  },
  {
    q: 'Is my personal information safe?',
    a: 'Yes. Your account is protected by a secure email-and-password sign-in, passwords are never stored in plain text, and bookings are only visible to you and the hostel you booked. We never sell or share your data with third parties.',
  },
];

export default function HelpPage({ onBack }: { onBack: () => void }) {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <div className="min-h-screen bg-stone-50">
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <button onClick={onBack} className="mb-6 text-sm font-medium text-teal-700 hover:underline">
          ← Back to hostels
        </button>
        <h1 className="text-3xl font-bold text-stone-900">Help & support</h1>
        <p className="mt-2 text-stone-600">Answers to common questions, and ways to reach our team.</p>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {[
            { icon: Phone, title: 'Call us', text: 'Mon–Sun, 9 am–9 pm', link: 'tel:+914000001234', linkText: '+91 40 0000 1234' },
            { icon: Mail, title: 'Email us', text: 'We reply within a day', link: 'mailto:support@searchinghostels.in', linkText: 'support@searchinghostels.in' },
            { icon: MessageCircle, title: 'WhatsApp', text: 'Quick questions', link: 'https://wa.me/914000001234', linkText: 'Chat with us' },
          ].map(({ icon: Icon, title, text, link, linkText }) => (
            <a key={title} href={link} className="rounded-2xl border border-stone-200 bg-white p-5 transition hover:border-teal-600 hover:shadow-sm">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                <Icon className="h-5 w-5" />
              </span>
              <p className="mt-3 text-sm font-semibold text-stone-900">{title}</p>
              <p className="text-xs text-stone-500">{text}</p>
              <p className="mt-1 text-sm font-medium text-teal-700">{linkText}</p>
            </a>
          ))}
        </div>

        <h2 className="mt-12 text-xl font-semibold text-stone-900">Frequently asked questions</h2>
        <div className="mt-4 space-y-3">
          {FAQS.map((f, i) => (
            <div key={f.q} className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
              <button
                onClick={() => setOpen(open === i ? null : i)}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
              >
                <span className="text-sm font-semibold text-stone-900">{f.q}</span>
                <ChevronDown className={`h-4 w-4 shrink-0 text-stone-400 transition ${open === i ? 'rotate-180' : ''}`} />
              </button>
              {open === i && <p className="px-5 pb-5 text-sm leading-relaxed text-stone-600">{f.a}</p>}
            </div>
          ))}
        </div>

        <div className="mt-12 flex items-start gap-3 rounded-2xl border border-teal-200 bg-teal-50 p-5">
          <ShieldCheck className="h-5 w-5 shrink-0 text-teal-700" />
          <div>
            <p className="text-sm font-semibold text-stone-900">Your security, built in</p>
            <p className="mt-1 text-sm text-stone-600">
              Every password is encrypted, bookings are private to the guest and the hostel, and hostel listings are
              verified before reaching you. If anything looks wrong, contact us immediately.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
