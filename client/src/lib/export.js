import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

function safeName(text) {
  return String(text || 'report')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 40);
}

export function exportScanToPdf(scan) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header Banner
  doc.setFillColor(11, 18, 32);
  doc.rect(0, 0, pageWidth, 88, 'F');
  doc.setTextColor(16, 185, 129);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('InternShield', 40, 38);
  doc.setTextColor(226, 232, 240);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text('Internship Scam Detection & Verification Audit Report', 40, 56);
  doc.text(`Generated: ${new Date().toLocaleString()}`, pageWidth - 40, 38, { align: 'right' });
  doc.text(`Report ID: #IS-${scan.id || 'LIVE'}`, pageWidth - 40, 56, { align: 'right' });

  // Verdict badge bar
  const verdictColor =
    scan.verdict === 'Safe'
      ? [16, 185, 129]
      : scan.verdict === 'Suspicious'
      ? [245, 158, 11]
      : [239, 68, 68];

  doc.setFillColor(...verdictColor);
  doc.roundedRect(40, 108, pageWidth - 80, 56, 8, 8, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text(`VERDICT: ${scan.verdictLabel.toUpperCase()}`, 56, 133);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(
    `Trust Score: ${scan.trustScore}/100   |   Risk Score: ${scan.riskScore}/100   |   Confidence: ${scan.confidence}%`,
    56,
    151
  );

  // Summary paragraph
  doc.setTextColor(30, 41, 59);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  const summaryLines = doc.splitTextToSize(scan.verdictSummary, pageWidth - 80);
  doc.text(summaryLines, 40, 186);

  let cursorY = 192 + summaryLines.length * 14;

  // Posting Metadata Table
  autoTable(doc, {
    startY: cursorY,
    head: [['Internship Field', 'Submitted Detail']],
    body: [
      ['Role Title', scan.title],
      ['Company', scan.company],
      ['Application URL', scan.url || 'Not provided'],
      ['Recruiter Email', scan.email || 'Not provided'],
      ['Monthly Stipend', scan.stipendMonthly ? `${scan.stipendMonthly} ${scan.currency}` : 'Not specified'],
      ['Duration / Mode', `${scan.durationMonths} month(s) • ${scan.workMode}`],
      ['Payment Requested?', scan.paymentRequested ? 'YES (Critical Warning)' : 'No'],
      ['DNS MX Check', scan.domainInfo?.dns?.status || 'N/A'],
    ],
    theme: 'striped',
    headStyles: { fillColor: [15, 23, 42] },
    styles: { fontSize: 9, cellPadding: 5 },
    margin: { left: 40, right: 40 },
  });

  cursorY = doc.lastAutoTable.finalY + 18;

  // Category Breakdown Table
  autoTable(doc, {
    startY: cursorY,
    head: [['Risk Category', 'Risk Points', 'Max Points', 'Risk Level %']],
    body: (scan.breakdown || []).map((b) => [
      b.category,
      `${b.riskPoints}`,
      `${b.maxPoints}`,
      `${b.riskPercent}%`,
    ]),
    theme: 'grid',
    headStyles: { fillColor: [16, 185, 129] },
    styles: { fontSize: 9, cellPadding: 5 },
    margin: { left: 40, right: 40 },
  });

  cursorY = doc.lastAutoTable.finalY + 18;

  // Red Flags Table
  if (scan.flags && scan.flags.length > 0) {
    autoTable(doc, {
      startY: cursorY,
      head: [['Severity', 'Detected Red Flag', 'Details']],
      body: scan.flags.map((f) => [f.severity.toUpperCase(), f.title, f.detail]),
      theme: 'striped',
      headStyles: { fillColor: [220, 38, 38] },
      styles: { fontSize: 8.5, cellPadding: 5 },
      columnStyles: { 0: { cellWidth: 68 }, 1: { cellWidth: 165 } },
      margin: { left: 40, right: 40 },
    });
    cursorY = doc.lastAutoTable.finalY + 18;
  }

  // Positive Signals
  if (scan.positives && scan.positives.length > 0) {
    autoTable(doc, {
      startY: cursorY,
      head: [['Positive Trust Signal', 'Evidence']],
      body: scan.positives.map((p) => [p.title, p.detail]),
      theme: 'striped',
      headStyles: { fillColor: [5, 150, 105] },
      styles: { fontSize: 8.5, cellPadding: 5 },
      margin: { left: 40, right: 40 },
    });
    cursorY = doc.lastAutoTable.finalY + 18;
  }

  // Recommendations
  if (scan.recommendations && scan.recommendations.length > 0) {
    autoTable(doc, {
      startY: cursorY,
      head: [['Recommended Next Safety Steps']],
      body: scan.recommendations.map((r, i) => [`${i + 1}. ${r}`]),
      theme: 'plain',
      headStyles: { fillColor: [30, 41, 59], textColor: 255 },
      styles: { fontSize: 9, cellPadding: 5 },
      margin: { left: 40, right: 40 },
    });
  }

  // Footer
  const pageCount = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `InternShield Automated Risk Assessment • Heuristic & Threat-Intel Guidance • Page ${i} of ${pageCount}`,
      pageWidth / 2,
      doc.internal.pageSize.getHeight() - 20,
      { align: 'center' }
    );
  }

  doc.save(`internshield-${safeName(scan.company)}-${scan.id || 'scan'}.pdf`);
}

export function exportScanToCsv(scan) {
  const esc = (v) => {
    const s = String(v ?? '');
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const rows = [
    ['Field', 'Value'],
    ['Report ID', scan.id || 'LIVE'],
    ['Date', scan.createdAt || new Date().toISOString()],
    ['Title', scan.title],
    ['Company', scan.company],
    ['URL', scan.url],
    ['Email', scan.email],
    ['Stipend', `${scan.stipendMonthly} ${scan.currency}`],
    ['Verdict', `${scan.verdict} (${scan.verdictLabel})`],
    ['Trust Score', scan.trustScore],
    ['Risk Score', scan.riskScore],
    ['Confidence %', scan.confidence],
    ['Red Flags', (scan.flags || []).map((f) => `[${f.severity}] ${f.title}`).join(' | ')],
    ['Positive Signals', (scan.positives || []).map((p) => p.title).join(' | ')],
    ['Recommendations', (scan.recommendations || []).join(' | ')],
  ];
  const csv = rows.map((r) => r.map(esc).join(',')).join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `internshield-${safeName(scan.company)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
