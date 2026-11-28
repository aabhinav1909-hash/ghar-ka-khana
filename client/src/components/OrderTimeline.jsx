import { CheckCircle2, Circle, XCircle } from 'lucide-react';

const DELIVERY_STEPS = [
  'Placed',
  'Confirmed',
  'Preparing',
  'Ready',
  'Out for Delivery',
  'Delivered',
];

const PICKUP_STEPS = [
  'Placed',
  'Confirmed',
  'Preparing',
  'Ready for Pickup',
  'Picked Up',
];

export default function OrderTimeline({ fulfillmentType, currentStatus }) {
  if (currentStatus === 'Cancelled' || currentStatus === 'Rejected') {
    return (
      <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 flex items-start gap-3">
        <XCircle className="w-6 h-6 text-rose-600 shrink-0 mt-0.5" />
        <div>
          <h4 className="font-semibold text-rose-900">Order {currentStatus}</h4>
          <p className="text-sm text-rose-700 mt-0.5">
            {currentStatus === 'Rejected'
              ? 'Unfortunately, the kitchen could not accept this order. Please contact us on WhatsApp or phone for details.'
              : 'This order has been cancelled.'}
          </p>
        </div>
      </div>
    );
  }

  const steps = fulfillmentType === 'pickup' ? PICKUP_STEPS : DELIVERY_STEPS;
  const effectiveStatus =
    currentStatus === 'Completed' ? steps[steps.length - 1] : currentStatus;
  const currentIdx = steps.indexOf(effectiveStatus);

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
        {steps.map((step, index) => {
          const isCompleted = currentIdx >= index;
          const isCurrent = currentIdx === index;
          return (
            <div
              key={step}
              className={`rounded-xl p-3 border transition-colors ${
                isCurrent
                  ? 'bg-[#C86D44]/10 border-[#C86D44] text-[#3E2A20]'
                  : isCompleted
                    ? 'bg-[#EBF2EC] border-[#C5DEC8] text-[#355E3B]'
                    : 'bg-white border-[#E6DACB] text-[#6E5649]/70'
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                {isCompleted ? (
                  <CheckCircle2
                    className={`w-4 h-4 shrink-0 ${
                      isCurrent ? 'text-[#C86D44]' : 'text-[#5E7A61]'
                    }`}
                  />
                ) : (
                  <Circle className="w-4 h-4 shrink-0 text-[#D4C5B4]" />
                )}
                <span className="text-[11px] font-semibold uppercase tracking-wide">
                  Step {index + 1}
                </span>
              </div>
              <p className="text-xs font-semibold leading-snug">{step}</p>
            </div>
          );
        })}
      </div>
      {currentStatus === 'Completed' && (
        <p className="text-xs font-medium text-[#5E7A61]">
          Order marked as Completed. Thank you for ordering from our home kitchen!
        </p>
      )}
    </div>
  );
}
