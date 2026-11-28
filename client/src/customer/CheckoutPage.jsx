import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import {
  CheckCircle2,
  Clock,
  Home,
  Lock,
  Truck,
  Upload,
} from 'lucide-react';
import api from '../services/api';
import { useCart } from '../context/CartContext';
import { useSettings } from '../context/SettingsContext';
import UpiPaymentBox from '../components/UpiPaymentBox';
import {
  formatCurrency,
  formatDateReadable,
  todayDateStr,
} from '../utils/formatters';

const checkoutSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name'),
  phone: z
    .string()
    .trim()
    .transform((v) => v.replace(/\D/g, '').slice(-10))
    .refine((v) => /^[6-9]\d{9}$/.test(v), 'Enter a valid 10-digit mobile number'),
  apartment: z.string().optional().default(''),
  tower: z.string().optional().default(''),
  flatNumber: z.string().optional().default(''),
  scheduledDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Please choose a date'),
  timeSlot: z.string().min(2, 'Please choose a time slot'),
  specialInstructions: z.string().max(1000).optional().default(''),
  paymentMethod: z.enum([
    'upi_before_delivery',
    'cash_on_delivery',
    'upi_on_receiving',
    'cash_on_pickup',
  ]),
  utrNumber: z.string().max(80).optional().default(''),
});

