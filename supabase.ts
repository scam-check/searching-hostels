import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface Hotel {
  id: number;
  name: string;
  city: string;
  country: string;
  address: string;
  description: string;
  stars: number;
  rating: number;
  reviews_count: number;
  price_per_night: number;
  image: string;
  gallery: string[];
  amenities: string[];
  room_types: string[];
  property_types: string[];
  free_cancellation: boolean;
  breakfast_included: boolean;
  distance_from_center_km: number;
  monthly_fee: number | null;
  contact_phone: string | null;
  upi_id: string | null;
  upi_phone: string | null;
  upi_qr_url: string | null;
  badge: string | null;
}

export interface HostelView {
  id: string;
  hostel_id: number;
  viewer_email: string | null;
  viewed_at: string;
}

export async function recordHostelView(hostelId: number, viewerEmail: string | null, viewerUserId: string | null) {
  const { error } = await supabase.from('hostel_views').insert({
    hostel_id: hostelId,
    viewer_email: viewerEmail,
    viewer_user_id: viewerUserId,
  });
  if (error) throw error;
}

export async function fetchHostelViews(): Promise<HostelView[]> {
  const { data, error } = await supabase
    .from('hostel_views')
    .select('id, hostel_id, viewer_email, viewed_at')
    .order('viewed_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as HostelView[];
}

export interface HostelReview {
  id: string;
  hostel_id: number;
  guest_name: string;
  rating: number;
  comment: string;
  created_at: string;
}

export async function fetchHostelReviews(hostelId: number): Promise<HostelReview[]> {
  const { data, error } = await supabase
    .from('hostel_reviews')
    .select('id, hostel_id, guest_name, rating, comment, created_at')
    .eq('hostel_id', hostelId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as HostelReview[];
}

export async function addHostelReview(review: {
  hostel_id: number;
  guest_name: string;
  guest_email: string | null;
  rating: number;
  comment: string;
}) {
  const { error } = await supabase.from('hostel_reviews').insert(review);
  if (error) throw error;
}

export async function uploadHostelPhoto(file: File): Promise<string> {
  const ext = file.name.split('.').pop() ?? 'jpg';
  const path = `registrations/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage.from('hostel-photos').upload(path, file, {
    contentType: file.type,
    upsert: false,
  });
  if (error) throw error;
  return supabase.storage.from('hostel-photos').getPublicUrl(path).data.publicUrl;
}

export async function uploadUpiScanner(file: File): Promise<string> {
  const ext = file.name.split('.').pop() ?? 'png';
  const path = `upi-scanners/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage.from('hostel-photos').upload(path, file, {
    contentType: file.type,
    upsert: false,
  });
  if (error) throw error;
  return supabase.storage.from('hostel-photos').getPublicUrl(path).data.publicUrl;
}

export interface PaymentInsert {
  booking_id: string;
  hotel_id: number;
  guest_name: string;
  guest_phone: string;
  amount: number;
  method: 'online_upi' | 'offline';
  upi_reference: string | null;
}

export async function recordPayment(payment: PaymentInsert) {
  const { error } = await supabase.from('payments').insert(payment);
  if (error) throw error;
}

export interface BookingInsert {
  hotel_id: number;
  guest_name: string;
  guest_email: string;
  guest_phone: string;
  check_in: string;
  check_out: string;
  guests: number;
  room_type: string;
  nights: number;
  total_price: number;
  stay_type: 'nightly' | 'monthly';
}

export async function fetchHotels(): Promise<Hotel[]> {
  const { data, error } = await supabase
    .from('hotels')
    .select('*')
    .order('rating', { ascending: false });
  if (error) throw error;
  return (data ?? []) as Hotel[];
}

export async function createBooking(booking: BookingInsert): Promise<string | null> {
  const { data, error } = await supabase.from('bookings').insert(booking).select('id').maybeSingle();
  if (error) throw error;
  return (data as { id: string } | null)?.id ?? null;
}
