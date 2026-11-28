export const FALLBACK_FOOD_IMG =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="450" viewBox="0 0 600 450"><rect width="600" height="450" fill="#F2EBE1"/><circle cx="300" cy="210" r="95" fill="#E6DACB"/><path d="M235 215c0-36 29-65 65-65s65 29 65 65H235z" fill="#C86D44" opacity="0.85"/><rect x="215" y="220" width="170" height="16" rx="8" fill="#5C4033"/><text x="300" y="310" font-family="Georgia, serif" font-size="22" fill="#5C4033" text-anchor="middle">Homemade Kitchen</text></svg>`
  );

export function formatCurrency(value) {
  const num = Number(value || 0);
  return `₹${num.toLocaleString('en-IN', {
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function todayDateStr() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatDateReadable(dateStr) {
  if (!dateStr) return '—';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateShort(dateStr) {
  if (!dateStr) return '—';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

export function buildUpiLink({ upiId, name, amount, note }) {
  if (!upiId) return '';
  const params = new URLSearchParams({
    pa: upiId,
    pn: name || 'Ghar Ka Khana',
    am: String(Number(amount || 0).toFixed(2)),
    cu: 'INR',
    tn: note || 'Homemade food order',
  });
  return `upi://pay?${params.toString()}`;
}

export function buildWhatsAppUrl(phone, text = '') {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '#';
  const full = digits.length === 10 ? `91${digits}` : digits;
  const encoded = text ? `?text=${encodeURIComponent(text)}` : '';
  return `https://wa.me/${full}${encoded}`;
}

export function buildTelUrl(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  return digits ? `tel:${digits}` : '#';
}

export const PAYMENT_METHOD_LABELS = {
  upi_before_delivery: 'Pay Online via UPI (Pre-pay)',
  cash_on_delivery: 'Cash on Delivery',
  upi_on_receiving: 'Pay via UPI on Receiving',
  cash_on_pickup: 'Cash on Pickup',
};

export const ORDER_STATUS_STYLES = {
  Placed: 'bg-amber-100 text-amber-800 border-amber-200',
  Confirmed: 'bg-sky-100 text-sky-800 border-sky-200',
  Preparing: 'bg-orange-100 text-orange-800 border-orange-200',
  Ready: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  'Ready for Pickup': 'bg-emerald-100 text-emerald-800 border-emerald-200',
  'Out for Delivery': 'bg-indigo-100 text-indigo-800 border-indigo-200',
  Delivered: 'bg-green-100 text-green-800 border-green-200',
  'Picked Up': 'bg-green-100 text-green-800 border-green-200',
  Completed: 'bg-[#EBF2EC] text-[#355E3B] border-[#C5DEC8]',
  Rejected: 'bg-rose-100 text-rose-800 border-rose-200',
  Cancelled: 'bg-stone-200 text-stone-700 border-stone-300',
};

export const PAYMENT_STATUS_STYLES = {
  Unpaid: 'bg-rose-50 text-rose-700 border-rose-200',
  'Awaiting Payment': 'bg-amber-50 text-amber-800 border-amber-200',
  'Payment Verification Pending': 'bg-purple-100 text-purple-800 border-purple-200',
  'Partially Paid': 'bg-sky-100 text-sky-800 border-sky-200',
  Paid: 'bg-[#EBF2EC] text-[#355E3B] border-[#C5DEC8]',
  Refunded: 'bg-stone-200 text-stone-700 border-stone-300',
};
