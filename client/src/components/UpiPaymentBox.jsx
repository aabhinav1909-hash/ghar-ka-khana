import { QRCodeSVG } from 'qrcode.react';
import { Copy, ExternalLink, QrCode } from 'lucide-react';
import toast from 'react-hot-toast';
import { buildUpiLink, formatCurrency } from '../utils/formatters';
import { resolveImageUrl } from '../services/api';

export default function UpiPaymentBox({
  upiId,
  upiQrUrl,
  recipientName,
  amount,
  orderId,
  instructions,
}) {
  const upiLink = buildUpiLink({
    upiId,
    name: recipientName,
    amount,
    note: orderId ? `Order ${orderId}` : 'Ghar Ka Khana Order',
  });

  const copyText = async (text, label) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${label} copied!`);
    } catch {
      toast.error('Unable to copy automatically');
    }
  };

  const fullDetails = `Pay to: ${recipientName || 'Home Kitchen'}\nUPI ID: ${upiId}\nAmount: ${formatCurrency(amount)}${orderId ? `\nOrder ID: ${orderId}` : ''}`;

  return (
    <div className="bg-[#FAF7F2] border border-[#E6DACB] rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex items-center gap-2 text-[#3E2A20]">
        <QrCode className="w-5 h-5 text-[#C86D44]" />
        <h4 className="font-display font-semibold text-base">UPI Payment Details</h4>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-5">
        <div className="bg-white p-3 rounded-xl border border-[#E6DACB] shadow-xs shrink-0">
          {upiQrUrl ? (
            <img
              src={resolveImageUrl(upiQrUrl)}
              alt="UPI QR Code"
              className="w-40 h-40 object-contain"
            />
          ) : upiLink ? (
            <QRCodeSVG value={upiLink} size={152} bgColor="#FFFFFF" fgColor="#3E2A20" />
          ) : (
            <div className="w-40 h-40 flex items-center justify-center text-xs text-[#6E5649] text-center">
              UPI ID not configured
            </div>
          )}
        </div>

        <div className="flex-1 w-full space-y-2.5 text-sm">
          <div>
            <p className="text-xs text-[#6E5649]">Recipient Name</p>
            <p className="font-semibold text-[#3E2A20]">{recipientName || 'Home Kitchen'}</p>
          </div>
          <div>
            <p className="text-xs text-[#6E5649]">UPI ID</p>
            <p className="font-mono font-semibold text-[#3E2A20] break-all">
              {upiId || 'Not configured'}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#6E5649]">Amount to Pay</p>
            <p className="text-lg font-bold text-[#C86D44]">{formatCurrency(amount)}</p>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            {upiId && (
              <button
                type="button"
                onClick={() => copyText(upiId, 'UPI ID')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E6DACB] bg-white hover:bg-[#F2EBE1] text-xs font-semibold text-[#3E2A20] cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                Copy UPI ID
              </button>
            )}
            <button
              type="button"
              onClick={() => copyText(fullDetails, 'Payment details')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E6DACB] bg-white hover:bg-[#F2EBE1] text-xs font-semibold text-[#3E2A20] cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              Copy Details
            </button>
            {upiLink && (
              <a
                href={upiLink}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#C86D44] hover:bg-[#A95430] text-white text-xs font-semibold"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Pay using UPI App
              </a>
            )}
          </div>
        </div>
      </div>

      {instructions && (
        <p className="text-xs text-[#6E5649] bg-[#F2EBE1]/70 rounded-xl px-3 py-2">
          {instructions}
        </p>
      )}
    </div>
  );
}
