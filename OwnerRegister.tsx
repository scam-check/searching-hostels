import { useState } from 'react';
import { BedDouble, CheckCircle2, Loader2, Building2, IndianRupee, Info, ImagePlus, X, QrCode } from 'lucide-react';
import { supabase, uploadHostelPhoto, uploadUpiScanner } from '@/lib/supabase';
import { inr } from '@/components/HotelCard';
import { useAuth } from '@/lib/auth';

const inputCls =
  'w-full rounded-lg border border-stone-200 bg-white px-3 py-2.5 text-sm text-stone-900 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20';

interface FormState {
  hostelName: string;
  ownerName: string;
  phone: string;
  email: string;
  city: string;
  address: string;
  description: string;
  totalBeds: string;
  pricePerNight: string;
  monthlyFee: string;
  roomTypes: string;
  amenities: string;
  upiId: string;
  upiPhone: string;
  imageUrl: string;
}

const initialForm: FormState = {
  hostelName: '',
  ownerName: '',
  phone: '',
  email: '',
  city: '',
  address: '',
  description: '',
  totalBeds: '',
  pricePerNight: '',
  monthlyFee: '',
  roomTypes: 'Mixed Dorm, Female-only Dorm, Private Twin',
  amenities: 'Free WiFi, Lockers, Shared kitchen, Laundry',
  upiId: '',
  upiPhone: '',
  imageUrl: '',
};

const CITIES = [
  'Hyderabad', 'Warangal', 'Nizamabad', 'Karimnagar', 'Khammam',
  'Adilabad', 'Nirmal (Basara)', 'Nalgonda', 'Vikarabad', 'Other',
];

