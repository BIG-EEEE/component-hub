'use client';
import { BusinessSummaryPdf } from '../../../ui/documents/business-summary-pdf';

export default function Preview() {
  return (
    <div className="h-[420px] w-[794px] overflow-hidden bg-white">
      <BusinessSummaryPdf
        business={{ name: 'Sample ', mark: 'Store', address: '5 Market Street, Kumasi', phone: '024 000 0000', website: 'samplestore.example' }}
        reportTitle="Business Summary" branchLabel="All branches" periodLabel="1 Nov to 30 Nov 2026" issuedAt="1 December 2026, 9:05 AM" madeBy="Kofi Boateng"
        metrics={[{ label: 'Net Sales', value: 'GH\u20B546,820.00' }, { label: 'Number of Sales', value: '312' }, { label: 'Items Sold', value: '1,094' }, { label: 'Average Sale', value: 'GH\u20B5150.06' }]}
        tables={[
          { title: 'Sales Summary', rows: [['Gross sales (before discounts)', 'GH\u20B548,100.00'], ['Discounts given', '-GH\u20B51,280.00'], ['Net sales', 'GH\u20B546,820.00'], ['Sales undone (not counted)', '4']], boldRows: [2] },
          { title: 'Best Sellers', head: ['Product', 'Qty Sold', 'Amount'], rows: [['Fan, 16 inch', '86', 'GH\u20B58,600.00'], ['Kettle, 1.7 L', '64', 'GH\u20B55,120.00']] },
        ]}
      />
    </div>
  );
}
