'use client';
import { PosReceiptPrinter } from '../../../ui/receipt/pos-receipt';

export default function Preview() {
  return (
    <div className="w-[380px] p-4">
      <PosReceiptPrinter
        business={{ full: 'Sample Store Enterprise', name: 'Sample ', mark: 'Store', address: '5 Market Street, Kumasi', phone: '024 000 0000', website: 'samplestore.example', receiptNote: 'Goods sold are not returnable after 7 days.' }}
        receipt={{ id: 1042, saleDate: '01 Dec 2026, 9:05 AM', servedBy: 'Kofi Boateng', discount: 20, total: 630, paymentMethod: 'cash', amountTendered: 700,
          items: [{ name: 'Fan, 16 inch', quantity: 2, unitPrice: 200, total: 400 }, { name: 'Kettle, 1.7 L', quantity: 1, unitPrice: 160, total: 160 }, { name: 'Extension socket', quantity: 3, unitPrice: 30, total: 90 }] }}
      />
    </div>
  );
}
