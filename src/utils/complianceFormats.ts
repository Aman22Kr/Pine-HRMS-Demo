import * as XLSX from 'xlsx';
import { computeSocialSecurity } from './hrmsLogic';
import type { Employee } from '../types/hrms';

export type ComplianceFormatId = 'form-c' | 'pf-format' | 'esic-format';
export type ComplianceFileType = 'excel' | 'pdf';

export const COMPLIANCE_FORMATS: {
  id: ComplianceFormatId;
  label: string;
  docTitle: string;
  subtitle: string;
  sheetName: string;
}[] = [
  {
    id: 'form-c',
    label: 'Form C (recovery, government record)',
    docTitle: 'Form C - Register of Recoveries',
    subtitle: 'Statutory Recovery & Deduction Record (Demo Format)',
    sheetName: 'Form C',
  },
  {
    id: 'pf-format',
    label: 'PF format',
    docTitle: 'PF Monthly Return Statement',
    subtitle: 'Employees Provident Fund ECR Summary (Demo Format)',
    sheetName: 'PF Format',
  },
  {
    id: 'esic-format',
    label: 'ESIC format',
    docTitle: 'ESIC Monthly Contribution Statement',
    subtitle: 'Employees State Insurance Contribution Summary (Demo Format)',
    sheetName: 'ESIC Format',
  },
];

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function formatMonthLabel(monthValue: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(monthValue.trim());
  if (!match) return monthValue || 'December 2026';
  const year = match[1];
  const monthIdx = Number(match[2]) - 1;
  if (monthIdx < 0 || monthIdx > 11) return monthValue;
  return `${MONTH_NAMES[monthIdx]} ${year}`;
}

