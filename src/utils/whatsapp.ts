import type { Plot } from '../types/plot';

export const WHATSAPP_RAW_NUMBER = '9442423000';
export const WHATSAPP_INTL_NUMBER = '919442423000';
export const WHATSAPP_DISPLAY_PHONE = '+91 94424 23000';

/**
 * Builds a direct WhatsApp click-to-chat URL for Sabari Garden enquiries.
 */
export function buildWhatsAppUrl(message?: string): string {
  const base = `https://wa.me/${WHATSAPP_INTL_NUMBER}`;
  const trimmed = message?.trim();
  if (!trimmed) return base;
  return `${base}?text=${encodeURIComponent(trimmed)}`;
}

/**
 * Builds a direct click-to-call URL for Sabari Garden enquiries.
 */
export function buildPhoneCallUrl(): string {
  return `tel:+${WHATSAPP_INTL_NUMBER}`;
}

/**
 * Formats a concise general enquiry message for WhatsApp.
 */
export function buildGeneralWhatsAppMessage(brand: string): string {
  return `Hello ${brand}, I would like to enquire about available plots and pricing.`;
}

/**
 * Formats a plot-specific enquiry message including parcel label, area, and estimated price.
 */
export function buildPlotWhatsAppMessage(
  plot: Pick<Plot, 'id' | 'isCommercial' | 'status'>,
  brand: string,
  areaLabel: string,
  priceLabel: string,
): string {
  const parcelLabel = plot.isCommercial ? `Shop ${plot.id}` : `Plot ${plot.id}`;
  const action =
    plot.status === 'available'
      ? 'enquire about'
      : plot.status === 'reserved'
        ? 'join the waitlist for'
        : 'check similar options to';
  return `Hello ${brand}, I would like to ${action} ${parcelLabel} (${areaLabel}, est. ${priceLabel}). Please share more details.`;
}