export default function OwnerRegister({ onBack }: { onBack: () => void }) {
  const { user } = useAuth();
  const [form, setForm] = useState<FormState>(initialForm);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [published, setPublished] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [qrFile, setQrFile] = useState<File | null>(null);
  const [qrPreview, setQrPreview] = useState<string | null>(null);

  const set = (patch: Partial<FormState>) => setForm({ ...form, ...patch });

  const pickPhoto = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) return setError('Please choose an image file (JPG, PNG, etc.).');
    if (file.size > 5 * 1024 * 1024) return setError('Photo must be under 5 MB.');
    setError(null);
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const clearPhoto = () => {
    setPhotoFile(null);
    setPhotoPreview(null);
  };

  const pickQr = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) return setError('Please choose an image file for the QR code (JPG, PNG).');
    if (file.size > 5 * 1024 * 1024) return setError('QR code image must be under 5 MB.');
    setError(null);
    setQrFile(file);
    setQrPreview(URL.createObjectURL(file));
  };

  const clearQr = () => {
    setQrFile(null);
    setQrPreview(null);
  };
  const phoneOk = /^[6-9]\d{9}$/.test(form.phone.replace(/\s/g, ''));
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email);
  const beds = Number(form.totalBeds);
  const night = Number(form.pricePerNight);
  const monthly = form.monthlyFee ? Number(form.monthlyFee) : 0;

  const submit = async () => {
    setError(null);
    if (!form.hostelName.trim()) return setError('Please enter your hostel name.');
    if (!form.ownerName.trim()) return setError('Please enter your name.');
    if (!phoneOk) return setError('Please enter a valid 10-digit Indian mobile number.');
    if (!emailOk) return setError('Please enter a valid email address.');
    if (!form.city.trim()) return setError('Please choose a city or district.');
    if (!form.address.trim()) return setError('Please enter the full street address.');
    if (!form.description.trim() || form.description.trim().length < 30)
      return setError('Please describe your hostel in at least 30 characters.');
    if (!Number.isInteger(beds) || beds <= 0) return setError('Please enter the total number of beds.');
    if (!Number.isFinite(night) || night <= 0) return setError('Please enter a valid per-night price in rupees.');

    setSubmitting(true);
    try {
      let imageUrl = form.imageUrl.trim() || null;
      let qrUrl: string | null = null;
      if (photoFile) {
        setUploading(true);
        try {
          imageUrl = await uploadHostelPhoto(photoFile);
        } finally {
          setUploading(false);
        }
      }
      if (qrFile) {
        setUploading(true);
        try {
          qrUrl = await uploadUpiScanner(qrFile);
        } finally {
          setUploading(false);
        }
      }
      const { data: inserted, error: insertError } = await supabase
        .from('hostel_registrations')
        .insert({
          hostel_name: form.hostelName.trim(),
          owner_name: form.ownerName.trim(),
          phone: form.phone.replace(/\s/g, ''),
          email: form.email.trim(),
          city: form.city,
          address: form.address.trim(),
          description: form.description.trim(),
          total_beds: beds,
          price_per_night: night,
          monthly_fee: monthly,
          room_types: form.roomTypes.split(',').map((s) => s.trim()).filter(Boolean),
          amenities: form.amenities.split(',').map((s) => s.trim()).filter(Boolean),
          image_url: imageUrl,
          upi_id: form.upiId.trim() || null,
          upi_phone: form.upiPhone.replace(/\s/g, '') || null,
          upi_qr_url: qrUrl,
        })
        .select('id')
        .maybeSingle();
      if (insertError) throw insertError;

      if (user && inserted?.id) {
        const { data: hotelId, error: publishError } = await supabase.rpc('publish_hostel', {
          p_registration_id: inserted.id,
        });
        if (publishError) throw publishError;
        setPublished(Number(hotelId) > 0);
      }
      setDone(true);
      window.scrollTo({ top: 0 });
    } catch {
      setError('Something went wrong while submitting. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div className="min-h-screen bg-stone-50">
        <div className="mx-auto max-w-2xl px-4 py-20 text-center">
          <CheckCircle2 className="mx-auto h-16 w-16 text-emerald-600" />
          <h1 className="mt-5 text-2xl font-semibold text-stone-900">Registration received</h1>
          <p className="mt-3 text-stone-600">
            {published ? (
              <>
                Congratulations! Your hostel <strong>{form.hostelName}</strong> is now <strong>live</strong> — guests
                can find and book it on the hostels page right away.
              </>
            ) : (
              <>
                Thank you, {form.ownerName.split(' ')[0]}. Your hostel <strong>{form.hostelName}</strong> has been
                submitted. Our team will verify the details and call you on {form.phone} within 2–3 working days.
                Once approved, your hostel goes live and guests can book it.
              </>
            )}
          </p>
          <div className="mx-auto mt-6 max-w-sm rounded-xl bg-white p-5 text-left text-sm shadow-sm">
            <p className="mb-2 font-semibold text-stone-900">What we received</p>
            <p className="flex justify-between py-1 text-stone-600"><span>Location</span><span className="font-medium">{form.city}</span></p>
            <p className="flex justify-between py-1 text-stone-600"><span>Total beds</span><span className="font-medium">{beds}</span></p>
            <p className="flex justify-between py-1 text-stone-600"><span>Per night</span><span className="font-medium">{inr(night)}</span></p>
            <p className="flex justify-between py-1 text-stone-600"><span>Monthly</span><span className="font-medium">{monthly > 0 ? `${inr(monthly)}/mo` : 'Not set'}</span></p>
          </div>
          <button
            onClick={onBack}
            className="mt-8 rounded-lg bg-teal-700 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800"
          >
            {published ? 'View it on the hostels page' : 'Back to hostels'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-50">
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <button onClick={onBack} className="mb-6 text-sm font-medium text-teal-700 hover:underline">
          ← Back to hostels
        </button>
        <h1 className="text-3xl font-bold text-stone-900">List your hostel with us</h1>
        <p className="mt-2 text-stone-600">
          Register your hostel in Telangana and reach thousands of backpackers and students looking for beds
          from ₹450 a night. Listing is free — we charge a small commission only on confirmed bookings.
        </p>

        <div className="mt-6 flex items-start gap-3 rounded-xl border border-teal-200 bg-teal-50 p-4 text-sm text-teal-900">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          {user ? (
            <p>
              You're signed in, so your hostel goes <strong>live instantly</strong> after submitting — guests will see
              it on the hostels page. You can manage it from your dashboard.
            </p>
          ) : (
            <p>
              Tip: <strong>sign in first</strong> and your hostel goes live instantly. Without an account, our team
              reviews the submission manually within 2–3 working days. You'll need: hostel name, contact details,
              full address, total bed count, per-night and monthly prices, room types and amenities.
            </p>
          )}
        </div>

        <div className="mt-8 space-y-8 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
          <section>
            <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-stone-500">
              <Building2 className="h-4 w-4" /> Hostel details
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block sm:col-span-2">
                <span className="mb-1 block text-xs font-medium text-stone-500">Hostel name *</span>
                <input className={inputCls} value={form.hostelName} onChange={(e) => set({ hostelName: e.target.value })} placeholder="e.g. Sunrise Backpackers Hostel" />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-stone-500">City / district *</span>
                <select className={inputCls} value={form.city} onChange={(e) => set({ city: e.target.value })}>
                  <option value="">Choose…</option>
                  {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-stone-500">Full street address *</span>
                <input className={inputCls} value={form.address} onChange={(e) => set({ address: e.target.value })} placeholder="Door no, street, area, pincode" />
              </label>
              <label className="block sm:col-span-2">
                <span className="mb-1 block text-xs font-medium text-stone-500">Description * (min 30 characters)</span>
                <textarea className={inputCls} rows={3} value={form.description} onChange={(e) => set({ description: e.target.value })} placeholder="What makes your hostel special? Mention the vibe, location highlights, food, events…" />
              </label>
            </div>
          </section>

          <section>
            <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-stone-500">
              <BedDouble className="h-4 w-4" /> Beds & rooms
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-stone-500">Total beds *</span>
                <input type="number" min={1} className={inputCls} value={form.totalBeds} onChange={(e) => set({ totalBeds: e.target.value })} placeholder="e.g. 24" />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-stone-500">Room types (comma separated)</span>
                <input className={inputCls} value={form.roomTypes} onChange={(e) => set({ roomTypes: e.target.value })} placeholder="Mixed Dorm, Female-only Dorm, Private Twin" />
              </label>
            </div>
          </section>

          <section>
            <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-stone-500">
              <IndianRupee className="h-4 w-4" /> Pricing (in rupees)
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-stone-500">Price per night *</span>
                <input type="number" min={1} className={inputCls} value={form.pricePerNight} onChange={(e) => set({ pricePerNight: e.target.value })} placeholder="e.g. 600" />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-stone-500">Monthly fee (optional)</span>
                <input type="number" min={0} className={inputCls} value={form.monthlyFee} onChange={(e) => set({ monthlyFee: e.target.value })} placeholder="e.g. 6500" />
              </label>
            </div>
          </section>

          <section>
            <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-stone-500">
              <QrCode className="h-4 w-4" /> Receive payments (UPI)
            </h2>
            <p className="mb-4 rounded-lg bg-stone-50 px-3 py-2 text-xs text-stone-600">
              Guests who reserve a room can pay you online. Add your UPI ID, the phone number linked to your UPI app,
              and upload your UPI scanner (QR code) image from GPay / PhonePe / Paytm — payments and payment messages
              will come straight to this phone.
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-stone-500">UPI ID (optional)</span>
                <input className={inputCls} value={form.upiId} onChange={(e) => set({ upiId: e.target.value })} placeholder="e.g. yourname@okhdfcbank" />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-stone-500">UPI phone number (optional)</span>
                <input type="tel" className={inputCls} value={form.upiPhone} onChange={(e) => set({ upiPhone: e.target.value })} placeholder="10-digit UPI mobile" />
              </label>
              <div className="sm:col-span-2">
                <span className="mb-1 flex items-center gap-1 text-xs font-medium text-stone-500">
                  <ImagePlus className="h-3.5 w-3.5" /> Upload your UPI scanner / QR code (optional, max 5 MB)
                </span>
                {qrPreview ? (
                  <div className="flex items-center gap-3 rounded-lg border border-stone-200 bg-stone-50 p-3">
                    <img src={qrPreview} alt="UPI QR preview" className="h-24 w-24 rounded-lg object-contain" />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-stone-700">{qrFile?.name}</p>
                      <p className="text-xs text-stone-400">Guests will scan this to pay you.</p>
                      <button onClick={clearQr} className="mt-1 flex items-center gap-1 text-xs font-medium text-red-600 hover:underline">
                        <X className="h-3.5 w-3.5" /> Remove QR code
                      </button>
                    </div>
                  </div>
                ) : (
                  <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed border-stone-300 bg-stone-50 px-4 py-6 text-sm text-stone-500 transition hover:border-teal-600 hover:text-teal-700">
                    <QrCode className="h-4 w-4" /> Choose your UPI QR code image
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => pickQr(e.target.files?.[0])}
                    />
                  </label>
                )}
              </div>
            </div>
          </section>

          <section>
            <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-stone-500">
              <Info className="h-4 w-4" /> Your contact & extras
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-stone-500">Owner name *</span>
                <input className={inputCls} value={form.ownerName} onChange={(e) => set({ ownerName: e.target.value })} placeholder="Your full name" />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-stone-500">Mobile number *</span>
                <input className={inputCls} value={form.phone} onChange={(e) => set({ phone: e.target.value })} placeholder="10-digit mobile" />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-stone-500">Email *</span>
                <input type="email" className={inputCls} value={form.email} onChange={(e) => set({ email: e.target.value })} placeholder="you@example.com" />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-stone-500">Photo URL (optional)</span>
                <input className={inputCls} value={form.imageUrl} onChange={(e) => set({ imageUrl: e.target.value })} placeholder="Link to a photo of your hostel" />
              </label>
              <div className="sm:col-span-2">
                <span className="mb-1 flex items-center gap-1 text-xs font-medium text-stone-500">
                  <ImagePlus className="h-3.5 w-3.5" /> Or upload a photo (optional, max 5 MB)
                </span>
                {photoPreview ? (
                  <div className="flex items-center gap-3 rounded-lg border border-stone-200 bg-stone-50 p-3">
                    <img src={photoPreview} alt="Hostel preview" className="h-16 w-24 rounded-lg object-cover" />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-stone-700">{photoFile?.name}</p>
                      <button onClick={clearPhoto} className="mt-1 flex items-center gap-1 text-xs font-medium text-red-600 hover:underline">
                        <X className="h-3.5 w-3.5" /> Remove photo
                      </button>
                    </div>
                  </div>
                ) : (
                  <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed border-stone-300 bg-stone-50 px-4 py-6 text-sm text-stone-500 transition hover:border-teal-600 hover:text-teal-700">
                    {uploading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" /> Uploading…
                      </>
                    ) : (
                      <>
                        <ImagePlus className="h-4 w-4" /> Choose a photo from your device
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => pickPhoto(e.target.files?.[0])}
                    />
                  </label>
                )}
                <p className="mt-1 text-xs text-stone-400">Adding a photo gets your hostel booked faster.</p>
              </div>
              <label className="block sm:col-span-2">
                <span className="mb-1 block text-xs font-medium text-stone-500">Amenities (comma separated)</span>
                <input className={inputCls} value={form.amenities} onChange={(e) => set({ amenities: e.target.value })} placeholder="Free WiFi, Lockers, Shared kitchen, Laundry" />
              </label>
            </div>
          </section>

          {error && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

          <button
            onClick={submit}
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-teal-700 py-3.5 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {submitting ? 'Submitting…' : 'Submit registration'}
          </button>
        </div>
      </div>
    </div>
  );
}
