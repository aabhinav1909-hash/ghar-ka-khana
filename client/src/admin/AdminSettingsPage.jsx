import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Lock, Save, Upload, UserCog } from 'lucide-react';
import api from '../services/api';
import { useSettings } from '../context/SettingsContext';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

const DAYS_OF_WEEK = [
  { id: 0, label: 'Sun' },
  { id: 1, label: 'Mon' },
  { id: 2, label: 'Tue' },
  { id: 3, label: 'Wed' },
  { id: 4, label: 'Thu' },
  { id: 5, label: 'Fri' },
  { id: 6, label: 'Sat' },
];

export default function AdminSettingsPage() {
  const { refreshSettings } = useSettings();
  const { admin, refreshProfile } = useAuth();
  const { t } = useLanguage();
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);

  const [accountForm, setAccountForm] = useState({
    name: admin?.name || '',
    email: admin?.email || '',
    phone: admin?.phone || '',
    currentPassword: '',
  });
  const [savingAccount, setSavingAccount] = useState(false);

  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
  });
  const [changingPass, setChangingPass] = useState(false);

  useEffect(() => {
    if (admin) {
      setAccountForm((prev) => ({
        ...prev,
        name: admin.name || '',
        email: admin.email || '',
        phone: admin.phone || '',
      }));
    }
  }, [admin]);

  useEffect(() => {
    api
      .get('/settings')
      .then(({ data }) => {
        const s = data.settings;
        setForm({
          ...s,
          allowedApartmentsText: (s.allowedApartments || []).join(', '),
          allowedTowersText: (s.allowedTowers || []).join(', '),
          deliveryTimeSlotsText: (s.deliveryTimeSlots || []).join(', '),
          pickupTimeSlotsText: (s.pickupTimeSlots || []).join(', '),
          blockedDeliveryDatesText: (s.blockedDeliveryDates || []).join(', '),
          holidaysText: (s.holidays || []).map((h) => h.date).join(', '),
        });
      })
      .catch((err) => toast.error(err.message));
  }, []);

  const uploadAsset = async (field, file) => {
    if (!file) return;
    const fd = new FormData();
    fd.append('image', file);
    try {
      const { data } = await api.post('/settings/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setForm((prev) => ({ ...prev, [field]: data.url }));
      toast.success('Image uploaded! Click Save Settings to apply.');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const splitList = (txt) =>
    String(txt || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        deliveryCharge: Number(form.deliveryCharge || 0),
        minimumOrderAmount: Number(form.minimumOrderAmount || 0),
        maxOrdersPerDay: Number(form.maxOrdersPerDay || 0),
        allowedApartments: splitList(form.allowedApartmentsText),
        allowedTowers: splitList(form.allowedTowersText),
        deliveryTimeSlots: splitList(form.deliveryTimeSlotsText),
        pickupTimeSlots: splitList(form.pickupTimeSlotsText),
        blockedDeliveryDates: splitList(form.blockedDeliveryDatesText),
        holidays: splitList(form.holidaysText)
          .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
          .map((d) => ({ date: d, reason: 'Kitchen Holiday' })),
      };
      await api.put('/settings', payload);
      await refreshSettings();
      toast.success('Business settings saved!');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleWorkingDay = (dayId) => {
    const current = form.workingDays || [];
    const next = current.includes(dayId)
      ? current.filter((d) => d !== dayId)
      : [...current, dayId].sort();
    setForm({ ...form, workingDays: next });
  };

  const handleAccountUpdate = async (e) => {
    e.preventDefault();
    setSavingAccount(true);
    try {
      const { data } = await api.put('/auth/profile', accountForm);
      if (data.token) {
        localStorage.setItem('gkk_admin_token', data.token);
      }
      await refreshProfile();
      setAccountForm((prev) => ({ ...prev, currentPassword: '' }));
      toast.success(data.message);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingAccount(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setChangingPass(true);
    try {
      const { data } = await api.put('/auth/password', passwords);
      toast.success(data.message);
      setPasswords({ currentPassword: '', newPassword: '' });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setChangingPass(false);
    }
  };

  if (!form) {
    return <div className="h-64 rounded-2xl bg-[#F2EBE1] animate-pulse" />;
  }

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#3E2A20]">
          {t('admin.settingsTitle')}
        </h1>
        <p className="text-sm text-[#6E5649]">
          Configure your home kitchen profile, UPI details, apartment service area, slots, and holidays.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6 text-sm">
        {/* 1. Business Details */}
        <section className="bg-white border border-[#E6DACB] rounded-2xl p-5 sm:p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#3E2A20]">
            1. Business Profile &amp; Contact
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#5C4033] mb-1">
                Business Name
              </label>
              <input
                value={form.businessName}
                onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#E6DACB]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5C4033] mb-1">
                Primary Apartment / Community Name
              </label>
              <input
                value={form.apartmentName}
                onChange={(e) => setForm({ ...form, apartmentName: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#E6DACB]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#5C4033] mb-1">
                Tagline
              </label>
              <input
                value={form.tagline}
                onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#E6DACB]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#5C4033] mb-1">
                Today&apos;s Specials Announcement Banner
              </label>
              <input
                value={form.announcement}
                onChange={(e) => setForm({ ...form, announcement: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#E6DACB]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5C4033] mb-1">
                Phone Number
              </label>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#E6DACB]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5C4033] mb-1">
                WhatsApp Number (with country code e.g. 91...)
              </label>
              <input
                value={form.whatsappNumber}
                onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#E6DACB]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5C4033] mb-1">
                Kitchen Address
              </label>
              <input
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#E6DACB]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5C4033] mb-1">
                Business Hours Text
              </label>
              <input
                value={form.businessHours}
                onChange={(e) => setForm({ ...form, businessHours: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#E6DACB]"
              />
            </div>
            <div className="sm:col-span-2 flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-dashed border-[#C86D44] text-xs font-semibold text-[#C86D44] cursor-pointer">
                <Upload className="w-4 h-4" />
                Upload Logo
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => uploadAsset('logoUrl', e.target.files?.[0])}
                  className="hidden"
                />
              </label>
              <input
                value={form.logoUrl}
                onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
                placeholder="Or Logo URL"
                className="flex-1 px-3 py-2 rounded-xl border border-[#E6DACB] text-xs"
              />
            </div>
          </div>
        </section>

        {/* 2. Payment & UPI */}
        <section className="bg-white border border-[#E6DACB] rounded-2xl p-5 sm:p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#3E2A20]">
            2. Payment &amp; UPI Details
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#5C4033] mb-1">
                UPI ID
              </label>
              <input
                value={form.upiId}
                onChange={(e) => setForm({ ...form, upiId: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#E6DACB] font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5C4033] mb-1">
                Payment Recipient Name
              </label>
              <input
                value={form.paymentRecipientName}
                onChange={(e) =>
                  setForm({ ...form, paymentRecipientName: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-[#E6DACB]"
              />
            </div>
            <div className="sm:col-span-2 flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-dashed border-[#C86D44] text-xs font-semibold text-[#C86D44] cursor-pointer">
                <Upload className="w-4 h-4" />
                Upload Custom UPI QR Image
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => uploadAsset('upiQrUrl', e.target.files?.[0])}
                  className="hidden"
                />
              </label>
              <input
                value={form.upiQrUrl}
                onChange={(e) => setForm({ ...form, upiQrUrl: e.target.value })}
                placeholder="Optional QR URL (if blank, dynamic QR is auto-generated from UPI ID)"
                className="flex-1 px-3 py-2 rounded-xl border border-[#E6DACB] text-xs"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#5C4033] mb-1">
                Payment Instructions
              </label>
              <textarea
                rows={2}
                value={form.paymentInstructions}
                onChange={(e) =>
                  setForm({ ...form, paymentInstructions: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-[#E6DACB]"
              />
            </div>
          </div>
        </section>

        {/* 3. Apartment Delivery & Pickup */}
        <section className="bg-white border border-[#E6DACB] rounded-2xl p-5 sm:p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#3E2A20]">
            3. Apartment Delivery &amp; Self Pickup Rules
          </h2>
          <div className="flex flex-wrap gap-6">
            <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={form.deliveryEnabled}
                onChange={(e) =>
                  setForm({ ...form, deliveryEnabled: e.target.checked })
                }
                className="accent-[#C86D44]"
              />
              Enable Owner Home Delivery
            </label>
            <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={form.pickupEnabled}
                onChange={(e) =>
                  setForm({ ...form, pickupEnabled: e.target.checked })
                }
                className="accent-[#C86D44]"
              />
              Enable Self Pickup
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#5C4033] mb-1">
                Allowed Apartments / Communities (comma-separated)
              </label>
              <input
                value={form.allowedApartmentsText}
                onChange={(e) =>
                  setForm({ ...form, allowedApartmentsText: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-[#E6DACB]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5C4033] mb-1">
                Allowed Towers / Blocks (comma-separated)
              </label>
              <input
                value={form.allowedTowersText}
                onChange={(e) =>
                  setForm({ ...form, allowedTowersText: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-[#E6DACB]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5C4033] mb-1">
                Delivery Time Slots (comma-separated)
              </label>
              <input
                value={form.deliveryTimeSlotsText}
                onChange={(e) =>
                  setForm({ ...form, deliveryTimeSlotsText: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-[#E6DACB]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5C4033] mb-1">
                Pickup Time Slots (comma-separated)
              </label>
              <input
                value={form.pickupTimeSlotsText}
                onChange={(e) =>
                  setForm({ ...form, pickupTimeSlotsText: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-[#E6DACB]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5C4033] mb-1">
                Pickup Location
              </label>
              <input
                value={form.pickupLocation}
                onChange={(e) => setForm({ ...form, pickupLocation: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#E6DACB]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5C4033] mb-1">
                Delivery Fee (₹, 0 for Free)
              </label>
              <input
                type="number"
                min="0"
                value={form.deliveryCharge}
                onChange={(e) => setForm({ ...form, deliveryCharge: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#E6DACB]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#5C4033] mb-1">
                Pickup Instructions
              </label>
              <input
                value={form.pickupInstructions}
                onChange={(e) =>
                  setForm({ ...form, pickupInstructions: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-[#E6DACB]"
              />
            </div>
          </div>
        </section>

        {/* 4. Ordering & Holidays */}
        <section className="bg-white border border-[#E6DACB] rounded-2xl p-5 sm:p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#3E2A20]">
            4. Ordering Status, Capacity &amp; Holidays
          </h2>

          <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={form.acceptingOrders}
              onChange={(e) =>
                setForm({ ...form, acceptingOrders: e.target.checked })
              }
              className="accent-[#C86D44]"
            />
            Currently Accepting New Orders
          </label>

          {!form.acceptingOrders && (
            <div>
              <label className="block text-xs font-semibold text-[#5C4033] mb-1">
                Temporary Closure Message Shown to Customers
              </label>
              <input
                value={form.closureMessage}
                onChange={(e) => setForm({ ...form, closureMessage: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#E6DACB]"
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#5C4033] mb-1">
                Minimum Order Amount (₹)
              </label>
              <input
                type="number"
                min="0"
                value={form.minimumOrderAmount}
                onChange={(e) =>
                  setForm({ ...form, minimumOrderAmount: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-[#E6DACB]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5C4033] mb-1">
                Max Orders Per Day (0 = Unlimited)
              </label>
              <input
                type="number"
                min="0"
                value={form.maxOrdersPerDay}
                onChange={(e) =>
                  setForm({ ...form, maxOrdersPerDay: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-[#E6DACB]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5C4033] mb-1">
                Default Advance-Order Cutoff Time
              </label>
              <input
                type="time"
                value={form.defaultCutoffTime}
                onChange={(e) =>
                  setForm({ ...form, defaultCutoffTime: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-[#E6DACB]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#5C4033] mb-2">
              Working Days
            </label>
            <div className="flex flex-wrap gap-2">
              {DAYS_OF_WEEK.map((d) => {
                const active = (form.workingDays || []).includes(d.id);
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => toggleWorkingDay(d.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer border ${
                      active
                        ? 'bg-[#3E2A20] text-white border-[#3E2A20]'
                        : 'bg-white border-[#E6DACB] text-[#6E5649]'
                    }`}
                  >
                    {d.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#5C4033] mb-1">
                Holiday Dates (YYYY-MM-DD, comma-separated)
              </label>
              <input
                value={form.holidaysText}
                onChange={(e) => setForm({ ...form, holidaysText: e.target.value })}
                placeholder="2026-12-25, 2027-01-01"
                className="w-full px-3 py-2 rounded-xl border border-[#E6DACB]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5C4033] mb-1">
                Blocked Delivery-Only Dates (YYYY-MM-DD)
              </label>
              <input
                value={form.blockedDeliveryDatesText}
                onChange={(e) =>
                  setForm({ ...form, blockedDeliveryDatesText: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl border border-[#E6DACB]"
              />
            </div>
          </div>
        </section>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#C86D44] hover:bg-[#A95430] text-white font-semibold cursor-pointer"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving Settings...' : 'Save Business Settings'}
        </button>
      </form>

      {/* Update Owner Login Email / Name / Phone */}
      <form
        onSubmit={handleAccountUpdate}
        className="bg-white border border-[#E6DACB] rounded-2xl p-5 sm:p-6 space-y-4 text-sm"
      >
        <h2 className="font-display text-lg font-bold text-[#3E2A20] flex items-center gap-2">
          <UserCog className="w-4 h-4 text-[#C86D44]" />
          Owner Login Account (Email &amp; Name)
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#5C4033] mb-1">
              Owner Name
            </label>
            <input
              required
              value={accountForm.name}
              onChange={(e) =>
                setAccountForm({ ...accountForm, name: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-[#E6DACB]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#5C4033] mb-1">
              Login Email
            </label>
            <input
              type="email"
              required
              value={accountForm.email}
              onChange={(e) =>
                setAccountForm({ ...accountForm, email: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-[#E6DACB]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#5C4033] mb-1">
              Phone
            </label>
            <input
              value={accountForm.phone}
              onChange={(e) =>
                setAccountForm({ ...accountForm, phone: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-[#E6DACB]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#5C4033] mb-1">
              Current Password (required only if changing email)
            </label>
            <input
              type="password"
              value={accountForm.currentPassword}
              onChange={(e) =>
                setAccountForm({
                  ...accountForm,
                  currentPassword: e.target.value,
                })
              }
              placeholder="Enter current password to change email"
              className="w-full px-3 py-2 rounded-xl border border-[#E6DACB]"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={savingAccount}
          className="px-4 py-2 rounded-xl bg-[#3E2A20] text-white text-xs font-semibold cursor-pointer"
        >
          {savingAccount ? 'Saving...' : 'Update Account Details'}
        </button>
      </form>

      {/* Change Admin Password */}
      <form
        onSubmit={handlePasswordChange}
        className="bg-white border border-[#E6DACB] rounded-2xl p-5 sm:p-6 space-y-4 text-sm"
      >
        <h2 className="font-display text-lg font-bold text-[#3E2A20] flex items-center gap-2">
          <Lock className="w-4 h-4 text-[#C86D44]" />
          Update Owner Password
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            type="password"
            required
            value={passwords.currentPassword}
            onChange={(e) =>
              setPasswords({ ...passwords, currentPassword: e.target.value })
            }
            placeholder="Current Password"
            className="px-3 py-2 rounded-xl border border-[#E6DACB]"
          />
          <input
            type="password"
            required
            minLength={8}
            value={passwords.newPassword}
            onChange={(e) =>
              setPasswords({ ...passwords, newPassword: e.target.value })
            }
            placeholder="New Password (min 8 chars)"
            className="px-3 py-2 rounded-xl border border-[#E6DACB]"
          />
        </div>
        <button
          type="submit"
          disabled={changingPass}
          className="px-4 py-2 rounded-xl bg-[#3E2A20] text-white text-xs font-semibold cursor-pointer"
        >
          {changingPass ? 'Updating...' : 'Update Password'}
        </button>
      </form>
    </div>
  );
}
