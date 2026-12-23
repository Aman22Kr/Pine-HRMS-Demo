import test from 'node:test';
import assert from 'node:assert/strict';
import * as XLSX from 'xlsx';
import {
  parsePunchTime,
  isAttendanceMatrixSheet,
  parseAttendanceMatrixSheet,
  calculateSalaryFromMatrix,
  buildSampleAttendanceMatrixBytes,
  buildAttendanceSalarySummaryBytes,
} from './attendanceMatrix';
import type { Employee } from '../types/hrms';

const sampleEmployees: Employee[] = [
  {
    id: 'emp-0',
    badgeId: 'PTH0001',
    name: 'Ananya Sharma',
    email: 'ananya@pinehrms.in',
    phone: '+91 98450 11200',
    department: 'Human Resources',
    role: 'VP of People & HR',
    shift: 'Regular Shift',
    managerId: null,
    company: 'Pine Technologies Pvt. Ltd.',
    status: 'Active',
    workMode: 'Hybrid',
    online: true,
    checkedInToday: true,
    onLeaveToday: false,
    shiftAssigned: true,
    gender: 'Female',
    hireDate: '2021-04-12',
    birthday: '12-27',
    salary: 360000,
    wage: 30000,
    location: 'Bengaluru, KA',
  },
];

test('parsePunchTime handles 12-hour AM/PM, 24-hour, and Excel serial fractions', () => {
  assert.deepEqual(parsePunchTime('8:33 AM'), { minutes: 513, formatted: '08:33' });
  assert.deepEqual(parsePunchTime('2:58 PM'), { minutes: 898, formatted: '14:58' });
  assert.deepEqual(parsePunchTime('11:03 PM'), { minutes: 1383, formatted: '23:03' });
  assert.deepEqual(parsePunchTime('12:00 AM'), { minutes: 0, formatted: '00:00' });
  assert.deepEqual(parsePunchTime('12:30 PM'), { minutes: 750, formatted: '12:30' });
  assert.deepEqual(parsePunchTime('14:15'), { minutes: 855, formatted: '14:15' });
  assert.deepEqual(parsePunchTime(0.5), { minutes: 720, formatted: '12:00' });
  assert.equal(parsePunchTime(''), null);
});

test('parseAttendanceMatrixSheet parses the exact multi-row I/O matrix, skips row 4 numbering, and counts single punches', () => {
  const aoa: unknown[][] = [
    ['Sl No in Emp Register', 'Name', 'TIME SHOULD BE ENTERED AGAINST EACH ENTRY', '', '', '', '', '', '', ''],
    ['', '', 1, '', 2, '', 3, '', 4, ''],
    ['', '', 'I', 'O', 'I', 'O', 'I', 'O', 'I', 'O'],
    [1, 2, '', '', '', '', '', '', '', 5],
    ['', 'ABHI ORAM', '8:33 AM', '2:58 PM', '8:33 AM', '4:01 PM', '8:30 AM', '', '', '4:30 PM'],
    [2, 'Ananya Sharma', '9:00 AM', '5:00 PM', '9:00 AM', '5:00 PM', '', '', '9:00 AM', '5:30 PM'],
  ];

  assert.equal(isAttendanceMatrixSheet(aoa), true);

  const parsed = parseAttendanceMatrixSheet(aoa, sampleEmployees, '2026-11', 15000, 'Sheet1');
  assert.equal(parsed.dayCount, 4);
  assert.equal(parsed.employees.length, 2);

  const abhi = parsed.employees[0];
  assert.equal(abhi.name, 'ABHI ORAM');
  assert.equal(abhi.matchedEmployeeId, null);
  assert.equal(abhi.daysWorked, 4);
  assert.equal(abhi.completeDays, 2);
  assert.equal(abhi.missingPunches, 2);
  assert.equal(abhi.absentDays, 0);
  // Day 1: 6h 25m (385m), Day 2: 7h 28m (448m) => 833m = 13.88 hrs
  assert.equal(abhi.totalHours, 13.88);
  assert.equal(abhi.defaultMonthlyWage, 15000);

  const ananya = parsed.employees[1];
  assert.equal(ananya.matchedEmployeeId, 'emp-0');
  assert.equal(ananya.daysWorked, 3);
  assert.equal(ananya.completeDays, 3);
  assert.equal(ananya.missingPunches, 0);
  assert.equal(ananya.absentDays, 1);
  // Day 1: 8h, Day 2: 8h, Day 4: 8.5h => 24.5h
  assert.equal(ananya.totalHours, 24.5);
  assert.equal(ananya.defaultMonthlyWage, 30000);

  // Salary calculations
  const byDays = calculateSalaryFromMatrix(ananya, 30000, 'days', 30, 8);
  assert.equal(byDays.earnedSalary, 3000); // 30000 / 30 * 3
  const byHours = calculateSalaryFromMatrix(ananya, 24000, 'hours', 30, 8);
  assert.equal(byHours.earnedSalary, 2450); // 24000 / 240 * 24.5
});

test('sample matrix generator and salary summary exporter round-trip cleanly with xlsx', () => {
  const sampleBytes = buildSampleAttendanceMatrixBytes(30);
  const wb = XLSX.read(sampleBytes, { type: 'array' });
  const aoa = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '' });
  assert.equal(isAttendanceMatrixSheet(aoa), true);

  const parsed = parseAttendanceMatrixSheet(aoa, sampleEmployees, '2026-12', 18000, wb.SheetNames[0]);
  assert.equal(parsed.dayCount, 30);
  assert.equal(parsed.employees.length, 5);

  const summaryBytes = buildAttendanceSalarySummaryBytes(parsed, {}, 'days', 26, 8);
  const outWb = XLSX.read(summaryBytes, { type: 'array' });
  assert.deepEqual(outWb.SheetNames, ['Salary Summary', 'Daily Punches']);
});
