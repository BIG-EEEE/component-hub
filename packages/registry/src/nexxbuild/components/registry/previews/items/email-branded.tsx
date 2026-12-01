'use client';
import { BrandedEmail } from '../../../ui/documents/branded-email';

export default function Preview() {
  return (
    <div className="w-[640px] bg-white">
      <BrandedEmail
        brand={{ name: 'Northline Supply', legalName: 'Northline Supply Ltd', address: '12 Harbour Road, Tema', email: 'sales@northline.example', phone: '+233 20 000 0000', website: 'https://northline.example', host: 'northline.example', privacyUrl: '#', termsUrl: '#', copyright: '\u00A9 2026 Northline Supply Ltd' }}
        preheader="We received your quote request."
        greeting="Thank you, Ama"
        blocks={[
          { type: 'line', text: 'We received your quote request and our team is reviewing it.' },
          { type: 'reference', label: 'Reference', value: 'QR-2026-00418' },
          { type: 'details', title: 'Your request', rows: [['Product', 'Parboiled rice, 25 kg bags'], ['Quantity', '400 bags'], ['Destination', 'Takoradi port']] },
          { type: 'action', label: 'View your request', url: '#' },
          { type: 'note', text: 'This is not a price quotation. We will contact you with commercial terms.' },
        ]}
      />
    </div>
  );
}
