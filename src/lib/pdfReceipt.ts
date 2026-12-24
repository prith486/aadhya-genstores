import { jsPDF } from 'jspdf';
import type { StoreSettings } from '../types/store';
import type { StoreOrderRecord } from './sheetsSync';
import { toSafeExternalUrl } from './safeUrl';

function pdfINR(amount: number): string {
  return `Rs. ${amount.toLocaleString('en-IN')}`;
}

export function getOrderReceiptFilename(order: StoreOrderRecord): string {
  const isPaid = order.paymentStatus === 'PAID';
  const fileTag = isPaid
    ? `Adhya-Paid-Receipt-${order.receiptNo || order.orderId}.pdf`
    : `Adhya-Order-Summary-${order.orderId}.pdf`;
  return fileTag.replace(/[^a-zA-Z0-9._-]/g, '_');
}

export function buildOrderReceiptPdfDoc(
  order: StoreOrderRecord,
  settings: StoreSettings | null
): jsPDF {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 42;
  const contentWidth = pageWidth - margin * 2;
  const isPaid = order.paymentStatus === 'PAID';

  // Brand top bar
  doc.setFillColor(139, 13, 15);
  doc.rect(0, 0, pageWidth, 8, 'F');

  // Store wordmark
  doc.setTextColor(17, 17, 16);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(26);
  doc.text('adhya.', margin, 52);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(80, 75, 70);
  doc.text('FANCY & GENERAL STORE', margin, 66);

  // Store contact details (left)
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(55, 52, 48);
  const address =
    settings?.physical_address ||
    '#108, Pillappa Building, Near Saphalamma Kattemaraya Temple, Yaranadahalli, Karnataka - 560105';
  const wrappedAddress = doc.splitTextToSize(address, 280);
  doc.text(wrappedAddress, margin, 84);
  const afterAddressY = 84 + wrappedAddress.length * 13;
  doc.text(
    `Phone: ${settings?.contact_number || '7676997703, 6361076303'}`,
    margin,
    afterAddressY + 2
  );
  doc.text(
    `Email: ${settings?.business_email || 'Adhyafancygeneralstore@gmail.com'}`,
    margin,
    afterAddressY + 15
  );

  // Receipt Status Badge (top right)
  const badgeText = isPaid ? 'PAID RECEIPT' : 'ORDER SUMMARY';
  const badgeColor: [number, number, number] = isPaid
    ? [22, 101, 52]
    : [139, 13, 15];
  const badgeBg: [number, number, number] = isPaid
    ? [236, 253, 243]
    : [253, 243, 242];

  doc.setFillColor(...badgeBg);
  doc.setDrawColor(...badgeColor);
  doc.roundedRect(pageWidth - margin - 134, 34, 134, 28, 5, 5, 'FD');
  doc.setTextColor(...badgeColor);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text(badgeText, pageWidth - margin - 67, 52, { align: 'center' });

  doc.setTextColor(40, 38, 35);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(`Order ID: ${order.orderId}`, pageWidth - margin, 82, { align: 'right' });
  doc.text(`Date: ${order.date || new Date().toLocaleString('en-IN')}`, pageWidth - margin, 95, {
    align: 'right',
  });
  if (order.receiptNo) {
    doc.setFont('helvetica', 'bold');
    doc.text(`Receipt No: ${order.receiptNo}`, pageWidth - margin, 108, {
      align: 'right',
    });
  }
  if (isPaid && order.paymentMethod) {
    doc.setFont('helvetica', 'normal');
    doc.text(
      `Paid via ${order.paymentMethod}${order.paidAt ? ` · ${order.paidAt}` : ''}`,
      pageWidth - margin,
      order.receiptNo ? 121 : 108,
      { align: 'right' }
    );
  }

  let y = Math.max(afterAddressY + 34, 138);

  // Divider
  doc.setDrawColor(225, 223, 217);
  doc.line(margin, y, pageWidth - margin, y);
  y += 18;

  // Customer & Fulfillment Box
  doc.setFillColor(248, 248, 246);
  doc.roundedRect(margin, y, contentWidth, order.fulfillment === 'delivery' ? 84 : 58, 4, 4, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(120, 116, 110);
  doc.text('CUSTOMER & FULFILLMENT DETAILS', margin + 12, y + 17);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(17, 17, 16);
  doc.text(order.customerName || 'Walk-in / WhatsApp Customer', margin + 12, y + 34);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(55, 52, 48);
  const phoneLabel = order.customerPhone ? `Phone: ${order.customerPhone}   |   ` : '';
  const fulfillmentLabel =
    order.fulfillment === 'delivery' ? 'Home Delivery' : 'In-store Pickup';
  doc.text(`${phoneLabel}Fulfillment: ${fulfillmentLabel}`, margin + 12, y + 49);

  if (order.fulfillment === 'delivery') {
    const addrText = order.deliveryAddress
      ? `Address: ${order.deliveryAddress}`
      : 'Address: Shared on WhatsApp';
    doc.text(doc.splitTextToSize(addrText, contentWidth - 24)[0] || addrText, margin + 12, y + 63);
    const safeMapUrl = toSafeExternalUrl(order.deliveryMapUrl);
    if (safeMapUrl) {
      doc.setTextColor(139, 13, 15);
      doc.textWithLink(
        `Google Maps Pin: ${safeMapUrl}`,
        margin + 12,
        y + 76,
        { url: safeMapUrl }
      );
      doc.setTextColor(55, 52, 48);
    }
    y += 102;
  } else {
    y += 76;
  }

  // Table header
  doc.setFillColor(24, 22, 20);
  doc.rect(margin, y, contentWidth, 24, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('ITEM & VARIANT', margin + 10, y + 15);
  doc.text('SKU', margin + 275, y + 15);
  doc.text('QTY', margin + 365, y + 15, { align: 'right' });
  doc.text('RATE', margin + 432, y + 15, { align: 'right' });
  doc.text('AMOUNT', pageWidth - margin - 10, y + 15, { align: 'right' });
  y += 24;

  // Table rows
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.2);
  order.items.forEach((item, idx) => {
    const titleLines = doc.splitTextToSize(
      item.variantLabel ? `${item.name} (${item.variantLabel})` : item.name,
      250
    );
    const rowHeight = Math.max(26, titleLines.length * 12 + 10);

    if (y + rowHeight > 740) {
      doc.addPage();
      y = 48;
    }

    if (idx % 2 === 1) {
      doc.setFillColor(250, 250, 248);
      doc.rect(margin, y, contentWidth, rowHeight, 'F');
    }

    doc.setTextColor(20, 19, 17);
    doc.text(titleLines, margin + 10, y + 15);
    doc.setTextColor(100, 97, 92);
    doc.text(item.sku, margin + 275, y + 15);
    doc.setTextColor(20, 19, 17);
    doc.text(String(item.quantity), margin + 365, y + 15, { align: 'right' });

    if (item.priceConfigured && item.unitPrice > 0) {
      doc.text(pdfINR(item.unitPrice), margin + 432, y + 15, { align: 'right' });
      doc.setFont('helvetica', 'bold');
      doc.text(pdfINR(item.unitPrice * item.quantity), pageWidth - margin - 10, y + 15, {
        align: 'right',
      });
      doc.setFont('helvetica', 'normal');
    } else {
      doc.setTextColor(110, 105, 98);
      doc.text('Confirm', margin + 432, y + 15, { align: 'right' });
      doc.text('Quote', pageWidth - margin - 10, y + 15, { align: 'right' });
    }

    doc.setDrawColor(235, 233, 228);
    doc.line(margin, y + rowHeight, pageWidth - margin, y + rowHeight);
    y += rowHeight;
  });

  y += 18;

  // Totals box
  const totalsWidth = 230;
  const totalsX = pageWidth - margin - totalsWidth;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(70, 66, 62);
  doc.text('Configured Items Subtotal:', totalsX, y + 12);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(17, 17, 16);
  doc.text(pdfINR(order.configuredSubtotal), pageWidth - margin, y + 12, {
    align: 'right',
  });
  y += 22;

  if (order.quoteItemCount > 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(139, 13, 15);
    doc.text(
      `+ ${order.quoteItemCount} item(s) pending final price confirmation`,
      pageWidth - margin,
      y + 6,
      { align: 'right' }
    );
    y += 18;
  }

  doc.setDrawColor(17, 17, 16);
  doc.line(totalsX, y, pageWidth - margin, y);
  y += 18;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(17, 17, 16);
  doc.text(isPaid ? 'Total Paid:' : 'Estimated Total:', totalsX, y);
  doc.text(pdfINR(order.configuredSubtotal), pageWidth - margin, y, {
    align: 'right',
  });

  if (order.notes) {
    y += 28;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(90, 86, 80);
    doc.text(doc.splitTextToSize(`Notes: ${order.notes}`, contentWidth), margin, y);
  }

  // Footer
  const footerY = doc.internal.pageSize.getHeight() - 48;
  doc.setDrawColor(225, 223, 217);
  doc.line(margin, footerY - 12, pageWidth - margin, footerY - 12);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(120, 116, 110);
  doc.text(
    isPaid
      ? 'Thank you for shopping with Adhya Fancy & General Store! This is a computer-generated payment receipt.'
      : 'Order summary preview — final availability, delivery charges, and quote items are confirmed on WhatsApp before payment.',
    pageWidth / 2,
    footerY + 2,
    { align: 'center' }
  );

  return doc;
}

export function createOrderReceiptBlobUrl(
  order: StoreOrderRecord,
  settings: StoreSettings | null
): string {
  const doc = buildOrderReceiptPdfDoc(order, settings);
  const blob = doc.output('blob');
  return URL.createObjectURL(blob);
}

export function createOrderReceiptBytes(
  order: StoreOrderRecord,
  settings: StoreSettings | null
): Uint8Array {
  const doc = buildOrderReceiptPdfDoc(order, settings);
  return new Uint8Array(doc.output('arraybuffer'));
}

export function generateOrderReceiptPdf(
  order: StoreOrderRecord,
  settings: StoreSettings | null
): void {
  const doc = buildOrderReceiptPdfDoc(order, settings);
  doc.save(getOrderReceiptFilename(order));
}
