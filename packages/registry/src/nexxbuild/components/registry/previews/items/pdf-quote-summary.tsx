'use client';
import { QuoteSummaryPdf } from '../../../ui/documents/quote-summary-pdf';

export default function Preview() {
  return (
    <div className="h-[420px] w-[794px] overflow-hidden bg-white">
      <QuoteSummaryPdf
        brand={{ name: 'Northline Supply', legalName: 'Northline Supply Ltd', address: '12 Harbour Road, Tema', email: 'sales@northline.example', phone: '+233 20 000 0000', host: 'northline.example' }}
        reference="QR-2026-00418" submitted="1 December 2026" issued="1 December 2026"
        buyer={[['Company', 'Harbour Foods Ltd'], ['Contact', 'Ama Mensah'], ['Email', 'ama@harbourfoods.example'], ['Country', 'Ghana']]}
        lines={[{ product: 'Parboiled rice, 25 kg bags', quantity: '400 bags', format: 'Container', volume: '10 tonnes' }, { product: 'Sunflower oil, 5 L', quantity: '1,200 units', format: 'Pallets', notes: 'Labels in English and French.' }]}
        delivery={[['Destination', 'Takoradi port'], ['Needed by', 'February 2027']]}
        requirements="Please quote CIF and FOB. We need certificates of origin with the shipment."
      />
    </div>
  );
}
