/**
 * Utilities for exporting enterprise data to CSV, Excel-compatible HTML/XML, and Print/PDF.
 */

/**
 * Escapes values according to RFC 4180
 */
function escapeCsvValue(val: any): string {
  if (val === null || val === undefined) return '';
  const str = String(val);
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Triggers a browser download of a CSV file with UTF-8 BOM
 */
export function exportToCSV(
  filename: string,
  headers: string[],
  rows: (string | number | boolean | null | undefined)[][]
): void {
  const csvContent = [
    headers.map(escapeCsvValue).join(','),
    ...rows.map(row => row.map(escapeCsvValue).join(',')),
  ].join('\r\n');

  // Prefix with UTF-8 BOM so Excel opens it with proper character encoding
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename.endsWith('.csv') ? filename : `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Generates an Excel-compatible XML spreadsheet (.xls)
 */
export function exportToExcel(
  filename: string,
  sheetName: string,
  headers: string[],
  rows: (string | number | boolean | null | undefined)[][]
): void {
  const sanitizeXml = (str: any) => {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  };

  const xmlHeader = `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:html="http://www.w3.org/TR/REC-html40">
 <Styles>
  <Style ss:ID="Header">
   <Font ss:Bold="1" ss:Color="#FFFFFF"/>
   <Interior ss:Color="#0F172A" ss:Pattern="Solid"/>
   <Alignment ss:Horizontal="Center"/>
  </Style>
  <Style ss:ID="Number">
   <NumberFormat ss:Format="#,##0.00"/>
  </Style>
 </Styles>
 <Worksheet ss:Name="${sanitizeXml(sheetName || 'Report')}">
  <Table>
   <Row ss:StyleID="Header">
    ${headers.map(h => `<Cell><Data ss:Type="String">${sanitizeXml(h)}</Data></Cell>`).join('')}
   </Row>
   ${rows.map(row => `
    <Row>
      ${row.map(cell => {
        const isNum = typeof cell === 'number' && !isNaN(cell);
        const type = isNum ? 'Number' : 'String';
        const style = isNum ? ' ss:StyleID="Number"' : '';
        return `<Cell${style}><Data ss:Type="${type}">${sanitizeXml(cell)}</Data></Cell>`;
      }).join('')}
    </Row>
   `).join('')}
  </Table>
 </Worksheet>
</Workbook>`;

  const blob = new Blob([xmlHeader], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename.endsWith('.xls') ? filename : `${filename}.xls`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Opens a dedicated printable preview window with branded styling
 */
export function triggerPrintReport(params: {
  title: string;
  subtitle?: string;
  organizationName?: string;
  filtersSummary?: string[];
  headers: string[];
  rows: (string | number | boolean | null | undefined)[][];
  summaryCards?: Array<{ label: string; value: string }>;
}): void {
  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    alert('Please allow popups to print reports.');
    return;
  }

  const currentDate = new Date().toLocaleString('en-IN');

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <title>${params.title} - ${params.organizationName || 'VIDEEP SOLAR SYSTEMS'}</title>
        <style>
          @page { size: A4 landscape; margin: 12mm; }
          body { font-family: "Google Sans", "Google Sans Text", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; color: #0f172a; margin: 0; padding: 20px; font-size: 11px; }
          .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #f59e0b; padding-bottom: 12px; margin-bottom: 16px; }
          .company-name { font-size: 18px; font-weight: 800; color: #0f172a; text-transform: uppercase; }
          .report-title { font-size: 14px; font-weight: 700; color: #d97706; margin-top: 4px; }
          .meta { text-align: right; font-size: 10px; color: #64748b; }
          .filters { background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 8px 12px; margin-bottom: 16px; font-size: 10px; color: #475569; display: flex; gap: 16px; flex-wrap: wrap; }
          .summary-grid { display: flex; gap: 12px; margin-bottom: 16px; }
          .summary-card { flex: 1; background: #fff; border: 1px solid #e2e8f0; border-radius: 6px; padding: 8px 12px; }
          .summary-card-label { font-size: 9px; text-transform: uppercase; color: #64748b; font-weight: 600; }
          .summary-card-value { font-size: 14px; font-weight: 700; color: #0f172a; margin-top: 2px; }
          table { width: 100%; border-collapse: collapse; margin-top: 10px; }
          th { background-color: #0f172a; color: #ffffff; text-align: left; padding: 6px 8px; font-size: 9px; text-transform: uppercase; font-weight: 600; letter-spacing: 0.5px; }
          td { padding: 6px 8px; border-bottom: 1px solid #e2e8f0; font-size: 10px; }
          tr:nth-child(even) td { background-color: #f8fafc; }
          .footer { margin-top: 24px; border-top: 1px solid #e2e8f0; padding-top: 8px; font-size: 9px; color: #94a3b8; display: flex; justify-content: space-between; }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <div class="company-name">${params.organizationName || 'VIDEEP SOLAR SYSTEMS PVT LTD'}</div>
            <div class="report-title">${params.title}</div>
            ${params.subtitle ? `<div style="font-size: 10px; color: #64748b; margin-top: 2px;">${params.subtitle}</div>` : ''}
          </div>
          <div class="meta">
            <div>Generated: ${currentDate}</div>
            <div>Confidential & Proprietary</div>
          </div>
        </div>

        ${params.filtersSummary && params.filtersSummary.length > 0 ? `
          <div class="filters">
            <strong>Active Filters:</strong>
            ${params.filtersSummary.map(f => `<span>• ${f}</span>`).join('')}
          </div>
        ` : ''}

        ${params.summaryCards && params.summaryCards.length > 0 ? `
          <div class="summary-grid">
            ${params.summaryCards.map(c => `
              <div class="summary-card">
                <div class="summary-card-label">${c.label}</div>
                <div class="summary-card-value">${c.value}</div>
              </div>
            `).join('')}
          </div>
        ` : ''}

        <table>
          <thead>
            <tr>
              ${params.headers.map(h => `<th>${h}</th>`).join('')}
            </tr>
          </thead>
          <tbody>
            ${params.rows.map(row => `
              <tr>
                ${row.map(cell => `<td>${cell === null || cell === undefined ? '-' : cell}</td>`).join('')}
              </tr>
            `).join('')}
          </tbody>
        </table>

        <div class="footer">
          <div>VIDEEP SOLAR SYSTEMS ERP • System Generated Report</div>
          <div>Page 1 of 1</div>
        </div>

        <script>
          window.onload = function() {
            window.print();
          };
        </script>
      </body>
    </html>
  `;

  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();
}
