import { ORDER_STATUS_STYLES, PAYMENT_STATUS_STYLES } from '../utils/formatters';

export function OrderStatusBadge({ status }) {
  const cls =
    ORDER_STATUS_STYLES[status] || 'bg-stone-100 text-stone-700 border-stone-200';
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${cls}`}
    >
      {status}
    </span>
  );
}

export function PaymentStatusBadge({ status }) {
  const cls =
    PAYMENT_STATUS_STYLES[status] || 'bg-stone-100 text-stone-700 border-stone-200';
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${cls}`}
    >
      {status}
    </span>
  );
}
