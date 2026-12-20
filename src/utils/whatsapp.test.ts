import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildGeneralWhatsAppMessage,
  buildPhoneCallUrl,
  buildPlotWhatsAppMessage,
  buildWhatsAppUrl,
  WHATSAPP_INTL_NUMBER,
  WHATSAPP_RAW_NUMBER,
} from './whatsapp.ts';

test('targets exact enquiry WhatsApp and call number 9442423000 (+91)', () => {
  assert.equal(WHATSAPP_RAW_NUMBER, '9442423000');
  assert.equal(WHATSAPP_INTL_NUMBER, '919442423000');
  assert.equal(buildWhatsAppUrl(), 'https://wa.me/919442423000');
  assert.equal(buildPhoneCallUrl(), 'tel:+919442423000');
});

test('URL-encodes custom WhatsApp enquiry messages safely', () => {
  const msg = buildGeneralWhatsAppMessage('Sabari Garden');
  const url = buildWhatsAppUrl(msg);
  assert.ok(url.startsWith('https://wa.me/919442423000?text='));
  assert.equal(decodeURIComponent(url.split('?text=')[1]), msg);
});

test('formats plot-specific WhatsApp messages for available, reserved, and sold parcels', () => {
  const avail = buildPlotWhatsAppMessage(
    { id: '31', isCommercial: false, status: 'available' },
    'Sabari Garden',
    '500 sq.ft',
    '₹9,75,000',
  );
  assert.ok(avail.includes('Plot 31'));
  assert.ok(avail.includes('enquire about'));
  assert.ok(avail.includes('500 sq.ft'));

  const shop = buildPlotWhatsAppMessage(
    { id: 'A', isCommercial: true, status: 'reserved' },
    'Sabari Garden',
    '703 sq.ft',
    '₹22,05,862',
  );
  assert.ok(shop.includes('Shop A'));
  assert.ok(shop.includes('join the waitlist for'));
});
