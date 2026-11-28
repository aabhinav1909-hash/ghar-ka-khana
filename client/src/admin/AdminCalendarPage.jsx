import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { CalendarDays, ChevronLeft, ChevronRight, Lock } from 'lucide-react';
import api from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import { formatCurrency, todayDateStr } from '../utils/formatters';

export default function AdminCalendarPage() {
  const { t } = useLanguage();
  const [month, setMonth] = useState(todayDateStr().slice(0, 7)); // YYYY-MM
  const [summary, setSummary] = useState(null);
  const [selectedDay, setSelectedDay] = useState(todayDateStr());
  const [loading, setLoading] = useState(true);

  const loadCalendar = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/dashboard/calendar', { params: { month } });
      setSummary(data);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [month]);

  useEffect(() => {
    loadCalendar();
  }, [loadCalendar]);

  const shiftMonth = (delta) => {
    const [y, m] = month.split('-').map(Number);
    const dt = new Date(y, m - 1 + delta, 1);
    setMonth(`${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`);
  };

  const toggleHoliday = async (dateStr) => {
    if (!summary) return;
    const holidays = summary.holidays || [];
    const exists = holidays.some((h) => h.date === dateStr);
    const updated = exists
      ? holidays.filter((h) => h.date !== dateStr)
      : [...holidays, { date: dateStr, reason: 'Kitchen Holiday' }];

    try {
      await api.put('/settings', { holidays: updated });
      toast.success(
        exists ? `Re-opened ${dateStr} for orders` : `Marked ${dateStr} as Holiday`
      );
      loadCalendar();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const [year, mon] = month.split('-').map(Number);
  const firstDayOfWeek = new Date(year, mon - 1, 1).getDay();
  const daysInMonth = new Date(year, mon, 0).getDate();
  const monthLabel = new Date(year, mon - 1, 1).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });

  const dayMap = new Map((summary?.days || []).map((d) => [d._id, d]));
  const holidaySet = new Set((summary?.holidays || []).map((h) => h.date));
  const selectedInfo = dayMap.get(selectedDay);
  const isSelectedHoliday = holidaySet.has(selectedDay);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#3E2A20]">
            {t('admin.calendarTitle')}
          </h1>
          <p className="text-sm text-[#6E5649]">
            See upcoming order density and mark kitchen holidays when taking a break.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-white border border-[#E6DACB] rounded-xl px-2 py-1.5">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            className="p-1.5 rounded-lg hover:bg-[#F2EBE1] cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="font-display font-bold text-sm px-3 min-w-[140px] text-center">
            {monthLabel}
          </span>
          <button
            type="button"
            onClick={() => shiftMonth(1)}
            className="p-1.5 rounded-lg hover:bg-[#F2EBE1] cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 bg-white border border-[#E6DACB] rounded-2xl p-4 sm:p-5">
          <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-bold text-[#6E5649] mb-2">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          {loading ? (
            <div className="h-72 rounded-xl bg-[#F2EBE1] animate-pulse" />
          ) : (
            <div className="grid grid-cols-7 gap-1.5">
              {Array.from({ length: firstDayOfWeek }).map((_, idx) => (
                <div key={`empty-${idx}`} className="h-20 rounded-xl bg-[#FAF7F2]/50" />
              ))}
              {Array.from({ length: daysInMonth }).map((_, idx) => {
                const dayNum = idx + 1;
                const dateStr = `${month}-${String(dayNum).padStart(2, '0')}`;
                const info = dayMap.get(dateStr);
                const isHoliday = holidaySet.has(dateStr);
                const isSelected = selectedDay === dateStr;

                return (
                  <button
                    key={dateStr}
                    type="button"
                    onClick={() => setSelectedDay(dateStr)}
                    className={`h-20 p-2 rounded-xl border text-left flex flex-col justify-between cursor-pointer transition-colors ${
                      isSelected
                        ? 'border-[#C86D44] bg-[#C86D44]/10'
                        : isHoliday
                          ? 'border-rose-200 bg-rose-50/70'
                          : 'border-[#F2EBE1] hover:border-[#E6DACB] bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="text-xs font-bold text-[#3E2A20]">
                        {dayNum}
                      </span>
                      {isHoliday && <Lock className="w-3 h-3 text-rose-600" />}
                    </div>
                    {info ? (
                      <div className="text-[10px] leading-tight">
                        <span className="inline-block px-1.5 py-0.5 rounded bg-[#3E2A20] text-white font-semibold">
                          {info.totalOrders} ord
                        </span>
                      </div>
                    ) : isHoliday ? (
                      <span className="text-[10px] font-semibold text-rose-700">
                        Holiday
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Selected Date Details */}
        <div className="lg:col-span-4 bg-white border border-[#E6DACB] rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2 text-[#3E2A20]">
            <CalendarDays className="w-5 h-5 text-[#C86D44]" />
            <h2 className="font-display text-lg font-bold">{selectedDay}</h2>
          </div>

          {selectedInfo ? (
            <div className="space-y-2 text-sm bg-[#FAF7F2] rounded-xl p-4 border border-[#E6DACB]">
              <div className="flex justify-between">
                <span>Total Orders</span>
                <strong>{selectedInfo.totalOrders}</strong>
              </div>
              <div className="flex justify-between">
                <span>Home Deliveries</span>
                <strong>{selectedInfo.deliveries}</strong>
              </div>
              <div className="flex justify-between">
                <span>Self Pickups</span>
                <strong>{selectedInfo.pickups}</strong>
              </div>
              <div className="flex justify-between">
                <span>Advance Orders</span>
                <strong>{selectedInfo.advanceOrders}</strong>
              </div>
              <div className="flex justify-between border-t border-[#E6DACB] pt-2">
                <span>Revenue</span>
                <strong className="text-[#C86D44]">
                  {formatCurrency(selectedInfo.revenue)}
                </strong>
              </div>
            </div>
          ) : (
            <p className="text-sm text-[#6E5649]">
              No active orders scheduled for {selectedDay}.
            </p>
          )}

          <div className="space-y-2 pt-2">
            <Link
              to={`/admin/planner`}
              className="block w-full text-center py-2.5 rounded-xl bg-[#3E2A20] text-white text-xs font-semibold"
            >
              Open Preparation Planner
            </Link>
            <button
              type="button"
              onClick={() => toggleHoliday(selectedDay)}
              className={`w-full py-2.5 rounded-xl text-xs font-semibold cursor-pointer border ${
                isSelectedHoliday
                  ? 'border-emerald-300 bg-[#EBF2EC] text-[#355E3B]'
                  : 'border-rose-200 bg-rose-50 text-rose-700'
              }`}
            >
              {isSelectedHoliday
                ? 'Re-open Date for Orders'
                : 'Mark Date as Kitchen Holiday'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
