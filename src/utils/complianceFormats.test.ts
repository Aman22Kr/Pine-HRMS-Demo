import test from 'node:test';
import assert from 'node:assert/strict';
import * as XLSX from 'xlsx';
import {
  formatMonthLabel,
  buildComplianceDocumentData,
  buildComplianceFilename,
  buildComplianceExcelBytes,
  buildCompliancePdfBytes,
} from './complianceFormats';
import type { Employee } from '../types/hrms';

const sampleEmployee: Employee = {
  id: 'emp-test',
  badgeId: 'PTH0099',
  name: 'Rajeshwari Deshpande',
  email: '',
  phone: '+91 98221 77889',
  department: 'Operations',
  role: 'Safety Supervisor',
  shift: 'Regular Shift',
  managerId: null,
  company: 'Pine Technologies Pvt. Ltd.',
  status: 'Active',
  workMode: 'On-site',
  online: true,
  checkedInToday: true,
  onLeaveToday: false,
  shiftAssigned: true,
  gender: 'Female',
  hireDate: '2026-12-22',
  birthday: '05-15',
  salary: 240000,
  location: 'Pune, MH',
  workName: 'Pune Chakan Unit',
  aadhaar: '4512 8890 1234',
  pan: 'ABCPD1234K',
  wage: 20000,
  pfNumber: 'MH/PUN/0042819/000/99901',
  esicNumber: '31-00-991122-001',
  esicRevalidationDate: '2027-03-31',
  recoveries: {
    advance: 2000,
    fine: 250,
    damage: 0,
    other: 150,
    remarks: 'Uniform & tool advance',
  },
};

test('formatMonthLabel and buildComplianceFilename format selected month cleanly', () => {
  assert.equal(formatMonthLabel('2026-11'), 'November 2026');
  assert.equal(formatMonthLabel('2027-01'), 'January 2027');
  assert.equal(buildComplianceFilename(sampleEmployee, 'form-c', '2026-11', 'excel'), 'form-c-PTH0099-2026-11.xlsx');
  assert.equal(buildComplianceFilename(sampleEmployee, 'esic-format', '2027-01', 'pdf'), 'esic-format-PTH0099-2027-01.pdf');
});

test('buildComplianceDocumentData computes accurate totals for Form C, PF, and ESIC', () => {
  const formC = buildComplianceDocumentData(sampleEmployee, 'form-c', '2026-11', 'Pine Technologies Pvt. Ltd.');
  assert.equal(formC.monthLabel, 'November 2026');
  assert.equal(formC.summaryRow[3], 'Rs. 2,400');

  const pf = buildComplianceDocumentData(sampleEmployee, 'pf-format', '2026-11', 'Pine Technologies Pvt. Ltd.');
  assert.equal(pf.summaryRow[3], 'Rs. 5,000'); // 12% (2400) + 13% (2600)

  const esic = buildComplianceDocumentData(sampleEmployee, 'esic-format', '2026-11', 'Pine Technologies Pvt. Ltd.');
  assert.equal(esic.summaryRow[3], 'Rs. 800'); // 0.75% (150) + 3.25% (650)
});

test('buildComplianceExcelBytes generates a valid parseable xlsx workbook with selected month', () => {
  const bytes = buildComplianceExcelBytes(sampleEmployee, 'pf-format', '2026-10', 'Pine Technologies Pvt. Ltd.');
  assert.ok(bytes.byteLength > 100);
  const wb = XLSX.read(bytes, { type: 'array' });
  assert.deepEqual(wb.SheetNames, ['PF Format']);
  const rows = XLSX.utils.sheet_to_json<string[]>(wb.Sheets['PF Format'], { header: 1 });
  const flat = rows.flat().join(' ');
  assert.ok(flat.includes('October 2026'));
  assert.ok(flat.includes('Rajeshwari Deshpande'));
  assert.ok(flat.includes('MH/PUN/0042819/000/99901'));
});

test('buildCompliancePdfBytes generates a valid PDF 1.4 binary with xref and selected month', () => {
  const bytes = buildCompliancePdfBytes(sampleEmployee, 'form-c', '2026-09', 'Pine Technologies Pvt. Ltd.');
  const text = new TextDecoder().decode(bytes);
  assert.ok(text.startsWith('%PDF-1.4\n'));
  assert.ok(text.includes('xref'));
  assert.ok(text.includes('%%EOF'));
  assert.ok(text.includes('September 2026'));
  assert.ok(text.includes('Rajeshwari Deshpande'));
  assert.ok(text.includes('Rs. 2,400'));
});
