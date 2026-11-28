/**
 * Timezone-safe YYYY-MM-DD utilities using local server time.
 */

function toDateStr(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseDateStr(dateStr) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d, 0, 0, 0, 0);
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) {
    return null;
  }
  return dt;
}

function addDaysToDateStr(dateStr, days) {
  const dt = parseDateStr(dateStr);
  if (!dt) return null;
  dt.setDate(dt.getDate() + days);
  return toDateStr(dt);
}

function isPastCutoff(cutoffTimeStr, now = new Date()) {
  if (!cutoffTimeStr || !/^\d{2}:\d{2}$/.test(cutoffTimeStr)) return false;
  const [ch, cm] = cutoffTimeStr.split(':').map(Number);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const cutoffMinutes = ch * 60 + cm;
  return nowMinutes >= cutoffMinutes;
}

/**
 * Computes minimum lead days required for a list of products and business settings.
 */
function computeRequiredLeadDays(products, settings, now = new Date()) {
  let maxAdvanceDays = 0;
  let effectiveCutoff = settings?.defaultCutoffTime || '';

  for (const prod of products) {
    const days = prod.advanceOrderRequired ? Math.max(1, Number(prod.advanceOrderDays || 1)) : 0;
    if (days > maxAdvanceDays) {
      maxAdvanceDays = days;
      if (prod.cutoffTime) {
        effectiveCutoff = prod.cutoffTime;
      }
    } else if (days === maxAdvanceDays && prod.cutoffTime) {
      if (!effectiveCutoff || prod.cutoffTime < effectiveCutoff) {
        effectiveCutoff = prod.cutoffTime;
      }
    }
  }

  let leadDays = maxAdvanceDays;
  // If advance order is required and current time is past cutoff, shift by 1 extra day
  if (maxAdvanceDays > 0 && effectiveCutoff && isPastCutoff(effectiveCutoff, now)) {
    leadDays += 1;
  }

  return { maxAdvanceDays, leadDays, effectiveCutoff };
}

function isDateClosedForBusiness(dateStr, settings, fulfillmentType = 'delivery') {
  const dt = parseDateStr(dateStr);
  if (!dt) return { closed: true, reason: 'Invalid date format' };

  const holidayDates = new Set((settings?.holidays || []).map((h) => h.date));
  if (holidayDates.has(dateStr)) {
    const h = settings.holidays.find((x) => x.date === dateStr);
    return { closed: true, reason: h?.reason || 'Kitchen is closed on this holiday' };
  }

  if (
    fulfillmentType === 'delivery' &&
    Array.isArray(settings?.blockedDeliveryDates) &&
    settings.blockedDeliveryDates.includes(dateStr)
  ) {
    return { closed: true, reason: 'Home delivery is unavailable on this selected date' };
  }

  const workingDays = settings?.workingDays;
  if (Array.isArray(workingDays) && workingDays.length > 0) {
    if (!workingDays.includes(dt.getDay())) {
      return { closed: true, reason: 'Kitchen does not operate on this day of the week' };
    }
  }

  return { closed: false, reason: '' };
}

function getEarliestAvailableDate(products, settings, fulfillmentType = 'delivery', now = new Date()) {
  const todayStr = toDateStr(now);
  const { leadDays, maxAdvanceDays, effectiveCutoff } = computeRequiredLeadDays(products, settings, now);

  let candidate = addDaysToDateStr(todayStr, leadDays);
  for (let i = 0; i < 60; i++) {
    const businessCheck = isDateClosedForBusiness(candidate, settings, fulfillmentType);
    const productUnavailable = products.some(
      (p) => Array.isArray(p.unavailableDates) && p.unavailableDates.includes(candidate)
    );
    if (!businessCheck.closed && !productUnavailable) {
      return {
        earliestDate: candidate,
        maxAdvanceDays,
        leadDays,
        effectiveCutoff,
      };
    }
    candidate = addDaysToDateStr(candidate, 1);
  }

  return {
    earliestDate: addDaysToDateStr(todayStr, leadDays),
    maxAdvanceDays,
    leadDays,
    effectiveCutoff,
  };
}

module.exports = {
  toDateStr,
  parseDateStr,
  addDaysToDateStr,
  isPastCutoff,
  computeRequiredLeadDays,
  isDateClosedForBusiness,
  getEarliestAvailableDate,
};
