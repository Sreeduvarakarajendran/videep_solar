/**
 * VIDEEP SOLAR SYSTEMS - TAX INVOICE PDF GENERATION SERVICE
 * Generates and downloads standard, crisp PDF files for Tax Invoices.
 */

export interface DownloadInvoicePdfOptions {
  elementId?: string;
  invoiceNumber?: string;
  element?: HTMLElement | null;
}

export async function downloadInvoicePDF(options: DownloadInvoicePdfOptions): Promise<void> {
  const targetElement = options.element || (options.elementId ? document.getElementById(options.elementId) : null);
  
  if (!targetElement) {
    console.warn('Invoice element not found for PDF generation, falling back to window.print()');
    window.print();
    return;
  }

  try {
    const html2pdf = (window as any).html2pdf;
    if (typeof html2pdf === 'function') {
      const safeNumber = (options.invoiceNumber || 'Invoice').replace(/[^a-zA-Z0-9_-]/g, '_');
      const filename = `Tax_Invoice_${safeNumber}.pdf`;

      const opt = {
        margin: [4, 4, 4, 4] as [number, number, number, number],
        filename,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: {
          scale: 2,
          useCORS: true,
          logging: false,
          letterRendering: true,
          scrollX: 0,
          scrollY: 0,
        },
        jsPDF: {
          unit: 'mm',
          format: 'a4',
          orientation: 'portrait',
          compress: true,
        },
        pagebreak: {
          mode: ['avoid-all', 'css', 'legacy'],
        },
      };

      await html2pdf().set(opt).from(targetElement).save();
      return;
    }

    // Default universal browser & desktop print to PDF
    window.print();
  } catch (err) {
    console.warn('PDF export fallback to window.print():', err);
    window.print();
  }
}