export default function CheckoutPage() {
  const {
    items,
    fulfillmentType,
    setFulfillmentType,
    subtotal,
    clearCart,
    maxAdvanceDays,
  } = useCart();
  const { settings } = useSettings();
  const navigate = useNavigate();

  const [earliestInfo, setEarliestInfo] = useState({
    earliestDate: todayDateStr(),
    maxAdvanceDays: 0,
  });
  const [paymentProofUrl, setPaymentProofUrl] = useState('');
  const [uploadingProof, setUploadingProof] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [idempotencyKey] = useState(() =>
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random()}`
  );

  const apartments = useMemo(
    () => settings?.allowedApartments || ['Green Valley Residency'],
    [settings]
  );
  const towers = useMemo(
    () => settings?.allowedTowers || ['Tower A', 'Tower B', 'Tower C', 'Tower D'],
    [settings]
  );
  const timeSlots = useMemo(() => {
    if (fulfillmentType === 'pickup') {
      return settings?.pickupTimeSlots || ['11:30 AM - 1:00 PM', '4:00 PM - 5:30 PM'];
    }
    return settings?.deliveryTimeSlots || ['12:00 PM - 1:30 PM', '4:30 PM - 6:00 PM'];
  }, [settings, fulfillmentType]);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      name: '',
      phone: '',
      apartment: apartments[0] || '',
      tower: towers[0] || '',
      flatNumber: '',
      scheduledDate: todayDateStr(),
      timeSlot: timeSlots[0] || '',
      specialInstructions: '',
      paymentMethod:
        fulfillmentType === 'delivery' ? 'cash_on_delivery' : 'cash_on_pickup',
      utrNumber: '',
    },
  });

  const selectedPayment = watch('paymentMethod');

  // Keep apartment, tower, slot & payment method synced with settings/fulfillment
  useEffect(() => {
    if (apartments.length > 0) setValue('apartment', apartments[0]);
    if (towers.length > 0) setValue('tower', towers[0]);
  }, [apartments, towers, setValue]);

  useEffect(() => {
    if (timeSlots.length > 0) setValue('timeSlot', timeSlots[0]);
    if (fulfillmentType === 'delivery' && selectedPayment === 'cash_on_pickup') {
      setValue('paymentMethod', 'cash_on_delivery');
    }
    if (fulfillmentType === 'pickup' && selectedPayment === 'cash_on_delivery') {
      setValue('paymentMethod', 'cash_on_pickup');
    }
  }, [fulfillmentType, timeSlots, selectedPayment, setValue]);

  // Query backend for authoritative earliest available date
  useEffect(() => {
    if (items.length === 0) return;
    api
      .post('/orders/earliest-date', {
        productIds: items.map((i) => i.productId),
        fulfillmentType,
      })
      .then(({ data }) => {
        setEarliestInfo(data);
        setValue('scheduledDate', data.earliestDate);
      })
      .catch(() => {});
  }, [items, fulfillmentType, setValue]);

  if (items.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-4">
        <h2 className="font-display text-2xl font-bold text-[#3E2A20]">
          Your basket is empty
        </h2>
        <Link
          to="/products"
          className="inline-block px-5 py-2.5 rounded-xl bg-[#C86D44] text-white text-sm font-semibold"
        >
          Browse Menu
        </Link>
      </div>
    );
  }

  const deliveryCharge =
    fulfillmentType === 'delivery' ? Number(settings?.deliveryCharge || 0) : 0;
  const totalAmount = subtotal + deliveryCharge;

  const handleProofUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('proof', file);
    setUploadingProof(true);
    try {
      const { data } = await api.post('/orders/upload-proof', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setPaymentProofUrl(data.url);
      toast.success('Payment screenshot uploaded!');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploadingProof(false);
    }
  };

  const onSubmit = async (form) => {
    if (fulfillmentType === 'delivery' && (!form.tower || !form.flatNumber.trim())) {
      toast.error('Please enter your Tower/Block and Flat Number for home delivery.');
      return;
    }

    if (form.scheduledDate < earliestInfo.earliestDate) {
      toast.error(
        `Earliest available date for your items is ${formatDateReadable(earliestInfo.earliestDate)}.`
      );
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post('/orders', {
        customerInfo: {
          name: form.name,
          phone: form.phone,
          apartment: form.apartment,
          tower: form.tower,
          flatNumber: form.flatNumber,
        },
        items: items.map((i) => ({
          productId: i.productId,
          quantity: i.quantity,
        })),
        fulfillmentType,
        scheduledDate: form.scheduledDate,
        timeSlot: form.timeSlot,
        specialInstructions: form.specialInstructions,
        paymentMethod: form.paymentMethod,
        utrNumber: form.utrNumber,
        paymentProofUrl,
        idempotencyKey,
      });

      clearCart();
      toast.success('Order placed successfully!');
      navigate(`/order-confirmation/${data.order.orderId}`, {
        state: { order: data.order },
      });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const paymentOptions = [
    {
      id: 'upi_before_delivery',
      title: 'Pay Online Before Delivery (UPI)',
      desc: 'Pay now via UPI QR / UPI ID and enter UTR or screenshot.',
      visible: true,
    },
    {
      id: 'cash_on_delivery',
      title: 'Cash on Delivery',
      desc: 'Pay cash when the owner personally delivers to your flat.',
      visible: fulfillmentType === 'delivery',
    },
    {
      id: 'upi_on_receiving',
      title: 'Pay via UPI Upon Receiving',
      desc: 'Scan and pay via UPI when your order is ready or delivered.',
      visible: true,
    },
    {
      id: 'cash_on_pickup',
      title: 'Cash on Pickup',
      desc: 'Pay cash when collecting your order from our flat.',
      visible: fulfillmentType === 'pickup',
    },
  ].filter((o) => o.visible);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <h1 className="font-display text-3xl font-bold text-[#3E2A20]">
          Simple Resident Checkout
        </h1>
        <p className="text-sm text-[#6E5649] mt-1">
          No account or password needed — just tell us where in the community to bring your order.
        </p>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
      >
        {/* Left Column */}
        <div className="lg:col-span-7 space-y-6">
          {/* 1. Fulfillment Mode */}
          <div className="bg-white border border-[#E6DACB] rounded-2xl p-5 sm:p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#3E2A20]">
              1. Delivery or Self Pickup
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {settings?.deliveryEnabled !== false && (
                <button
                  type="button"
                  onClick={() => setFulfillmentType('delivery')}
                  className={`p-4 rounded-xl border text-left cursor-pointer transition-colors ${
                    fulfillmentType === 'delivery'
                      ? 'border-[#C86D44] bg-[#C86D44]/10'
                      : 'border-[#E6DACB] hover:bg-[#FAF7F2]'
                  }`}
                >
                  <div className="flex items-center gap-2 font-semibold text-sm text-[#3E2A20]">
                    <Truck className="w-4 h-4 text-[#C86D44]" />
                    Home Delivery (By Owner)
                  </div>
                  <p className="text-xs text-[#6E5649] mt-1">
                    Delivered personally to your apartment flat.
                  </p>
                </button>
              )}

              {settings?.pickupEnabled !== false && (
                <button
                  type="button"
                  onClick={() => setFulfillmentType('pickup')}
                  className={`p-4 rounded-xl border text-left cursor-pointer transition-colors ${
                    fulfillmentType === 'pickup'
                      ? 'border-[#C86D44] bg-[#C86D44]/10'
                      : 'border-[#E6DACB] hover:bg-[#FAF7F2]'
                  }`}
                >
                  <div className="flex items-center gap-2 font-semibold text-sm text-[#3E2A20]">
                    <Home className="w-4 h-4 text-[#C86D44]" />
                    Self Pickup
                  </div>
                  <p className="text-xs text-[#6E5649] mt-1">
                    Collect directly from our kitchen flat.
                  </p>
                </button>
              )}
            </div>

            {fulfillmentType === 'delivery' ? (
              <div className="bg-[#EBF2EC] border border-[#C5DEC8] rounded-xl px-4 py-3 text-xs sm:text-sm text-[#2F4F34] font-medium">
                Your order will be personally delivered by us within our apartment community.
              </div>
            ) : (
              <div className="bg-[#F2EBE1] border border-[#E6DACB] rounded-xl px-4 py-3 text-xs sm:text-sm text-[#3E2A20]">
                <strong>Pickup Location:</strong>{' '}
                {settings?.pickupLocation || settings?.address}
              </div>
            )}
          </div>

          {/* 2. Resident Details */}
          <div className="bg-white border border-[#E6DACB] rounded-2xl p-5 sm:p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#3E2A20]">
              2. Your Details
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#5C4033] mb-1">
                  Full Name *
                </label>
                <input
                  {...register('name')}
                  placeholder="e.g. Priya Nair"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6DACB] text-sm focus:outline-none focus:border-[#C86D44]"
                />
                {errors.name && (
                  <p className="text-xs text-rose-600 mt-1">{errors.name.message}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#5C4033] mb-1">
                  Mobile Number (WhatsApp / Call) *
                </label>
                <input
                  {...register('phone')}
                  placeholder="10-digit mobile number"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6DACB] text-sm focus:outline-none focus:border-[#C86D44]"
                />
                {errors.phone && (
                  <p className="text-xs text-rose-600 mt-1">{errors.phone.message}</p>
                )}
              </div>
            </div>

            {fulfillmentType === 'delivery' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
                <div>
                  <label className="block text-xs font-semibold text-[#5C4033] mb-1">
                    Apartment Community *
                  </label>
                  <select
                    {...register('apartment')}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6DACB] text-sm bg-white focus:outline-none focus:border-[#C86D44]"
                  >
                    {apartments.map((apt) => (
                      <option key={apt} value={apt}>
                        {apt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#5C4033] mb-1">
                    Tower / Block *
                  </label>
                  <select
                    {...register('tower')}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6DACB] text-sm bg-white focus:outline-none focus:border-[#C86D44]"
                  >
                    {towers.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#5C4033] mb-1">
                    Flat Number *
                  </label>
                  <input
                    {...register('flatNumber')}
                    placeholder="e.g. B-704"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6DACB] text-sm focus:outline-none focus:border-[#C86D44]"
                  />
                </div>
              </div>
            )}
          </div>

          {/* 3. Schedule Date & Time */}
          <div className="bg-white border border-[#E6DACB] rounded-2xl p-5 sm:p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#3E2A20]">
              3. Preferred {fulfillmentType === 'delivery' ? 'Delivery' : 'Pickup'} Date &amp; Time
            </h2>

            {(earliestInfo.maxAdvanceDays > 0 || maxAdvanceDays > 0) && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-950 flex items-start gap-2">
                <Clock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <span>
                  Because your basket includes advance-order items (up to{' '}
                  <strong>{Math.max(earliestInfo.maxAdvanceDays, maxAdvanceDays)} day(s)</strong>{' '}
                  notice), the earliest available date is{' '}
                  <strong>{formatDateReadable(earliestInfo.earliestDate)}</strong>.
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#5C4033] mb-1">
                  {fulfillmentType === 'delivery' ? 'Delivery Date' : 'Pickup Date'} *
                </label>
                <input
                  type="date"
                  min={earliestInfo.earliestDate}
                  {...register('scheduledDate')}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6DACB] text-sm focus:outline-none focus:border-[#C86D44]"
                />
                {errors.scheduledDate && (
                  <p className="text-xs text-rose-600 mt-1">
                    {errors.scheduledDate.message}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#5C4033] mb-1">
                  Preferred Time Slot *
                </label>
                <select
                  {...register('timeSlot')}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6DACB] text-sm bg-white focus:outline-none focus:border-[#C86D44]"
                >
                  {timeSlots.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
                {errors.timeSlot && (
                  <p className="text-xs text-rose-600 mt-1">{errors.timeSlot.message}</p>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5C4033] mb-1">
                Special Instructions (spice level, doorbell note, gift note, etc.)
              </label>
              <textarea
                rows={2}
                {...register('specialInstructions')}
                placeholder="Any preferences or delivery notes for us..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6DACB] text-sm focus:outline-none focus:border-[#C86D44]"
              />
            </div>
          </div>

          {/* 4. Payment Method */}
          <div className="bg-white border border-[#E6DACB] rounded-2xl p-5 sm:p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#3E2A20]">
              4. Payment Method
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {paymentOptions.map((opt) => (
                <label
                  key={opt.id}
                  className={`p-3.5 rounded-xl border cursor-pointer transition-colors flex items-start gap-3 ${
                    selectedPayment === opt.id
                      ? 'border-[#C86D44] bg-[#C86D44]/10'
                      : 'border-[#E6DACB] hover:bg-[#FAF7F2]'
                  }`}
                >
                  <input
                    type="radio"
                    value={opt.id}
                    {...register('paymentMethod')}
                    className="mt-1 accent-[#C86D44]"
                  />
                  <div>
                    <p className="text-sm font-semibold text-[#3E2A20]">{opt.title}</p>
                    <p className="text-xs text-[#6E5649] mt-0.5">{opt.desc}</p>
                  </div>
                </label>
              ))}
            </div>

            {selectedPayment === 'upi_before_delivery' && (
              <div className="space-y-4 pt-2">
                <UpiPaymentBox
                  upiId={settings?.upiId}
                  upiQrUrl={settings?.upiQrUrl}
                  recipientName={settings?.paymentRecipientName}
                  amount={totalAmount}
                  instructions={settings?.paymentInstructions}
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#FAF7F2] border border-[#E6DACB] rounded-2xl p-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#5C4033] mb-1">
                      UTR / UPI Reference Number (Optional)
                    </label>
                    <input
                      {...register('utrNumber')}
                      placeholder="e.g. 429104882103"
                      className="w-full px-3 py-2 rounded-xl border border-[#E6DACB] bg-white text-sm focus:outline-none focus:border-[#C86D44]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#5C4033] mb-1">
                      Upload Payment Screenshot (Optional)
                    </label>
                    <label className="flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-dashed border-[#C86D44] bg-white text-xs font-semibold text-[#C86D44] cursor-pointer hover:bg-[#FAF7F2]">
                      <Upload className="w-4 h-4" />
                      {uploadingProof
                        ? 'Uploading...'
                        : paymentProofUrl
                          ? 'Screenshot Attached ✓'
                          : 'Choose Image'}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={handleProofUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                  <p className="sm:col-span-2 text-[11px] text-[#6E5649]">
                    Note: Online payments are manually verified by the owner before confirming paid status.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column Order Summary */}
        <div className="lg:col-span-5 bg-white border border-[#E6DACB] rounded-3xl p-6 space-y-5 sticky top-24 shadow-xs">
          <h2 className="font-display text-xl font-bold text-[#3E2A20]">
            Basket Summary ({items.length} item{items.length > 1 ? 's' : ''})
          </h2>

          <div className="divide-y divide-[#F2EBE1] max-h-72 overflow-y-auto pr-1">
            {items.map((it) => (
              <div key={it.productId} className="py-3 flex justify-between gap-3 text-sm">
                <div>
                  <p className="font-semibold text-[#3E2A20]">
                    {it.name} × {it.quantity}
                  </p>
                  <p className="text-xs text-[#6E5649]">
                    {formatCurrency(it.price)} / {it.unit}
                  </p>
                </div>
                <span className="font-semibold text-[#3E2A20] shrink-0">
                  {formatCurrency(it.price * it.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="border-t border-[#E6DACB] pt-4 space-y-2 text-sm">
            <div className="flex justify-between text-[#5C4033]">
              <span>Subtotal</span>
              <span>{formatCurrency(subtotal)}</span>
            </div>
            <div className="flex justify-between text-[#5C4033]">
              <span>{fulfillmentType === 'delivery' ? 'Community Delivery' : 'Self Pickup'}</span>
              <span>{deliveryCharge > 0 ? formatCurrency(deliveryCharge) : 'Free'}</span>
            </div>
            <div className="flex justify-between text-lg font-bold text-[#3E2A20] pt-2 border-t border-[#F2EBE1]">
              <span>Total Payable</span>
              <span className="text-[#C86D44]">{formatCurrency(totalAmount)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-4 rounded-2xl bg-[#C86D44] hover:bg-[#A95430] disabled:opacity-50 text-white font-semibold text-base flex items-center justify-center gap-2 shadow-sm cursor-pointer transition-colors"
          >
            <CheckCircle2 className="w-5 h-5" />
            {submitting ? 'Placing Order...' : `Place Order • ${formatCurrency(totalAmount)}`}
          </button>

          <p className="text-[11px] text-center text-[#6E5649] flex items-center justify-center gap-1">
            <Lock className="w-3 h-3" />
            Prices &amp; dates verified directly with our kitchen
          </p>
        </div>
      </form>
    </div>
  );
}
