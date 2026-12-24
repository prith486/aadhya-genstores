import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Loader2,
  MapPin,
  MessageCircle,
  Minus,
  Plus,
  Printer,
  RotateCcw,
  X,
} from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { formatINR, getWhatsAppUrl } from '../../data/catalog';
import {
  createOrderReceiptBytes,
  generateOrderReceiptPdf,
  getOrderReceiptFilename,
} from '../../lib/pdfReceipt';
import type { StoreOrderRecord } from '../../lib/sheetsSync';
import { toSafeExternalUrl } from '../../lib/safeUrl';
import type { StoreSettings } from '../../types/store';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface ReceiptPreviewModalProps {
  order: StoreOrderRecord | null;
  settings: StoreSettings | null;
  mode: 'customer' | 'owner';
  onClose: () => void;
  onMarkPaid?: (order: StoreOrderRecord) => void;
  onDownloaded?: (filename: string) => void;
}

type PreviewView = 'sheet' | 'pdf';

export function ReceiptPreviewModal({
  order,
  settings,
  mode,
  onClose,
  onMarkPaid,
  onDownloaded,
}: ReceiptPreviewModalProps) {
  const [viewMode, setViewMode] = useState<PreviewView>('sheet');
  const [zoom, setZoom] = useState<number>(100);
  const [customNote, setCustomNote] = useState('');
  const [pdfPageCount, setPdfPageCount] = useState<number>(0);
  const [pdfLoading, setPdfLoading] = useState<boolean>(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const pdfCanvasHostRef = useRef<HTMLDivElement | null>(null);
  const printFrameRef = useRef<HTMLIFrameElement | null>(null);

  useEffect(() => {
    if (!order) return;
    setCustomNote(order.notes || '');
    setViewMode('sheet');
    setZoom(100);
    setPdfError(null);
    setPdfPageCount(0);
  }, [order?.orderId, order?.paymentStatus, order?.receiptNo]);

  const effectiveOrder = useMemo<StoreOrderRecord | null>(() => {
    if (!order) return null;
    return {
      ...order,
      notes: customNote.trim(),
    };
  }, [order, customNote]);

  // Render real jsPDF bytes directly onto high-DPI canvases using pdfjs-dist
  // (avoids Chrome blocking blob: PDFs inside iframes).
  useEffect(() => {
    if (!effectiveOrder || viewMode !== 'pdf') return;
    const host = pdfCanvasHostRef.current;
    if (!host) return;

    let cancelled = false;
    let loadingTask: ReturnType<typeof pdfjsLib.getDocument> | null = null;

    const renderPages = async () => {
      setPdfLoading(true);
      setPdfError(null);
      host.replaceChildren();

      try {
        const bytes = createOrderReceiptBytes(effectiveOrder, settings);
        loadingTask = pdfjsLib.getDocument({ data: bytes });
        const pdfDoc = await loadingTask.promise;
        if (cancelled) {
          void loadingTask.destroy();
          return;
        }

        setPdfPageCount(pdfDoc.numPages);
        const containerWidth = Math.max(300, Math.min(host.clientWidth || 720, 740));
        const dpr = Math.min(window.devicePixelRatio || 2, 2.5);

        for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
          const page = await pdfDoc.getPage(pageNum);
          if (cancelled) return;

          const baseViewport = page.getViewport({ scale: 1 });
          const fitScale = containerWidth / baseViewport.width;
          const displayScale = fitScale * (zoom / 100);
          const displayViewport = page.getViewport({ scale: displayScale });
          const renderViewport = page.getViewport({ scale: displayScale * dpr });

          const canvas = document.createElement('canvas');
          canvas.width = Math.ceil(renderViewport.width);
          canvas.height = Math.ceil(renderViewport.height);
          canvas.style.width = `${Math.ceil(displayViewport.width)}px`;
          canvas.style.height = `${Math.ceil(displayViewport.height)}px`;
          canvas.style.display = 'block';
          canvas.style.margin = '0 auto';
          canvas.style.background = '#FFFFFF';
          canvas.style.boxShadow = '0 4px 16px rgba(0,0,0,0.08)';
          canvas.style.borderRadius = '4px';
          canvas.style.border = '1px solid #DFDFDB';
          canvas.setAttribute('aria-label', `PDF page ${pageNum}`);

          const ctx = canvas.getContext('2d');
          if (!ctx) continue;

          host.appendChild(canvas);
          await page.render({
            canvasContext: ctx,
            canvas,
            viewport: renderViewport,
          }).promise;
        }
      } catch (err) {
        if (!cancelled) {
          setPdfError(
            err instanceof Error
              ? err.message
              : 'Could not render PDF preview. Use Invoice View or Download PDF.'
          );
        }
      } finally {
        if (!cancelled) setPdfLoading(false);
      }
    };

    void renderPages();

    return () => {
      cancelled = true;
      if (loadingTask) {
        void loadingTask.destroy();
      }
    };
  }, [effectiveOrder, settings, viewMode, zoom]);

  // Close on Escape
  useEffect(() => {
    if (!order) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [order, onClose]);

  if (!order || !effectiveOrder) return null;

  const isPaid = effectiveOrder.paymentStatus === 'PAID';
  const filename = getOrderReceiptFilename(effectiveOrder);
  const storeAddress =
    settings?.physical_address ||
    '#108, Pillappa Building, Near Saphalamma Kattemaraya Temple, Yaranadahalli, Karnataka - 560105';
  const storePhone = settings?.contact_number || '7676997703, 6361076303';
  const storeEmail =
    settings?.business_email || 'Adhyafancygeneralstore@gmail.com';
  const whatsappNumber =
    mode === 'owner' && effectiveOrder.customerPhone
      ? effectiveOrder.customerPhone
      : settings?.whatsapp_number || '7676997703';

  const whatsappText = [
    isPaid
      ? `Payment Receipt from Adhya Fancy & General Store`
      : `Order Summary from Adhya Fancy & General Store`,
    `Order ID: ${effectiveOrder.orderId}`,
    effectiveOrder.receiptNo ? `Receipt No: ${effectiveOrder.receiptNo}` : null,
    `Status: ${isPaid ? `PAID${effectiveOrder.paymentMethod ? ` via ${effectiveOrder.paymentMethod}` : ''}` : 'UNPAID (Summary)'}`,
    `Total: ${formatINR(effectiveOrder.configuredSubtotal)}${
      effectiveOrder.quoteItemCount > 0
        ? ` (+ ${effectiveOrder.quoteItemCount} quote item(s))`
        : ''
    }`,
    `Items: ${effectiveOrder.items.length}`,
    effectiveOrder.fulfillment === 'delivery' && toSafeExternalUrl(effectiveOrder.deliveryMapUrl)
      ? `Delivery Location: ${toSafeExternalUrl(effectiveOrder.deliveryMapUrl)}`
      : null,
    effectiveOrder.notes ? `Note: ${effectiveOrder.notes}` : null,
  ]
    .filter(Boolean)
    .join('\n');

  const handleDownload = () => {
    generateOrderReceiptPdf(effectiveOrder, settings);
    onDownloaded?.(filename);
  };

  const handlePrint = () => {
    const iframe = printFrameRef.current;
    if (!iframe) return;
    const rowsHtml = effectiveOrder.items
      .map(
        (item, idx) => `
          <tr style="background:${idx % 2 === 1 ? '#FAFAF8' : '#FFFFFF'}">
            <td style="padding:8px 10px;border-bottom:1px solid #EBE9E4;">
              ${escapeHtml(item.name)}${
                item.variantLabel
                  ? ` <span style="color:#666">(${escapeHtml(item.variantLabel)})</span>`
                  : ''
              }
            </td>
            <td style="padding:8px 8px;border-bottom:1px solid #EBE9E4;color:#64615C;font-size:11px;">${escapeHtml(item.sku)}</td>
            <td style="padding:8px 8px;border-bottom:1px solid #EBE9E4;text-align:right;">${item.quantity}</td>
            <td style="padding:8px 8px;border-bottom:1px solid #EBE9E4;text-align:right;">${
              item.priceConfigured && item.unitPrice > 0
                ? formatINR(item.unitPrice)
                : 'Confirm'
            }</td>
            <td style="padding:8px 10px;border-bottom:1px solid #EBE9E4;text-align:right;font-weight:700;">${
              item.priceConfigured && item.unitPrice > 0
                ? formatINR(item.unitPrice * item.quantity)
                : 'Quote'
            }</td>
          </tr>
        `
      )
      .join('');

    const html = `<!doctype html>
      <html>
        <head>
          <title>${escapeHtml(filename)}</title>
          <style>
            @page { size: A4; margin: 16mm; }
            body { font-family: Arial, Helvetica, sans-serif; color: #111110; margin: 0; font-size: 12.5px; }
            .bar { height: 6px; background: #8B0D0F; margin-bottom: 18px; }
            .row { display: flex; justify-content: space-between; align-items: flex-start; gap: 20px; }
            .badge { display:inline-block; padding:6px 14px; border-radius:5px; font-weight:700; font-size:12px; border:1.5px solid ${isPaid ? '#166534' : '#8B0D0F'}; color:${isPaid ? '#166534' : '#8B0D0F'}; background:${isPaid ? '#ECFDF3' : '#FDF3F2'}; }
            .box { background:#F8F8F6; border-radius:6px; padding:12px 14px; margin:18px 0; }
            table { width:100%; border-collapse:collapse; margin-top:8px; }
            thead th { background:#181614; color:#FFF; text-align:left; font-size:11px; padding:8px 10px; }
            .totals { width:260px; margin-left:auto; margin-top:18px; }
            .foot { margin-top:34px; padding-top:10px; border-top:1px solid #E1DFD9; text-align:center; color:#78746E; font-size:11px; }
          </style>
        </head>
        <body>
          <div class="bar"></div>
          <div class="row">
            <div>
              <div style="font-size:28px;font-weight:800;letter-spacing:-0.03em;">adhya<span style="color:#8B0D0F;">.</span></div>
              <div style="font-size:10px;font-weight:700;letter-spacing:0.12em;color:#504B46;margin-top:2px;">FANCY &amp; GENERAL STORE</div>
              <p style="max-width:290px;line-height:1.4;margin:8px 0 3px;color:#373430;">${escapeHtml(storeAddress)}</p>
              <p style="margin:2px 0;color:#373430;">Phone: ${escapeHtml(storePhone)}</p>
              <p style="margin:2px 0;color:#373430;">Email: ${escapeHtml(storeEmail)}</p>
            </div>
            <div style="text-align:right;">
              <div class="badge">${isPaid ? 'PAID RECEIPT' : 'ORDER SUMMARY'}</div>
              <p style="margin:10px 0 2px;">Order ID: <strong>${escapeHtml(effectiveOrder.orderId)}</strong></p>
              <p style="margin:2px 0;">Date: ${escapeHtml(effectiveOrder.date)}</p>
              ${effectiveOrder.receiptNo ? `<p style="margin:2px 0;">Receipt No: <strong>${escapeHtml(effectiveOrder.receiptNo)}</strong></p>` : ''}
              ${isPaid && effectiveOrder.paymentMethod ? `<p style="margin:2px 0;">Paid via ${escapeHtml(effectiveOrder.paymentMethod)}${effectiveOrder.paidAt ? ` · ${escapeHtml(effectiveOrder.paidAt)}` : ''}</p>` : ''}
            </div>
          </div>
          <div class="box">
            <div style="font-size:10px;font-weight:700;color:#78746E;letter-spacing:0.06em;">CUSTOMER &amp; FULFILLMENT DETAILS</div>
            <div style="font-weight:700;font-size:13.5px;margin-top:4px;">${escapeHtml(effectiveOrder.customerName || 'Walk-in / WhatsApp Customer')}</div>
            <div style="margin-top:3px;color:#373430;">${effectiveOrder.customerPhone ? `Phone: ${escapeHtml(effectiveOrder.customerPhone)} &nbsp;|&nbsp; ` : ''}Fulfillment: ${effectiveOrder.fulfillment === 'delivery' ? 'Home Delivery' : 'In-store Pickup'}</div>
            ${effectiveOrder.fulfillment === 'delivery' ? `<div style="margin-top:3px;color:#373430;">Address: ${escapeHtml(effectiveOrder.deliveryAddress || 'Shared on WhatsApp')}</div>` : ''}
            ${effectiveOrder.fulfillment === 'delivery' && toSafeExternalUrl(effectiveOrder.deliveryMapUrl) ? `<div style="margin-top:3px;color:#8B0D0F;">Maps Pin: ${escapeHtml(toSafeExternalUrl(effectiveOrder.deliveryMapUrl)!)}</div>` : ''}
          </div>
          <table>
            <thead>
              <tr>
                <th>ITEM &amp; VARIANT</th>
                <th>SKU</th>
                <th style="text-align:right;">QTY</th>
                <th style="text-align:right;">RATE</th>
                <th style="text-align:right;">AMOUNT</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
          <div class="totals">
            <div class="row" style="margin-bottom:6px;">
              <span style="color:#46423E;">Configured Items Subtotal:</span>
              <strong>${formatINR(effectiveOrder.configuredSubtotal)}</strong>
            </div>
            ${effectiveOrder.quoteItemCount > 0 ? `<div style="text-align:right;color:#8B0D0F;font-size:11.5px;margin-bottom:6px;">+ ${effectiveOrder.quoteItemCount} item(s) pending price confirmation</div>` : ''}
            <div class="row" style="border-top:1.5px solid #111110;padding-top:8px;font-size:15px;font-weight:700;">
              <span>${isPaid ? 'Total Paid:' : 'Estimated Total:'}</span>
              <span>${formatINR(effectiveOrder.configuredSubtotal)}</span>
            </div>
          </div>
          ${effectiveOrder.notes ? `<p style="margin-top:18px;color:#5A5650;">Notes: ${escapeHtml(effectiveOrder.notes)}</p>` : ''}
          <div class="foot">
            ${
              isPaid
                ? 'Thank you for shopping with Adhya Fancy & General Store! This is a computer-generated payment receipt.'
                : 'Order summary preview — final availability, delivery charges, and quote items are confirmed on WhatsApp before payment.'
            }
          </div>
        </body>
      </html>`;

    const doc = iframe.contentWindow?.document;
    if (!doc) return;
    doc.open();
    doc.write(html);
    doc.close();
    window.setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    }, 150);
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isPaid ? 'Paid receipt preview' : 'Order summary PDF preview'}
    >
      <div
        className="fixed inset-0 bg-black/55 backdrop-blur-[2px]"
        onClick={onClose}
      />

      <div className="relative z-10 w-full max-w-[860px] max-h-[94vh] bg-[#F4F4F2] rounded-[14px] shadow-2xl flex flex-col overflow-hidden border border-[#DFDFDB]">
        {/* Top Header */}
        <div className="bg-white px-4 sm:px-6 py-3.5 border-b border-[#E5E5E2] flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-[16px] sm:text-[18px] font-bold text-[#111110]">
                {isPaid ? 'Receipt Preview' : 'Order Summary Preview'}
              </h2>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${
                  isPaid
                    ? 'bg-[#ECFDF3] text-[#166534] border-[#BBF7D0]'
                    : 'bg-[#FDF3F2] text-[#8B0D0F] border-[#F3C8C3]'
                }`}
              >
                {isPaid ? 'PAID' : 'UNPAID'}
              </span>
            </div>
            <p className="text-[12px] text-[#666560] truncate tabular-nums">
              {effectiveOrder.orderId}
              {effectiveOrder.receiptNo ? ` · ${effectiveOrder.receiptNo}` : ''}
              {' · '}
              {filename}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close receipt preview"
            className="p-2 rounded-[8px] text-[#403F3C] hover:bg-[#F4F4F2] hover:text-[#111110] shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Interactive Toolbar */}
        <div className="bg-white px-4 sm:px-6 py-2.5 border-b border-[#E5E5E2] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="inline-flex rounded-[8px] border border-[#D4D4D0] p-0.5 bg-[#FAFAFA]">
            <button
              type="button"
              onClick={() => setViewMode('sheet')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] text-[12px] font-semibold transition-colors ${
                viewMode === 'sheet'
                  ? 'bg-white text-[#111110] shadow-xs'
                  : 'text-[#666560] hover:text-[#111110]'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Invoice View</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('pdf')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] text-[12px] font-semibold transition-colors ${
                viewMode === 'pdf'
                  ? 'bg-white text-[#111110] shadow-xs'
                  : 'text-[#666560] hover:text-[#111110]'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>PDF Preview</span>
            </button>
          </div>

          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(70, z - 15))}
              aria-label="Zoom out"
              className="w-8 h-8 rounded-[6px] border border-[#D4D4D0] bg-white hover:bg-[#FAFAFA] flex items-center justify-center text-[#111110]"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="w-12 text-center text-[12px] font-semibold tabular-nums text-[#322F2B]">
              {zoom}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(145, z + 15))}
              aria-label="Zoom in"
              className="w-8 h-8 rounded-[6px] border border-[#D4D4D0] bg-white hover:bg-[#FAFAFA] flex items-center justify-center text-[#111110]"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
            {zoom !== 100 && (
              <button
                type="button"
                onClick={() => setZoom(100)}
                aria-label="Reset zoom"
                className="w-8 h-8 rounded-[6px] border border-[#D4D4D0] bg-white hover:bg-[#FAFAFA] flex items-center justify-center text-[#555450]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Scrollable Preview Body */}
        <div
          data-lenis-prevent
          className="flex-1 overflow-auto p-3 sm:p-6 bg-[#ECECE8]"
        >
          {viewMode === 'pdf' ? (
            <div className="space-y-3">
              {pdfLoading && (
                <div className="flex items-center justify-center gap-2 py-8 text-[13.5px] text-[#555450]">
                  <Loader2 className="w-4 h-4 animate-spin text-[#8B0D0F]" />
                  <span>Rendering PDF pages…</span>
                </div>
              )}
              {pdfError && (
                <div className="max-w-[520px] mx-auto p-4 rounded-[8px] bg-[#FDF3F2] border border-[#F3C8C3] text-[13px] text-[#8F1C12] text-center">
                  {pdfError}
                </div>
              )}
              <div
                ref={pdfCanvasHostRef}
                className="w-full space-y-4 overflow-x-auto pb-1"
              />
              {!pdfLoading && !pdfError && pdfPageCount > 0 && (
                <p className="text-[12px] text-[#666560] text-center tabular-nums">
                  {pdfPageCount === 1
                    ? 'Actual PDF file · Page 1 of 1'
                    : `Actual PDF file · ${pdfPageCount} pages`}
                </p>
              )}
            </div>
          ) : (
            <div className="flex justify-center">
              <div
                style={{
                  transform: `scale(${zoom / 100})`,
                  transformOrigin: 'top center',
                  width: '100%',
                  maxWidth: '720px',
                }}
                className="bg-white shadow-md rounded-[4px] overflow-hidden border border-[#E2E2DE]"
              >
                {/* Brand top bar */}
                <div className="h-2 bg-[#8B0D0F]" />

                <div className="p-5 sm:p-8 space-y-5">
                  {/* Store & Badge Row */}
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div>
                      <p className="font-serif-editorial text-[30px] sm:text-[34px] font-semibold leading-none tracking-[-0.03em] text-[#111110]">
                        adhya<span className="text-[#8B0D0F]">.</span>
                      </p>
                      <p className="mt-1 text-[9.5px] font-bold tracking-[0.14em] uppercase text-[#504B46]">
                        Fancy &amp; General Store
                      </p>
                      <p className="mt-2.5 text-[11.5px] sm:text-[12px] text-[#373430] leading-relaxed max-w-[300px]">
                        {storeAddress}
                      </p>
                      <p className="mt-1 text-[11.5px] text-[#373430] tabular-nums">
                        Phone: {storePhone}
                      </p>
                      <p className="text-[11.5px] text-[#373430] break-all">
                        Email: {storeEmail}
                      </p>
                    </div>

                    <div className="sm:text-right space-y-1">
                      <span
                        className={`inline-block px-3.5 py-1.5 rounded-[5px] text-[12px] font-bold border ${
                          isPaid
                            ? 'bg-[#ECFDF3] text-[#166534] border-[#166534]'
                            : 'bg-[#FDF3F2] text-[#8B0D0F] border-[#8B0D0F]'
                        }`}
                      >
                        {isPaid ? 'PAID RECEIPT' : 'ORDER SUMMARY'}
                      </span>
                      <p className="pt-1 text-[12px] text-[#282623] tabular-nums">
                        Order ID:{' '}
                        <span className="font-bold">
                          {effectiveOrder.orderId}
                        </span>
                      </p>
                      <p className="text-[11.5px] text-[#555450]">
                        Date: {effectiveOrder.date}
                      </p>
                      {effectiveOrder.receiptNo && (
                        <p className="text-[12px] font-bold text-[#111110] tabular-nums">
                          Receipt No: {effectiveOrder.receiptNo}
                        </p>
                      )}
                      {isPaid && effectiveOrder.paymentMethod && (
                        <p className="text-[11.5px] text-[#166534] font-medium">
                          Paid via {effectiveOrder.paymentMethod}
                          {effectiveOrder.paidAt
                            ? ` · ${effectiveOrder.paidAt}`
                            : ''}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Customer Box */}
                  <div className="rounded-[6px] bg-[#F8F8F6] border border-[#ECECE8] p-3.5 sm:p-4 space-y-1">
                    <p className="text-[10px] font-bold tracking-[0.06em] uppercase text-[#78746E]">
                      Customer &amp; Fulfillment Details
                    </p>
                    <p className="text-[14px] font-bold text-[#111110]">
                      {effectiveOrder.customerName ||
                        'Walk-in / WhatsApp Customer'}
                    </p>
                    <p className="text-[12px] text-[#373430]">
                      {effectiveOrder.customerPhone
                        ? `Phone: ${effectiveOrder.customerPhone}  |  `
                        : ''}
                      Fulfillment:{' '}
                      <span className="font-semibold">
                        {effectiveOrder.fulfillment === 'delivery'
                          ? 'Home Delivery'
                          : 'In-store Pickup'}
                      </span>
                    </p>
                    {effectiveOrder.fulfillment === 'delivery' && (
                      <>
                        <p className="text-[12px] text-[#373430]">
                          Address:{' '}
                          {effectiveOrder.deliveryAddress ||
                            'Shared on WhatsApp'}
                        </p>
                        {toSafeExternalUrl(effectiveOrder.deliveryMapUrl) && (
                          <a
                            href={toSafeExternalUrl(effectiveOrder.deliveryMapUrl)!}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#8B0D0F] hover:underline pt-0.5"
                          >
                            <MapPin className="w-3.5 h-3.5 shrink-0" />
                            <span>Open Google Maps Pin</span>
                            <ExternalLink className="w-3 h-3 shrink-0" />
                          </a>
                        )}
                      </>
                    )}
                  </div>

                  {/* Line Items Table */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[460px]">
                      <thead>
                        <tr className="bg-[#181614] text-white text-[10.5px] font-bold uppercase tracking-[0.03em]">
                          <th className="py-2 px-3">Item &amp; Variant</th>
                          <th className="py-2 px-2">SKU</th>
                          <th className="py-2 px-2 text-right">Qty</th>
                          <th className="py-2 px-2 text-right">Rate</th>
                          <th className="py-2 px-3 text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="text-[12px]">
                        {effectiveOrder.items.map((item, idx) => (
                          <tr
                            key={`${item.sku}-${idx}`}
                            className={idx % 2 === 1 ? 'bg-[#FAFAF8]' : 'bg-white'}
                          >
                            <td className="py-2.5 px-3 border-b border-[#EBE9E4] text-[#141311]">
                              <span className="font-medium">{item.name}</span>
                              {item.variantLabel && (
                                <span className="text-[#666560]">
                                  {' '}
                                  ({item.variantLabel})
                                </span>
                              )}
                            </td>
                            <td className="py-2.5 px-2 border-b border-[#EBE9E4] text-[#64615C] text-[11px] tabular-nums">
                              {item.sku}
                            </td>
                            <td className="py-2.5 px-2 border-b border-[#EBE9E4] text-right tabular-nums">
                              {item.quantity}
                            </td>
                            <td className="py-2.5 px-2 border-b border-[#EBE9E4] text-right tabular-nums text-[#403F3C]">
                              {item.priceConfigured && item.unitPrice > 0
                                ? formatINR(item.unitPrice)
                                : 'Confirm'}
                            </td>
                            <td className="py-2.5 px-3 border-b border-[#EBE9E4] text-right tabular-nums font-bold text-[#111110]">
                              {item.priceConfigured && item.unitPrice > 0
                                ? formatINR(item.unitPrice * item.quantity)
                                : 'Quote'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Totals */}
                  <div className="ml-auto w-full sm:w-[270px] space-y-2 pt-1">
                    <div className="flex items-center justify-between text-[12.5px] text-[#46423E]">
                      <span>Configured Items Subtotal:</span>
                      <span className="font-bold text-[#111110] tabular-nums">
                        {formatINR(effectiveOrder.configuredSubtotal)}
                      </span>
                    </div>
                    {effectiveOrder.quoteItemCount > 0 && (
                      <p className="text-right text-[11.5px] text-[#8B0D0F]">
                        + {effectiveOrder.quoteItemCount} item(s) pending final
                        price confirmation
                      </p>
                    )}
                    <div className="pt-2 border-t border-[#111110] flex items-center justify-between text-[15px] font-bold text-[#111110]">
                      <span>{isPaid ? 'Total Paid:' : 'Estimated Total:'}</span>
                      <span className="tabular-nums">
                        {formatINR(effectiveOrder.configuredSubtotal)}
                      </span>
                    </div>
                  </div>

                  {/* Optional Owner Note Box (live updates downloaded PDF) */}
                  {mode === 'owner' ? (
                    <div className="pt-2">
                      <label className="block text-[11px] font-bold uppercase tracking-[0.05em] text-[#666560] mb-1">
                        Receipt Note (included in PDF download)
                      </label>
                      <input
                        type="text"
                        value={customNote}
                        onChange={(e) => setCustomNote(e.target.value)}
                        placeholder="e.g. Thank you! Balance ₹0 · Packed in 2 boxes"
                        className="w-full h-[36px] px-3 border border-[#D4D4D0] rounded-[6px] text-[12.5px] text-[#111110] focus:outline-none focus:border-[#8B0D0F]"
                      />
                    </div>
                  ) : (
                    effectiveOrder.notes && (
                      <p className="text-[12px] text-[#5A5650] pt-1">
                        Notes: {effectiveOrder.notes}
                      </p>
                    )
                  )}

                  {/* Footer */}
                  <div className="pt-4 mt-4 border-t border-[#E1DFD9] text-center text-[11px] text-[#78746E] leading-relaxed">
                    {isPaid
                      ? 'Thank you for shopping with Adhya Fancy & General Store! This is a computer-generated payment receipt.'
                      : 'Order summary preview — final availability, delivery charges, and quote items are confirmed on WhatsApp before payment.'}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Sticky Bottom Action Bar */}
        <div className="bg-white px-4 sm:px-6 py-3 border-t border-[#E5E5E2] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            {mode === 'owner' && !isPaid && onMarkPaid && (
              <button
                type="button"
                onClick={() => onMarkPaid(effectiveOrder)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[8px] bg-[#166534] hover:bg-[#14532D] text-white text-[13px] font-semibold"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Mark as Paid</span>
              </button>
            )}
            <a
              href={getWhatsAppUrl(whatsappNumber, whatsappText)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[8px] border border-[#D4D4D0] hover:border-[#111110] text-[#111110] text-[13px] font-semibold"
            >
              <MessageCircle className="w-4 h-4 text-[#166534]" />
              <span>WhatsApp</span>
            </a>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[8px] border border-[#D4D4D0] hover:border-[#111110] text-[#111110] text-[13px] font-semibold"
            >
              <Printer className="w-4 h-4" />
              <span>Print</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-[8px] bg-[#8B0D0F] hover:bg-[#700A0C] text-white text-[13.5px] font-semibold"
          >
            <Download className="w-4 h-4" />
            <span>
              {isPaid ? 'Download Paid PDF' : 'Download Summary PDF'}
            </span>
          </button>
        </div>
      </div>

      {/* Hidden iframe for crisp print output without window.open */}
      <iframe
        ref={printFrameRef}
        title="Printable receipt"
        sandbox="allow-same-origin allow-modals"
        className="hidden"
      />
    </div>
  );
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
