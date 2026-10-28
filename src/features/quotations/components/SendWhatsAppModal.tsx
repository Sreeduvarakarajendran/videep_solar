import React, { useState } from 'react';
import { 
  X, 
  Send, 
  CheckCircle2, 
  AlertTriangle, 
  Phone, 
  ExternalLink, 
  Copy, 
  Clock,
  ShieldAlert
} from 'lucide-react';
import { Quotation } from '@/types';
import { quotationService } from '@/services/quotationService';
import { formatCurrencyINR } from '@/lib/utils';
import { localTestStore } from '@/services/localTestStore';

interface SendWhatsAppModalProps {
  isOpen: boolean;
  onClose: () => void;
  quotation: Quotation;
  currentUser: { uid: string; name: string };
  onSuccess: (updatedQuotation: Quotation) => void;
}

export const SendWhatsAppModal: React.FC<SendWhatsAppModalProps> = ({
  isOpen,
  onClose,
  quotation,
  currentUser,
  onSuccess,
}) => {
  const [phone, setPhone] = useState<string>(quotation.customerPhone || '');
  const [isSending, setIsSending] = useState(false);
  const [copied, setCopied] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [simulationNotice, setSimulationNotice] = useState<string | null>(null);

  if (!isOpen) return null;

  // Clean and normalize phone to Indian 10-digit or 91 format
  const cleanDigits = phone.replace(/\D/g, '');
  let destinationNumber = cleanDigits;
  if (cleanDigits.length === 10) {
    destinationNumber = `91${cleanDigits}`;
  } else if (cleanDigits.length === 12 && cleanDigits.startsWith('91')) {
    destinationNumber = cleanDigits;
  }

  const isValidPhone = destinationNumber.length >= 11;

  // Format professional solar EPC proposal message
  const whatsappMessage = `*VIDEEP SOLAR SYSTEMS — Solar EPC Commercial Quotation (5 Pages)*
Dear *${quotation.customerName}*,

Thank you for choosing Videep Solar Systems. Following our technical site survey, we are pleased to present your approved 5-Page Solar Power Plant quotation:

📄 *Quotation Number:* #${quotation.quotationNumber} (v${quotation.version || 1})
☀️ *Plant Size:* ${quotation.plantSize || '4.3 kW'} (${quotation.solarType || 'On-Grid Subsidy Power Plant'})
⚡ *Structure & Phase:* ${quotation.structureType || 'GI Only'} | ${quotation.phase || '3 Phase'}
📦 *Equipment BOM:* Tier-1 TopCon Bifacial Modules, Grid-Tied Inverter, ACDB/DCDB, Lightning Arrester & BOS Kit
💰 *Total Project Cost:* ${formatCurrencyINR(quotation.grandTotal)} (Inclusive of GST)
🌿 *Net Cost After Subsidy:* ${formatCurrencyINR(quotation.netCost !== undefined ? quotation.netCost : Math.max(0, quotation.grandTotal - (quotation.nationalSubsidy || 78000)))}
📅 *Validity:* Until ${new Date(quotation.validUntil).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}

*Attached:* Complete 5-Page Official Solar Quotation PDF (Quotation_${quotation.quotationNumber}_${(quotation.customerName || 'Customer').replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf).
Including complete warranty certificates (30-Yr power, 14-Yr product, 10-12 Yr inverter, 5-Yr panel cleaning), technical BOM, and payment terms (70/20/10).

*VIDEEP SOLAR SYSTEMS*
📍 Saravanampatti, Coimbatore, Tamil Nadu
GST NO: 33AWHPJ4746N1Z6
📞 99244010555 / 7010024251
✉️ balravi.operations@videepsolar.com`;

  const handleCopyMessage = () => {
    navigator.clipboard.writeText(whatsappMessage);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  const handleOpenWhatsApp = () => {
    if (!isValidPhone) {
      setErrorMessage('Please enter a valid 10-digit mobile number with country code.');
      return;
    }
    setErrorMessage(null);
    if (localTestStore.isTestModeActive()) {
      setSimulationNotice(
        'LOCAL TEST MODE ACTIVE: External WhatsApp API calls and outgoing browser tabs are disabled. Use the "Mark as Sent" button to simulate quotation dispatch locally in your test store.'
      );
      return;
    }
    const encoded = encodeURIComponent(whatsappMessage);
    const url = `https://wa.me/${destinationNumber}?text=${encoded}`;
    window.open(url, '_blank');
  };

  const handleConfirmDispatched = async () => {
    if (!isValidPhone) {
      setErrorMessage('Please enter a valid 10-digit mobile number.');
      return;
    }

    setIsSending(true);
    setErrorMessage(null);
    try {
      const updated = await quotationService.recordWhatsAppDispatch(
        quotation.id,
        currentUser,
        destinationNumber
      );
      onSuccess(updated);
      onClose();
    } catch (err: any) {
      console.error('Error logging WhatsApp dispatch:', err);
      setErrorMessage(err.message || 'Failed to record WhatsApp dispatch.');
    } finally {
      setIsSending(false);
    }
  };

  const isAlreadySent = Boolean(quotation.whatsappSent || quotation.status === 'SENT');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-card border border-border rounded-xl shadow-2xl w-full max-w-lg overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border bg-emerald-500/10">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold">
              <Send className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-foreground">
                Send Quotation on WhatsApp
              </h2>
              <p className="text-[11px] text-muted-foreground font-mono">
                {quotation.quotationNumber} • {quotation.customerName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            title="Close (Esc)"
            aria-label="Close dialog"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 bg-slate-100 hover:bg-rose-100 hover:text-rose-600 border border-slate-200 transition-all cursor-pointer shadow-sm active:scale-95"
          >
            <X className="h-4 w-4" strokeWidth={2.5} />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs">
          {localTestStore.isTestModeActive() && (
            <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-lg text-amber-300 flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-400" />
              <span>
                <strong>LOCAL TEST MODE:</strong> External WhatsApp messaging is blocked. Clicking &ldquo;Mark as Sent&rdquo; updates the quotation status and dispatch audit record in your local test store without sending external messages.
              </span>
            </div>
          )}

          {simulationNotice && (
            <div className="p-3 bg-blue-500/10 border border-blue-500/30 rounded-lg text-blue-300 flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-blue-400" />
              <span>{simulationNotice}</span>
            </div>
          )}

          {errorMessage && (
            <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Verification Badge */}
          {quotation.status !== 'APPROVED' && quotation.status !== 'SENT' && (
            <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-lg text-amber-300 flex items-start gap-2">
              <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-amber-400" />
              <span>
                <strong>Warning:</strong> This quotation has not been officially approved by Admin yet (Current Status: {quotation.status}). It is recommended to obtain Admin approval before dispatching to customers.
              </span>
            </div>
          )}

          {/* Already sent warning */}
          {isAlreadySent && (
            <div className="p-3 bg-blue-500/10 border border-blue-500/30 rounded-lg text-blue-300 flex items-start gap-2">
              <Clock className="h-4 w-4 shrink-0 mt-0.5 text-blue-400" />
              <div>
                <span className="font-bold block">Quotation Already Dispatched</span>
                <span className="text-[11px] text-blue-300/80">
                  Previously recorded as sent {quotation.whatsappSentAt ? `on ${new Date(quotation.whatsappSentAt).toLocaleString()}` : ''} 
                  {quotation.whatsappSentTo ? ` to ${quotation.whatsappSentTo}` : ''}.
                </span>
              </div>
            </div>
          )}

          {/* Destination Phone Input */}
          <div className="space-y-1.5">
            <label className="font-semibold text-foreground flex items-center justify-between">
              <span>Customer WhatsApp Mobile Number *</span>
              <span className="text-[10px] text-muted-foreground font-mono">Include country code</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-muted-foreground">
                <Phone className="h-3.5 w-3.5" />
              </div>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. 9842100000 or +91 98421 00000"
                className="w-full pl-9 pr-3 py-2 bg-background border border-input rounded-lg text-xs font-mono text-foreground focus:ring-1 focus:ring-emerald-500 outline-none"
              />
            </div>
            <p className="text-[10px] text-muted-foreground">
              Destination WhatsApp: <strong className="font-mono text-emerald-400">+{destinationNumber || 'Enter phone'}</strong>
            </p>
          </div>

          {/* Quotation Details Summary */}
          <div className="p-3 bg-secondary/30 rounded-lg border border-border space-y-1 text-[11px]">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Customer:</span>
              <span className="font-semibold text-foreground">{quotation.customerName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Project Grand Total:</span>
              <span className="font-mono font-bold text-solar-400">{formatCurrencyINR(quotation.grandTotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Approved Status:</span>
              <span className="font-semibold text-emerald-400">{quotation.status}</span>
            </div>
          </div>

          {/* Message Preview Box */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="font-semibold text-foreground">Message Preview</label>
              <button
                type="button"
                onClick={handleCopyMessage}
                className="text-[10px] text-solar-400 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Copy className="h-3 w-3" />
                <span>{copied ? 'Copied to Clipboard!' : 'Copy Text'}</span>
              </button>
            </div>
            <div className="p-3 bg-background border border-border rounded-lg text-[10px] font-mono whitespace-pre-wrap max-h-36 overflow-y-auto text-muted-foreground leading-relaxed select-all">
              {whatsappMessage}
            </div>
          </div>

          {/* API Information Note */}
          <div className="p-2.5 rounded-lg bg-navy-950/60 border border-border/80 text-[10px] text-muted-foreground leading-relaxed">
            <strong className="text-foreground">Direct Automated PDF Push:</strong> To send the 5-page PDF document automatically via backend webhooks without opening browser tabs, configure your WhatsApp Business Platform credentials (Meta Cloud API / Gupshup / Twilio) in Organization Settings.
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-border bg-secondary/20 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg bg-secondary text-muted-foreground hover:text-foreground text-xs font-medium transition-colors"
          >
            Close
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleOpenWhatsApp}
              disabled={!isValidPhone}
              className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition-all disabled:opacity-50 cursor-pointer"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Open in WhatsApp</span>
            </button>

            <button
              type="button"
              onClick={handleConfirmDispatched}
              disabled={isSending || !isValidPhone}
              className="px-3.5 py-1.5 rounded-lg bg-solar-500 hover:bg-solar-400 text-navy-950 font-bold text-xs flex items-center gap-1.5 shadow-sm transition-all disabled:opacity-50 cursor-pointer"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>{isSending ? 'Logging...' : 'Mark as Sent'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