function formatInrPlain(amount: number): string {
  const rounded = Math.round(amount * 100) / 100;
  return `Rs. ${rounded.toLocaleString('en-IN', {
    minimumFractionDigits: Number.isInteger(rounded) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

function sanitizePdfText(input: string): string {
  return input
    .replace(/₹/g, 'Rs. ')
    .replace(/[–—]/g, '-')
    .replace(/·/g, '|')
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[^\x20-\x7E]/g, ' ');
}

function pdfEscapeString(input: string): string {
  return sanitizePdfText(input)
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

export interface ComplianceDocumentData {
  format: (typeof COMPLIANCE_FORMATS)[number];
  monthValue: string;
  monthLabel: string;
  companyName: string;
  employeeName: string;
  badgeId: string;
  metadata: [string, string][];
  columns: string[];
  rows: string[][];
  summaryRow: string[];
  notes: string;
}

export function buildComplianceDocumentData(
  employee: Employee,
  formatId: ComplianceFormatId,
  monthValue: string,
  companyName: string
): ComplianceDocumentData {
  const format = COMPLIANCE_FORMATS.find((f) => f.id === formatId) ?? COMPLIANCE_FORMATS[0];
  const monthLabel = formatMonthLabel(monthValue);
  const monthlyWage = employee.wage ?? Math.round((employee.salary || 0) / 12);
  const ss = computeSocialSecurity(monthlyWage);
  const rec = employee.recoveries ?? { advance: 0, fine: 0, damage: 0, other: 0, remarks: '' };
  const totalRecovery = rec.advance + rec.fine + rec.damage + rec.other;

  const baseMeta: [string, string][] = [
    ['Company', companyName],
    ['Wage Month', monthLabel],
    ['Employee Name', employee.name],
    ['Employee ID', employee.badgeId],
    ['Designation', employee.role],
    ['Work Name / Site', employee.workName || employee.location || '-'],
    ['Aadhaar', employee.aadhaar || '-'],
    ['PAN', employee.pan || '-'],
  ];

  if (formatId === 'form-c') {
    const remarks = rec.remarks || 'No additional recovery remarks';
    return {
      format,
      monthValue,
      monthLabel,
      companyName,
      employeeName: employee.name,
      badgeId: employee.badgeId,
      metadata: baseMeta,
      columns: ['Component', 'Basis / Description', 'Month', 'Amount'],
      rows: [
        ['Advance', 'Salary / site advance recovery', monthLabel, formatInrPlain(rec.advance)],
        ['Fine', 'Disciplinary / attendance fine', monthLabel, formatInrPlain(rec.fine)],
        ['Damage', 'Loss or damage of company property', monthLabel, formatInrPlain(rec.damage)],
        ['Any other', 'Other statutory / authorized recovery', monthLabel, formatInrPlain(rec.other)],
      ],
      summaryRow: ['Total Recovery', remarks, monthLabel, formatInrPlain(totalRecovery)],
      notes: `Remarks: ${remarks}. Prepared as a demo Form C recovery record for ${monthLabel}.`,
    };
  }

  if (formatId === 'pf-format') {
    const pfTotal = Math.round((ss.pfEmployee + ss.pfEmployer) * 100) / 100;
    return {
      format,
      monthValue,
      monthLabel,
      companyName,
      employeeName: employee.name,
      badgeId: employee.badgeId,
      metadata: [
        ...baseMeta,
        ['PF / UAN Number', employee.pfNumber || 'Pending'],
        ['EPF Wage Cap', 'Rs. 25,000 / month'],
      ],
      columns: ['Particulars', 'Rate / Limit', 'Wage Base', 'Amount'],
      rows: [
        ['Gross Monthly Wage', 'Actual wage', formatInrPlain(ss.monthlyWage), formatInrPlain(ss.monthlyWage)],
        ['Employee PF Share', '12%', formatInrPlain(ss.pfWageBase), formatInrPlain(ss.pfEmployee)],
        ['Employer PF Share', '13%', formatInrPlain(ss.pfWageBase), formatInrPlain(ss.pfEmployer)],
        ['Gratuity Provision', '4.81% (1 yr service)', formatInrPlain(ss.monthlyWage), formatInrPlain(ss.gratuity)],
        ['Bonus Provision', '8.33% (30 days Apr-Mar)', formatInrPlain(ss.monthlyWage), formatInrPlain(ss.bonus)],
        ['Leave with Wages (LWW)', '5% (20 days Jan-Dec)', formatInrPlain(ss.monthlyWage), formatInrPlain(ss.leaveWithWages)],
      ],
      summaryRow: ['Total PF Remittance', 'Emp 12% + Er 13%', formatInrPlain(ss.pfWageBase), formatInrPlain(pfTotal)],
      notes: `Demo PF return summary for ${monthLabel}. Maximum PF contributory wage capped at Rs. 25,000.`,
    };
  }

  const esicTotal = Math.round((ss.esicEmployee + ss.esicEmployer) * 100) / 100;
  return {
    format,
    monthValue,
    monthLabel,
    companyName,
    employeeName: employee.name,
    badgeId: employee.badgeId,
    metadata: [
      ...baseMeta,
      ['ESIC Number', employee.esicNumber || (ss.esicEligible ? 'Pending' : 'Not Applicable')],
      ['Revalidation Date', employee.esicRevalidationDate || '-'],
    ],
    columns: ['Particulars', 'Rate / Eligibility', 'Wage / Status', 'Amount'],
    rows: [
      ['Monthly Gross Wage', '26 working days basis', formatInrPlain(ss.monthlyWage), formatInrPlain(ss.monthlyWage)],
      ['Daily Wage', 'Limit: Rs. 807.69 / day', ss.esicEligible ? 'Eligible' : 'Not Eligible', formatInrPlain(ss.dailyWage)],
      ['Employee ESIC Share', '0.75%', ss.esicEligible ? 'Applicable' : 'Exempt', formatInrPlain(ss.esicEmployee)],
      ['Employer ESIC Share', '3.25%', ss.esicEligible ? 'Applicable' : 'Exempt', formatInrPlain(ss.esicEmployer)],
    ],
    summaryRow: [
      'Total ESIC Remittance',
      ss.esicEligible ? 'Emp 0.75% + Er 3.25%' : 'Above wage limit',
      ss.esicEligible ? 'Eligible' : 'Not Eligible',
      formatInrPlain(esicTotal),
    ],
    notes: `Demo ESIC contribution statement for ${monthLabel}. Eligible when daily wage is up to Rs. 807.69 per day.`,
  };
}

export function buildComplianceFilename(
  employee: Pick<Employee, 'badgeId'>,
  formatId: ComplianceFormatId,
  monthValue: string,
  fileType: ComplianceFileType
): string {
  const safeBadge = (employee.badgeId || 'EMP').replace(/[^A-Za-z0-9_-]/g, '');
  const safeMonth = /^\d{4}-\d{2}$/.test(monthValue) ? monthValue : '2026-12';
  const ext = fileType === 'excel' ? 'xlsx' : 'pdf';
  return `${formatId}-${safeBadge}-${safeMonth}.${ext}`;
}

export function buildComplianceExcelBytes(
  employee: Employee,
  formatId: ComplianceFormatId,
  monthValue: string,
  companyName: string
): Uint8Array {
  const doc = buildComplianceDocumentData(employee, formatId, monthValue, companyName);
  const aoa: (string | number)[][] = [
    [doc.format.docTitle],
    [doc.format.subtitle],
    [],
    ...doc.metadata.map(([k, v]) => [k, v]),
    [],
    doc.columns,
    ...doc.rows,
    doc.summaryRow,
    [],
    [doc.notes],
  ];

  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws['!cols'] = [{ wch: 28 }, { wch: 30 }, { wch: 24 }, { wch: 22 }];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, doc.format.sheetName);
  const out = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;
  return new Uint8Array(out);
}

function wrapLine(text: string, maxChars: number): string[] {
  const words = sanitizePdfText(text).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [''];
  const lines: string[] = [];
  let current = words[0];
  for (let i = 1; i < words.length; i++) {
    if (current.length + 1 + words[i].length <= maxChars) {
      current += ` ${words[i]}`;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

export function buildCompliancePdfBytes(
  employee: Employee,
  formatId: ComplianceFormatId,
  monthValue: string,
  companyName: string
): Uint8Array {
  const doc = buildComplianceDocumentData(employee, formatId, monthValue, companyName);
  // A4 Portrait: 595 x 842 pt
  const pageW = 595;
  const marginX = 40;
  const contentW = pageW - marginX * 2;
  const ops: string[] = [];

  const drawText = (x: number, y: number, text: string, size = 10, bold = false, rgb = [0.09, 0.13, 0.2]) => {
    ops.push(
      `BT /${bold ? 'F2' : 'F1'} ${size} Tf ${rgb[0].toFixed(3)} ${rgb[1].toFixed(3)} ${rgb[2].toFixed(3)} rg 1 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)} Tm (${pdfEscapeString(text)}) Tj ET`
    );
  };

  const drawRect = (x: number, y: number, w: number, h: number, fillRgb?: number[], strokeRgb?: number[]) => {
    if (fillRgb && strokeRgb) {
      ops.push(`${fillRgb[0].toFixed(3)} ${fillRgb[1].toFixed(3)} ${fillRgb[2].toFixed(3)} rg ${strokeRgb[0].toFixed(3)} ${strokeRgb[1].toFixed(3)} ${strokeRgb[2].toFixed(3)} RG ${x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)} re B`);
    } else if (fillRgb) {
      ops.push(`${fillRgb[0].toFixed(3)} ${fillRgb[1].toFixed(3)} ${fillRgb[2].toFixed(3)} rg ${x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)} re f`);
    } else if (strokeRgb) {
      ops.push(`${strokeRgb[0].toFixed(3)} ${strokeRgb[1].toFixed(3)} ${strokeRgb[2].toFixed(3)} RG ${x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)} re S`);
    }
  };

  // Top brand header band (#E54F38)
  drawRect(0, 774, pageW, 68, [0.898, 0.310, 0.220]);
  drawText(marginX, 812, doc.format.docTitle, 17, true, [1, 1, 1]);
  drawText(marginX, 792, `${doc.format.subtitle}  |  ${doc.monthLabel}`, 9.5, false, [0.99, 0.92, 0.90]);

  // Company & Employee metadata card
  const metaRows = Math.ceil(doc.metadata.length / 2);
  const metaRowH = 22;
  const metaTopY = 750;
  const metaHeight = metaRows * metaRowH + 16;
  drawRect(marginX, metaTopY - metaHeight, contentW, metaHeight, [0.975, 0.98, 0.99], [0.86, 0.88, 0.92]);

  doc.metadata.forEach(([k, v], i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = marginX + 12 + col * (contentW / 2);
    const y = metaTopY - 20 - row * metaRowH;
    drawText(x, y, `${k}:`, 8.5, true, [0.35, 0.4, 0.48]);
    const truncated = v.length > 28 ? `${v.slice(0, 26)}..` : v;
    drawText(x + 92, y, truncated, 9, false, [0.09, 0.13, 0.2]);
  });

  // Table
  const colWidths = [148, 150, 110, contentW - 408];
  let cursorY = metaTopY - metaHeight - 28;
  drawText(marginX, cursorY + 10, `Contribution / Record Breakdown (${doc.monthLabel})`, 11, true, [0.09, 0.13, 0.2]);

  // Table header
  const headerH = 24;
  drawRect(marginX, cursorY - headerH, contentW, headerH, [0.12, 0.16, 0.24]);
  let colX = marginX;
  doc.columns.forEach((col, i) => {
    drawText(colX + 8, cursorY - 15.5, col, 8.5, true, [1, 1, 1]);
    colX += colWidths[i];
  });
  cursorY -= headerH;

  // Table body rows
  const rowH = 23;
  doc.rows.forEach((row, rIdx) => {
    const bg = rIdx % 2 === 1 ? [0.965, 0.972, 0.985] : [1, 1, 1];
    drawRect(marginX, cursorY - rowH, contentW, rowH, bg, [0.88, 0.9, 0.93]);
    let cx = marginX;
    row.forEach((cell, i) => {
      const clipped = cell.length > 30 ? `${cell.slice(0, 28)}..` : cell;
      drawText(cx + 8, cursorY - 15, clipped, 8.5, i === 0, [0.15, 0.2, 0.28]);
      cx += colWidths[i];
    });
    cursorY -= rowH;
  });

  // Summary row
  const sumH = 26;
  drawRect(marginX, cursorY - sumH, contentW, sumH, [0.99, 0.945, 0.935], [0.898, 0.310, 0.220]);
  let sx = marginX;
  doc.summaryRow.forEach((cell, i) => {
    const clipped = cell.length > 30 ? `${cell.slice(0, 28)}..` : cell;
    drawText(sx + 8, cursorY - 16.5, clipped, 9, true, [0.55, 0.15, 0.1]);
    sx += colWidths[i];
  });
  cursorY -= sumH + 24;

  // Notes section
  drawText(marginX, cursorY, 'Notes & Eligibility', 10, true, [0.09, 0.13, 0.2]);
  cursorY -= 15;
  wrapLine(doc.notes, 92).forEach((line) => {
    drawText(marginX, cursorY, line, 8.5, false, [0.35, 0.4, 0.48]);
    cursorY -= 13;
  });

  // Signature block
  const sigY = 120;
  ops.push('0.6 0.65 0.72 RG 0.6 w');
  ops.push(`${marginX} ${sigY} m ${marginX + 160} ${sigY} l S`);
  ops.push(`${pageW - marginX - 160} ${sigY} m ${pageW - marginX} ${sigY} l S`);
  drawText(marginX, sigY - 14, 'Authorised Signatory (HR / Compliance)', 8, false, [0.4, 0.45, 0.52]);
  drawText(pageW - marginX - 160, sigY - 14, `Employee Signature (${doc.employeeName})`, 8, false, [0.4, 0.45, 0.52]);

  // Footer
  drawText(marginX, 42, `Generated by Pine HRMS  |  ${doc.companyName}  |  Month: ${doc.monthLabel}  |  Demo Statutory Document`, 7.5, false, [0.5, 0.55, 0.62]);

  const contentStream = ops.join('\n');
  const enc = new TextEncoder();
  const streamBytes = enc.encode(contentStream);

  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n',
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n',
    `6 0 obj\n<< /Length ${streamBytes.byteLength} >>\nstream\n${contentStream}\nendstream\nendobj\n`,
  ];

  const header = '%PDF-1.4\n';
  const chunks: Uint8Array[] = [enc.encode(header)];
  const offsets: number[] = [0];
  let byteOffset = chunks[0].byteLength;

  for (const obj of objects) {
    offsets.push(byteOffset);
    const bytes = enc.encode(obj);
    chunks.push(bytes);
    byteOffset += bytes.byteLength;
  }

  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    xref += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  const trailer = `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${byteOffset}\n%%EOF\n`;
  chunks.push(enc.encode(xref + trailer));

  const totalLen = chunks.reduce((acc, c) => acc + c.byteLength, 0);
  const result = new Uint8Array(totalLen);
  let pos = 0;
  for (const chunk of chunks) {
    result.set(chunk, pos);
    pos += chunk.byteLength;
  }
  return result;
}

export function downloadComplianceFormat(
  employee: Employee,
  formatId: ComplianceFormatId,
  fileType: ComplianceFileType,
  monthValue: string,
  companyName: string
): string {
  const filename = buildComplianceFilename(employee, formatId, monthValue, fileType);
  const bytes =
    fileType === 'excel'
      ? buildComplianceExcelBytes(employee, formatId, monthValue, companyName)
      : buildCompliancePdfBytes(employee, formatId, monthValue, companyName);

  const mime =
    fileType === 'excel'
      ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      : 'application/pdf';

  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return filename;
}
