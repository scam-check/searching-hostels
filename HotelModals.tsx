import { useEffect, useState } from 'react';
import { MapPin, Star, CheckCircle2, Loader2, Phone, MessageCircle, MessageSquare, QrCode, Wallet, Copy } from 'lucide-react';
import type { Hotel } from '@/lib/supabase';
import { createBooking, fetchHostelReviews, addHostelReview, recordPayment, type HostelReview } from '@/lib/supabase';
import { AmenitiesList, CloseButton, Modal } from '@/components/ui';
import { Stars } from '@/components/SearchControls';
import { inr } from '@/components/HotelCard';

const inputCls =
  'w-full rounded-lg border border-stone-200 bg-white px-3 py-2.5 text-sm text-stone-900 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20';

function nightsBetween(checkIn: string, checkOut: string): number {
  if (!checkIn || !checkOut) return 0;
  const d1 = new Date(checkIn);
  const d2 = new Date(checkOut);
  const nights = Math.round((d2.getTime() - d1.getTime()) / 86400000);
  return Number.isFinite(nights) && nights > 0 ? nights : 0;
}

function upiIntent(upiId: string, name: string, amount: number, note: string): string {
  return `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(name)}&am=${amount}&cu=INR&tn=${encodeURIComponent(note)}`;
}

export function BookingModal({
  hotel,
  onClose,
}: {
  hotel: Hotel | null;
  onClose: () => void;
}) {
  const [form, setForm] = useState({
    guestName: '',
    guestEmail: '',
    guestPhone: '',
    checkIn: '',
    checkOut: '',
    guests: 2,
    roomType: '',
    stayType: 'nightly' as 'nightly' | 'monthly',
  });
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bookingId, setBookingId] = useState<string | null>(null);
  const [paymentChoice, setPaymentChoice] = useState<'none' | 'online_upi' | 'offline'>('none');
  const [paying, setPaying] = useState(false);
  const [payRef, setPayRef] = useState('');
  const [payDone, setPayDone] = useState(false);

  if (!hotel) return null;

  const nights = nightsBetween(form.checkIn, form.checkOut);
  const months = Math.max(1, Math.ceil(nights / 30));
  const useMonthly = form.stayType === 'monthly' && Number(hotel.monthly_fee) > 0;
  const total = useMonthly ? months * Number(hotel.monthly_fee) : nights * Number(hotel.price_per_night);
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.guestEmail);
  const phoneOk = /^[6-9]\d{9}$/.test(form.guestPhone.replace(/\s/g, ''));
  const whatsappMessage = `Hello! I just reserved a room at ${hotel.name} (${hotel.city}) on Searching Hostels.%0A%0AName: ${form.guestName}%0APhone: ${form.guestPhone.replace(/\s/g, '')}%0ARoom: ${form.roomType || 'Any'}%0ACheck-in: ${form.checkIn || '—'}%0ACheck-out: ${form.checkOut || '—'}%0A${form.stayType === 'monthly' ? `Stay: Monthly (${months} month${months === 1 ? '' : 's'}, ${inr(total)})` : `Stay: ${nights || 0} night(s), ${inr(total)}`}%0A%0APlease confirm my booking. Thank you!`;

  const upiPhone = hotel.upi_phone || (hotel.upi_id ? hotel.contact_phone : null);
  const paymentMessage = `Payment update for ${hotel.name} (Searching Hostels).%0A%0A${form.guestName} reserved a ${form.stayType === 'monthly' ? 'monthly' : 'nightly'} stay for ${inr(total)}.%0ABooking dates: ${form.checkIn || '—'} to ${form.checkOut || '—'}%0APayment method: ${paymentChoice === 'online_upi' ? 'Paid online by UPI' : 'Will pay at the hostel'}${payRef ? `%0AUPI reference: ${payRef}` : ''}%0AGuest phone: ${form.guestPhone.replace(/\s/g, '')}%0A%0APlease confirm. Thank you!`;

  const submit = async () => {
    setError(null);
    if (!form.guestName.trim()) return setError('Please enter your full name.');
    if (!emailOk) return setError('Please enter a valid email address.');
    if (!phoneOk) return setError('Please enter a valid 10-digit Indian mobile number.');
    if (nights === 0) return setError('Please choose a valid check-in and check-out date.');
    if (!form.roomType) return setError('Please choose a room type.');
    setSubmitting(true);
    try {
      const createdId = await createBooking({
        hotel_id: hotel.id,
        guest_name: form.guestName.trim(),
        guest_email: form.guestEmail.trim(),
        guest_phone: form.guestPhone.replace(/\s/g, ''),
        check_in: form.checkIn,
        check_out: form.checkOut,
        guests: form.guests,
        room_type: form.roomType,
        nights,
        total_price: total,
        stay_type: form.stayType,
      });
      setBookingId(createdId);
      setDone(true);
    } catch {
      setError('Something went wrong while booking. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={!!hotel} onClose={onClose}>
      <div className="relative">
        <CloseButton onClose={onClose} />
        {done ? (
          <div className="p-10 text-center">
            <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-600" />
            <h3 className="mt-4 text-xl font-semibold text-stone-900">Booking confirmed</h3>
            <p className="mt-2 text-sm text-stone-600">
              {form.guestName}, your stay at {hotel.name} is booked. A confirmation has been sent to{' '}
              {form.guestEmail}.
            </p>

            {paymentChoice === 'none' ? (
              <div className="mx-auto mt-6 max-w-md rounded-xl border border-stone-200 bg-white p-5 text-left">
                <p className="flex items-center gap-2 text-sm font-semibold text-stone-900">
                  <Wallet className="h-4 w-4 text-teal-700" /> How would you like to pay {inr(total)}?
                </p>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  <button
                    onClick={() => setPaymentChoice('online_upi')}
                    disabled={!hotel.upi_id && !hotel.upi_qr_url}
                    className="rounded-lg border border-teal-700 px-4 py-2.5 text-sm font-semibold text-teal-700 transition hover:bg-teal-700 hover:text-white disabled:cursor-not-allowed disabled:border-stone-200 disabled:text-stone-400 disabled:hover:bg-white"
                  >
                    Pay online (UPI)
                  </button>
                  <button
                    onClick={() => setPaymentChoice('offline')}
                    className="rounded-lg border border-stone-300 px-4 py-2.5 text-sm font-semibold text-stone-700 transition hover:bg-stone-100"
                  >
                    Pay at the hostel
                  </button>
                </div>
                {!hotel.upi_id && !hotel.upi_qr_url && (
                  <p className="mt-2 text-xs text-stone-500">
                    This owner hasn't added UPI details yet — please pay at the hostel.
                  </p>
                )}
              </div>
            ) : paymentChoice === 'online_upi' && !payDone ? (
              <div className="mx-auto mt-6 max-w-md rounded-xl border border-teal-200 bg-teal-50 p-5 text-left">
                <p className="flex items-center gap-2 text-sm font-semibold text-teal-900">
                  <QrCode className="h-4 w-4" /> Pay {inr(total)} to {hotel.name}
                </p>
                {hotel.upi_qr_url ? (
                  <div className="mt-3 flex flex-col items-center">
                    <img src={hotel.upi_qr_url} alt="Owner's UPI QR code" className="h-52 w-52 rounded-xl border border-teal-200 bg-white object-contain p-2" />
                    <p className="mt-2 text-center text-xs text-teal-900">
                      Scan with GPay, PhonePe, Paytm or any UPI app to pay the owner directly.
                    </p>
                  </div>
                ) : (
                  <p className="mt-3 text-sm text-teal-900">
                    The owner hasn't uploaded a scanner yet — use the UPI app link below instead.
                  </p>
                )}
                {hotel.upi_id && (
                  <p className="mt-3 flex items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 text-sm">
                    <span className="text-stone-600">UPI ID: <span className="font-semibold text-stone-900">{hotel.upi_id}</span></span>
                    <button
                      onClick={() => navigator.clipboard?.writeText(hotel.upi_id ?? '')}
                      className="flex items-center gap-1 text-xs font-medium text-teal-700 hover:underline"
                    >
                      <Copy className="h-3.5 w-3.5" /> Copy
                    </button>
                  </p>
                )}
                <a
                  href={upiIntent(hotel.upi_id ?? '', hotel.name, total, `Stay at ${hotel.name}`)}
                  className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-teal-700 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800"
                >
                  <Wallet className="h-4 w-4" /> Open a UPI app to pay
                </a>
                <input
                  className={`${inputCls} mt-3`}
                  value={payRef}
                  onChange={(e) => setPayRef(e.target.value)}
                  placeholder="UPI reference / transaction number (optional)"
                />
                <button
                  onClick={async () => {
                    setPaying(true);
                    try {
                      await recordPayment({
                        booking_id: bookingId ?? '',
                        hotel_id: hotel.id,
                        guest_name: form.guestName.trim(),
                        guest_phone: form.guestPhone.replace(/\s/g, ''),
                        amount: total,
                        method: 'online_upi',
                        upi_reference: payRef.trim() || null,
                      });
                    } catch {
                      /* payment still recorded on WhatsApp/SMS message */
                    } finally {
                      setPayDone(true);
                      setPaying(false);
                    }
                  }}
                  disabled={paying}
                  className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
                >
                  {paying && <Loader2 className="h-4 w-4 animate-spin" />}
                  {paying ? 'Recording…' : 'I have paid' }
                </button>
              </div>
            ) : paymentChoice === 'offline' && !payDone ? (
              <div className="mx-auto mt-6 max-w-md rounded-xl border border-stone-200 bg-stone-50 p-5 text-left">
                <p className="text-sm font-semibold text-stone-900">Pay {inr(total)} at the hostel</p>
                <p className="mt-2 text-sm text-stone-600">
                  Simply pay the owner in cash (or by UPI in person) when you check in. Send the message below so the
                  owner knows you'll pay on arrival.
                </p>
                <button
                  onClick={() => setPayDone(true)}
                  className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-teal-700 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800"
                >
                  Got it
                </button>
              </div>
            ) : (
              <div className="mx-auto mt-6 max-w-md rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-left">
                <p className="flex items-center gap-2 text-sm font-semibold text-emerald-900">
                  <CheckCircle2 className="h-4 w-4" />{' '}
                  {paymentChoice === 'online_upi' ? 'Payment marked as paid' : 'You chose to pay at the hostel'}
                </p>
                {upiPhone && (
                  <>
                    <p className="mt-1 text-sm text-emerald-900">
                      Send the payment message straight to the owner's UPI phone ({upiPhone}) so they can confirm it.
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <a
                        href={`https://wa.me/91${upiPhone}?text=${paymentMessage}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700"
                      >
                        <MessageCircle className="h-4 w-4" /> Send on WhatsApp
                      </a>
                      <a
                        href={`sms:+91${upiPhone}?&body=${paymentMessage}`}
                        className="flex items-center gap-1.5 rounded-lg border border-emerald-700 px-4 py-2 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-700 hover:text-white"
                      >
                        <MessageSquare className="h-4 w-4" /> Send as SMS
                      </a>
                    </div>
                  </>
                )}
              </div>
            )}
            {hotel.contact_phone && (
              <div className="mx-auto mt-4 max-w-md rounded-xl border border-teal-200 bg-teal-50 p-4 text-left">
                <p className="flex items-center gap-2 text-sm font-semibold text-teal-900">
                  <Phone className="h-4 w-4" /> Message the hostel owner
                </p>
                <p className="mt-1 text-sm text-teal-900">
                  A reservation request is ready to send to the owner's phone ({hotel.contact_phone}). Send it on
                  WhatsApp so they can confirm your bed.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <a
                    href={`https://wa.me/91${hotel.contact_phone}?text=${whatsappMessage}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700"
                  >
                    <MessageCircle className="h-4 w-4" /> Send on WhatsApp
                  </a>
                  <a
                    href={`sms:+91${hotel.contact_phone}?&body=${whatsappMessage}`}
                    className="flex items-center gap-1.5 rounded-lg border border-teal-700 px-4 py-2 text-sm font-semibold text-teal-700 transition hover:bg-teal-700 hover:text-white"
                  >
                    <MessageSquare className="h-4 w-4" /> Send as SMS
                  </a>
                </div>
                <p className="mt-3 rounded-lg bg-white px-3 py-2 text-xs text-stone-600">{whatsappMessage}</p>
              </div>
            )}
            <div className="mx-auto mt-6 max-w-xs rounded-xl bg-stone-50 p-4 text-left text-sm text-stone-700">
              <p className="flex justify-between py-1">
                <span>Check-in</span>
                <span className="font-medium">{form.checkIn}</span>
              </p>
              <p className="flex justify-between py-1">
                <span>Check-out</span>
                <span className="font-medium">{form.checkOut}</span>
              </p>
              <p className="flex justify-between py-1">
                <span>Room</span>
                <span className="font-medium">{form.roomType}</span>
              </p>
              <p className="flex justify-between border-t border-stone-200 py-1 font-semibold">
                <span>Total paid</span>
                <span>{inr(total)}</span>
              </p>
              <p className="flex justify-between py-1">
                <span>Stay type</span>
                <span className="font-medium">{useMonthly ? 'Monthly' : 'Nightly'}</span>
              </p>
            </div>
            <button
              onClick={onClose}
              className="mt-6 rounded-lg bg-teal-700 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800"
            >
              Done
            </button>
          </div>
        ) : (
          <div className="p-6">
            <div className="mb-5 border-b border-stone-100 pb-4 pr-10">
              <Stars n={hotel.stars} />
              <h3 className="text-xl font-semibold text-stone-900">{hotel.name}</h3>
              <p className="flex items-center gap-1 text-sm text-stone-500">
                <MapPin className="h-3.5 w-3.5" /> {hotel.address}
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-stone-500">Full name</span>
                <input
                  className={inputCls}
                  value={form.guestName}
                  onChange={(e) => setForm({ ...form, guestName: e.target.value })}
                  placeholder="Alex Traveler"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-stone-500">Email</span>
                <input
                  type="email"
                  className={inputCls}
                  value={form.guestEmail}
                  onChange={(e) => setForm({ ...form, guestEmail: e.target.value })}
                  placeholder="alex@example.com"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-stone-500">Mobile number</span>
                <input
                  type="tel"
                  className={inputCls}
                  value={form.guestPhone}
                  onChange={(e) => setForm({ ...form, guestPhone: e.target.value })}
                  placeholder="10-digit mobile"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-stone-500">Check-in</span>
                <input
                  type="date"
                  className={inputCls}
                  value={form.checkIn}
                  onChange={(e) => setForm({ ...form, checkIn: e.target.value })}
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-stone-500">Check-out</span>
                <input
                  type="date"
                  className={inputCls}
                  value={form.checkOut}
                  onChange={(e) => setForm({ ...form, checkOut: e.target.value })}
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-stone-500">Guests</span>
                <select
                  className={inputCls}
                  value={form.guests}
                  onChange={(e) => setForm({ ...form, guests: Number(e.target.value) })}
                >
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-stone-500">Room type</span>
                <select
                  className={inputCls}
                  value={form.roomType}
                  onChange={(e) => setForm({ ...form, roomType: e.target.value })}
                >
                  <option value="">Choose a room…</option>
                  {hotel.room_types.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="mt-5 rounded-xl bg-stone-50 p-4 text-sm">
              {Number(hotel.monthly_fee) > 0 && (
                <div className="mb-3 flex gap-2">
                  {(['nightly', 'monthly'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setForm({ ...form, stayType: t })}
                      className={`flex-1 rounded-lg border px-3 py-2 text-xs font-semibold capitalize transition ${
                        form.stayType === t
                          ? 'border-teal-700 bg-teal-700 text-white'
                          : 'border-stone-200 bg-white text-stone-600 hover:border-stone-400'
                      }`}
                    >
                      {t === 'nightly'
                        ? `Nightly · ${inr(Number(hotel.price_per_night))}`
                        : `Monthly · ${inr(Number(hotel.monthly_fee))}/mo`}
                    </button>
                  ))}
                </div>
              )}
              <div className="flex items-center justify-between text-stone-600">
                <span>
                  {useMonthly
                    ? `${inr(Number(hotel.monthly_fee))} × ${months} month${months === 1 ? '' : 's'}`
                    : `${inr(Number(hotel.price_per_night))} × ${nights || 0} night${nights === 1 ? '' : 's'}`}
                </span>
                <span>{inr(useMonthly ? months * Number(hotel.monthly_fee) : Number(hotel.price_per_night) * (nights || 0))}</span>
              </div>
              <div className="mt-2 flex items-center justify-between border-t border-stone-200 pt-2 text-base font-semibold text-stone-900">
                <span>Total</span>
                <span>{inr(total)}</span>
              </div>
            </div>

            {error && (
              <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
            )}

            <button
              onClick={submit}
              disabled={submitting}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-teal-700 py-3 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {submitting ? 'Confirming…' : `Confirm booking · ${inr(total)}`}
            </button>
            <p className="mt-3 text-center text-xs text-stone-400">
              You won't be charged until you arrive. Free cancellation where marked.
            </p>
          </div>
        )}
      </div>
    </Modal>
  );
}

export function DetailModal({
  hotel,
  onClose,
  onBook,
  onViewed,
}: {
  hotel: Hotel | null;
  onClose: () => void;
  onBook: (h: Hotel) => void;
  onViewed?: (h: Hotel) => void;
}) {
  const [activeImg, setActiveImg] = useState(0);
  const [recordedId, setRecordedId] = useState<number | null>(null);
  const [reviews, setReviews] = useState<HostelReview[] | null>(null);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewForm, setReviewForm] = useState({ name: '', rating: 5, comment: '' });
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  useEffect(() => {
    if (!hotel) return;
    setReviews(null);
    setShowReviewForm(false);
    setReviewError(null);
    fetchHostelReviews(hotel.id)
      .then(setReviews)
      .catch(() => setReviews([]));
  }, [hotel]);

  const submitReview = async () => {
    if (!hotel) return;
    setReviewError(null);
    if (!reviewForm.name.trim()) return setReviewError('Please enter your name.');
    if (reviewForm.comment.trim().length < 10) return setReviewError('Please write at least 10 characters.');
    setReviewBusy(true);
    try {
      await addHostelReview({
        hostel_id: hotel.id,
        guest_name: reviewForm.name.trim(),
        guest_email: null,
        rating: reviewForm.rating,
        comment: reviewForm.comment.trim(),
      });
      const fresh = await fetchHostelReviews(hotel.id);
      setReviews(fresh);
      setReviewForm({ name: '', rating: 5, comment: '' });
      setShowReviewForm(false);
    } catch {
      setReviewError('Could not save your review. Please try again.');
    } finally {
      setReviewBusy(false);
    }
  };

  if (!hotel) return null;
  const images = [hotel.image, ...hotel.gallery];

  return (
    <Modal open={!!hotel} onClose={onClose} wide>
      <div className="relative">
        <CloseButton onClose={onClose} />
        <div className="aspect-[16/9] w-full overflow-hidden rounded-t-2xl">
          <img src={images[activeImg]} alt={hotel.name} className="h-full w-full object-cover" />
        </div>
        <div className="flex gap-2 px-6 pt-3">
          {images.map((img, i) => (
            <button
              key={img}
              onClick={() => setActiveImg(i)}
              className={`h-14 w-20 overflow-hidden rounded-lg border-2 transition ${
                i === activeImg ? 'border-teal-700' : 'border-transparent opacity-70 hover:opacity-100'
              }`}
            >
              <img src={img} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
        <div className="grid gap-6 p-6 sm:grid-cols-[1.5fr_1fr]">
          <div>
            <Stars n={hotel.stars} />
            <h3 className="mt-1 text-2xl font-semibold text-stone-900">{hotel.name}</h3>
            <p className="flex items-center gap-1 text-sm text-stone-500">
              <MapPin className="h-4 w-4" /> {hotel.address}
            </p>
            <p className="mt-4 flex items-center gap-2">
              <span className="flex items-center gap-1 rounded-lg bg-teal-700 px-2 py-1 text-sm font-bold text-white">
                <Star className="h-3.5 w-3.5 fill-white" /> {Number(hotel.rating).toFixed(1)}
              </span>
              <span className="text-sm text-stone-600">
                {hotel.reviews_count.toLocaleString()} verified reviews
              </span>
            </p>
            <p className="mt-4 text-sm leading-relaxed text-stone-700">{hotel.description}</p>
            <h4 className="mt-6 text-sm font-semibold text-stone-900">Most popular amenities</h4>
            <div className="mt-3">
              <AmenitiesList amenities={hotel.amenities.slice(0, 6)} />
            </div>

            <div className="mt-8 border-t border-stone-100 pt-6">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold text-stone-900">Customer reviews</h4>
                <button
                  onClick={() => setShowReviewForm(!showReviewForm)}
                  className="rounded-lg border border-teal-700 px-3 py-1.5 text-xs font-semibold text-teal-700 transition hover:bg-teal-700 hover:text-white"
                >
                  {showReviewForm ? 'Cancel' : 'Write a review'}
                </button>
              </div>

              {showReviewForm && (
                <div className="mt-4 rounded-xl border border-stone-200 bg-stone-50 p-4">
                  <div className="mb-3 flex gap-2">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button key={n} onClick={() => setReviewForm({ ...reviewForm, rating: n })} aria-label={`${n} star`}>
                        <Star
                          className={`h-6 w-6 ${n <= reviewForm.rating ? 'fill-amber-400 text-amber-400' : 'text-stone-300'}`}
                        />
                      </button>
                    ))}
                  </div>
                  <input
                    className={`${inputCls} mb-2`}
                    placeholder="Your name"
                    value={reviewForm.name}
                    onChange={(e) => setReviewForm({ ...reviewForm, name: e.target.value })}
                  />
                  <textarea
                    className={inputCls}
                    rows={3}
                    placeholder="How was your stay? Cleanliness, staff, food, location…"
                    value={reviewForm.comment}
                    onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                  />
                  {reviewError && <p className="mt-2 text-xs text-red-700">{reviewError}</p>}
                  <button
                    onClick={submitReview}
                    disabled={reviewBusy}
                    className="mt-3 flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:opacity-60"
                  >
                    {reviewBusy && <Loader2 className="h-4 w-4 animate-spin" />}
                    Submit review
                  </button>
                </div>
              )}

              <div className="mt-4 space-y-3">
                {reviews === null ? (
                  <p className="text-sm text-stone-500">Loading reviews…</p>
                ) : reviews.length === 0 ? (
                  <p className="text-sm text-stone-500">No reviews yet — be the first to share your experience.</p>
                ) : (
                  reviews.map((r) => (
                    <div key={r.id} className="rounded-xl border border-stone-200 p-4">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-semibold text-stone-900">{r.guest_name}</p>
                        <span className="flex items-center gap-0.5">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              className={`h-3.5 w-3.5 ${i < r.rating ? 'fill-amber-400 text-amber-400' : 'text-stone-300'}`}
                            />
                          ))}
                        </span>
                      </div>
                      <p className="mt-1.5 text-sm text-stone-600">{r.comment}</p>
                      <p className="mt-1 text-xs text-stone-400">
                        {new Date(r.created_at).toLocaleDateString('en-IN', { dateStyle: 'medium' })}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
          <div className="rounded-2xl border border-stone-200 p-5">
            <p className="text-sm text-stone-500">from</p>
            <p className="text-3xl font-bold text-stone-900">
              {inr(Number(hotel.price_per_night))}
              <span className="text-base font-normal text-stone-500"> /night</span>
            </p>
            {Number(hotel.monthly_fee) > 0 && (
              <p className="mt-1 text-sm font-medium text-teal-700">
                Monthly stay: {inr(Number(hotel.monthly_fee))}/month
              </p>
            )}
            <ul className="mt-4 space-y-2 text-sm">
              {hotel.free_cancellation && (
                <li className="flex items-center gap-2 text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" /> Free cancellation
                </li>
              )}
              {hotel.breakfast_included && (
                <li className="flex items-center gap-2 text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" /> Breakfast included
                </li>
              )}
              <li className="text-stone-600">{hotel.room_types.join(' · ')}</li>
            </ul>
            <button
              onClick={() => onBook(hotel)}
              className="mt-5 w-full rounded-lg bg-teal-700 py-3 text-sm font-semibold text-white transition hover:bg-teal-800 active:scale-[0.98]"
            >
              Reserve a room
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
