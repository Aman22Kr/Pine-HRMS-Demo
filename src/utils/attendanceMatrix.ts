import * as XLSX from 'xlsx';
import type { AttendanceRecord, AttendanceStatus, Employee } from '../types/hrms';

export interface MatrixDayPunch {
  day: number;
  date: string; // YYYY-MM-DD
  inRaw: string;
  outRaw: string;
  checkIn: string; // HH:MM or ''
  checkOut: string; // HH:MM or ''
  hours: number;
  status: 'Complete' | 'Missing Punch' | 'Absent';
}

export interface MatrixEmployeeRow {
  slNo: string;
  name: string;
  matchedEmployeeId: string | null;
  matchedBadgeId: string | null;
  daysWorked: number;
  completeDays: number;
  missingPunches: number;
  absentDays: number;
  totalHours: number;
  defaultMonthlyWage: number;
  days: MatrixDayPunch[];
}

export interface ParsedAttendanceMatrix {
  sheetName: string;
  month: string; // YYYY-MM
  dayCount: number;
  dayNumbers: number[];
  employees: MatrixEmployeeRow[];
  warnings: string[];
}

export type SalaryCalcBasis = 'days' | 'hours';

export interface CalculatedEmployeeSalary {
  monthlyWage: number;
  earnedSalary: number;
  rateLabel: string;
}

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function parsePunchTime(raw: unknown): { minutes: number; formatted: string } | null {
  if (raw === undefined || raw === null) return null;

  if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
    const h = raw.getHours();
    const m = raw.getMinutes();
    return { minutes: h * 60 + m, formatted: `${pad2(h)}:${pad2(m)}` };
  }

  if (typeof raw === 'number' && Number.isFinite(raw)) {
    // Ignore obviously empty/negative values
    if (raw < 0) return null;
    // Excel stores times as fractions of a day (0..1); datetimes have integer date + fraction
    const fraction = raw >= 1 ? raw - Math.floor(raw) : raw;
    const totalMinutes = Math.round(fraction * 24 * 60) % (24 * 60);
    const h = Math.floor(totalMinutes / 60);
    const m = totalMinutes % 60;
    return { minutes: totalMinutes, formatted: `${pad2(h)}:${pad2(m)}` };
  }

  const str = String(raw).trim();
  if (!str) return null;

  // Match 12-hour format like "8:33 AM", "11:03PM", "02:58:12 pm"
  const m12 = str.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)$/i);
  if (m12) {
    let h = Number(m12[1]);
    const m = Number(m12[2]);
    const ampm = m12[4].toUpperCase();
    if (h < 1 || h > 12 || m < 0 || m > 59) return null;
    if (ampm === 'AM' && h === 12) h = 0;
    if (ampm === 'PM' && h !== 12) h += 12;
    return { minutes: h * 60 + m, formatted: `${pad2(h)}:${pad2(m)}` };
  }

  // Match 24-hour format like "08:33", "18:14", "9:05:00"
  const m24 = str.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  if (m24) {
    const h = Number(m24[1]);
    const m = Number(m24[2]);
    if (h < 0 || h > 23 || m < 0 || m > 59) return null;
    return { minutes: h * 60 + m, formatted: `${pad2(h)}:${pad2(m)}` };
  }

  return null;
}

function norm(val: unknown): string {
  return String(val ?? '').trim().toLowerCase();
}

export function detectMatrixHeader(aoa: unknown[][]): {
  dayRowIdx: number;
  subHeaderRowIdx: number;
  slCol: number;
  nameCol: number;
  dayCols: { day: number; inCol: number; outCol: number }[];
} | null {
  const maxScan = Math.min(aoa.length, 8);

  for (let r = 1; r < maxScan; r++) {
    const subRow = aoa[r] ?? [];
    const dayRow = aoa[r - 1] ?? [];

    let iCount = 0;
    let oCount = 0;
    const dayCols: { day: number; inCol: number; outCol: number }[] = [];

    for (let c = 0; c < Math.max(subRow.length, dayRow.length); c++) {
      const sub = norm(subRow[c]);
      const nextSub = norm(subRow[c + 1]);
      if (sub === 'i' || sub === 'in') iCount++;
      if (sub === 'o' || sub === 'out') oCount++;

      const dayCandidate = Number(String(dayRow[c] ?? '').trim());
      if (
        Number.isInteger(dayCandidate) &&
        dayCandidate >= 1 &&
        dayCandidate <= 31 &&
        (sub === 'i' || sub === 'in') &&
        (nextSub === 'o' || nextSub === 'out')
      ) {
        dayCols.push({ day: dayCandidate, inCol: c, outCol: c + 1 });
        c++; // skip paired out column
      }
    }

    if (dayCols.length >= 2 || (iCount >= 4 && oCount >= 4 && dayCols.length >= 1)) {
      let slCol = 0;
      let nameCol = 1;
      for (let hr = 0; hr <= r; hr++) {
        const headerRow = aoa[hr] ?? [];
        for (let c = 0; c < Math.min(headerRow.length, 5); c++) {
          const text = norm(headerRow[c]);
          if (text.includes('sl') && text.includes('no')) slCol = c;
          else if (text === 'name' || text.includes('employee name')) nameCol = c;
        }
      }
      return {
        dayRowIdx: r - 1,
        subHeaderRowIdx: r,
        slCol,
        nameCol,
        dayCols,
      };
    }
  }

  return null;
}

export function isAttendanceMatrixSheet(aoa: unknown[][]): boolean {
  return detectMatrixHeader(aoa) !== null;
}

function normalizeName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function parseAttendanceMatrixSheet(
  aoa: unknown[][],
  employees: Employee[],
  monthValue: string,
  defaultMonthlyWage = 15000,
  sheetName = 'Attendance'
): ParsedAttendanceMatrix {
  const header = detectMatrixHeader(aoa);
  if (!header) {
    throw new Error('Could not detect the monthly In/Out (I / O) attendance matrix layout.');
  }

  const safeMonth = /^\d{4}-\d{2}$/.test(monthValue) ? monthValue : '2026-12';
  const empByName = new Map<string, Employee>();
  for (const emp of employees) {
    empByName.set(normalizeName(emp.name), emp);
  }

  const parsedEmployees: MatrixEmployeeRow[] = [];
  const warnings: string[] = [];

  for (let r = header.subHeaderRowIdx + 1; r < aoa.length; r++) {
    const row = aoa[r] ?? [];
    const rawName = String(row[header.nameCol] ?? '').trim();
    const rawSl = String(row[header.slCol] ?? '').trim();

    if (!rawName) continue;
    // Skip column-numbering row (e.g. "1", "2", ..., "5")
    if (/^\d+$/.test(rawName)) continue;
    // Skip summary / footer rows
    const lowName = rawName.toLowerCase();
    if (lowName === 'name' || lowName.startsWith('total') || lowName.startsWith('signature')) continue;

    // Check if row has at least one punch or non-empty day cell
    let daysWorked = 0;
    let completeDays = 0;
    let missingPunches = 0;
    let absentDays = 0;
    let totalMinutes = 0;
    const days: MatrixDayPunch[] = [];

    for (const { day, inCol, outCol } of header.dayCols) {
      const inVal = row[inCol];
      const outVal = row[outCol];
      const inParsed = parsePunchTime(inVal);
      const outParsed = parsePunchTime(outVal);
      const dateStr = `${safeMonth}-${pad2(day)}`;

      if (inParsed && outParsed) {
        let diff = outParsed.minutes - inParsed.minutes;
        if (diff < 0) diff += 24 * 60; // overnight shift
        const hours = Math.round((diff / 60) * 100) / 100;
        totalMinutes += diff;
        daysWorked++;
        completeDays++;
        days.push({
          day,
          date: dateStr,
          inRaw: String(inVal ?? '').trim(),
          outRaw: String(outVal ?? '').trim(),
          checkIn: inParsed.formatted,
          checkOut: outParsed.formatted,
          hours,
          status: 'Complete',
        });
      } else if (inParsed || outParsed) {
        daysWorked++;
        missingPunches++;
        days.push({
          day,
          date: dateStr,
          inRaw: String(inVal ?? '').trim(),
          outRaw: String(outVal ?? '').trim(),
          checkIn: inParsed?.formatted ?? '--:--',
          checkOut: outParsed?.formatted ?? '--:--',
          hours: 0,
          status: 'Missing Punch',
        });
      } else {
        absentDays++;
        days.push({
          day,
          date: dateStr,
          inRaw: '',
          outRaw: '',
          checkIn: '--:--',
          checkOut: '--:--',
          hours: 0,
          status: 'Absent',
        });
      }
    }

    if (daysWorked === 0 && !rawSl) {
      // Likely a stray note row with zero attendance data
      const hasAnyDayText = header.dayCols.some(
        ({ inCol, outCol }) => String(row[inCol] ?? '').trim() !== '' || String(row[outCol] ?? '').trim() !== ''
      );
      if (!hasAnyDayText) continue;
    }

    const matched = empByName.get(normalizeName(rawName));
    const empWage = matched
      ? (matched.wage ?? Math.round((matched.salary || 0) / 12))
      : defaultMonthlyWage;

    if (missingPunches > 0) {
      warnings.push(
        `${rawName}: ${missingPunches} ${missingPunches === 1 ? 'day has' : 'days have'} a single punch (missing In or Out time).`
      );
    }

    parsedEmployees.push({
      slNo: rawSl || String(parsedEmployees.length + 1),
      name: rawName,
      matchedEmployeeId: matched?.id ?? null,
      matchedBadgeId: matched?.badgeId ?? null,
      daysWorked,
      completeDays,
      missingPunches,
      absentDays,
      totalHours: Math.round((totalMinutes / 60) * 100) / 100,
      defaultMonthlyWage: empWage,
      days,
    });
  }

  return {
    sheetName,
    month: safeMonth,
    dayCount: header.dayCols.length,
    dayNumbers: header.dayCols.map((d) => d.day),
    employees: parsedEmployees,
    warnings,
  };
}

export function calculateSalaryFromMatrix(
  row: Pick<MatrixEmployeeRow, 'daysWorked' | 'totalHours'>,
  monthlyWage: number,
  basis: SalaryCalcBasis,
  baseDays: number,
  shiftHoursPerDay = 8
): CalculatedEmployeeSalary {
  const wage = Number.isFinite(monthlyWage) && monthlyWage > 0 ? monthlyWage : 0;
  const safeBaseDays = Number.isFinite(baseDays) && baseDays > 0 ? baseDays : 26;
  const safeShiftHours = Number.isFinite(shiftHoursPerDay) && shiftHoursPerDay > 0 ? shiftHoursPerDay : 8;

  if (basis === 'hours') {
    const hourlyRate = wage / (safeBaseDays * safeShiftHours);
    return {
      monthlyWage: wage,
      earnedSalary: Math.round(hourlyRate * row.totalHours),
      rateLabel: `₹${Math.round(hourlyRate)}/hr`,
    };
  }

  const dailyRate = wage / safeBaseDays;
  return {
    monthlyWage: wage,
    earnedSalary: Math.round(dailyRate * row.daysWorked),
    rateLabel: `₹${Math.round(dailyRate)}/day`,
  };
}

export function buildAttendanceRecordsFromMatrix(
  matrix: ParsedAttendanceMatrix,
  employees: Employee[]
): Omit<AttendanceRecord, 'id'>[] {
  const records: Omit<AttendanceRecord, 'id'>[] = [];
  for (const row of matrix.employees) {
    if (!row.matchedEmployeeId) continue;
    const emp = employees.find((e) => e.id === row.matchedEmployeeId);
    const shift = emp?.shift ?? 'Regular Shift';
    for (const d of row.days) {
      if (d.status === 'Absent') continue;
      let status: AttendanceStatus = 'On Time';
      if (d.status === 'Missing Punch') {
        status = 'Early Departure';
      } else if (d.checkIn > '09:30') {
        status = 'Late Arrival';
      }
      records.push({
        employeeId: row.matchedEmployeeId,
        date: d.date,
        checkIn: d.checkIn,
        checkOut: d.checkOut,
        workedHours: Math.round(d.hours * 10) / 10,
        status,
        shift,
        validated: d.status === 'Complete',
        note: d.status === 'Missing Punch' ? 'Single punch in uploaded sheet' : `Imported from ${matrix.sheetName}`,
      });
    }
  }
  return records;
}

export function buildSampleAttendanceMatrixBytes(dayCount = 30): Uint8Array {
  const row1: string[] = ['Sl No in Emp Register', 'Name', 'TIME SHOULD BE ENTERED AGAINST EACH ENTRY'];
  const row2: (string | number)[] = ['', ''];
  const row3: string[] = ['', ''];
  const row4: (string | number)[] = [1, 2];

  for (let d = 1; d <= dayCount; d++) {
    row2.push(d, '');
    row3.push('I', 'O');
  }
  while (row1.length < row2.length) row1.push('');
  while (row4.length < row2.length) row4.push('');
  row4[row4.length - 1] = 5;

  const samplePeople = [
    { sl: 1, name: 'Ananya Sharma', baseIn: '8:33 AM', baseOut: '4:58 PM' },
    { sl: 2, name: 'Kavya Nair', baseIn: '8:45 AM', baseOut: '5:10 PM' },
    { sl: 3, name: 'Rohan Kulkarni', baseIn: '9:02 AM', baseOut: '5:35 PM' },
    { sl: 4, name: 'Priya Raman', baseIn: '8:28 AM', baseOut: '4:42 PM' },
    { sl: 5, name: 'ABHI ORAM', baseIn: '8:35 AM', baseOut: '4:26 PM' },
  ];

  const dataRows = samplePeople.map((p, idx) => {
    const r: (string | number)[] = [p.sl, p.name];
    for (let d = 1; d <= dayCount; d++) {
      // Sundays (days 6, 13, 20, 27) off
      if (d === 6 || d === 13 || d === 20 || d === 27) {
        r.push('', '');
      } else if (d === 11 && idx === 4) {
        // Sample single punch
        r.push('8:25 AM', '');
      } else if (d === 4 && idx === 4) {
        r.push('', '4:30 PM');
      } else {
        r.push(p.baseIn, p.baseOut);
      }
    }
    return r;
  });

  const aoa = [row1, row2, row3, row4, ...dataRows];
  const ws = XLSX.utils.aoa_to_sheet(aoa);

  const merges: XLSX.Range[] = [
    { s: { r: 0, c: 0 }, e: { r: 2, c: 0 } },
    { s: { r: 0, c: 1 }, e: { r: 2, c: 1 } },
    { s: { r: 0, c: 2 }, e: { r: 0, c: 2 + dayCount * 2 - 1 } },
  ];
  for (let d = 0; d < dayCount; d++) {
    merges.push({ s: { r: 1, c: 2 + d * 2 }, e: { r: 1, c: 2 + d * 2 + 1 } });
  }
  ws['!merges'] = merges;

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Attendance Sheet');
  const buf = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;
  return new Uint8Array(buf);
}

export function buildAttendanceSalarySummaryBytes(
  matrix: ParsedAttendanceMatrix,
  wageOverrides: Record<string, number>,
  basis: SalaryCalcBasis,
  baseDays: number,
  shiftHoursPerDay: number
): Uint8Array {
  const summaryHeader = [
    'Sl No',
    'Employee Name',
    'Badge ID',
    'Days Worked',
    'Complete Days',
    'Missing Punches',
    'Absent Days',
    'Total Hours Worked',
    'Monthly Wage (INR)',
    'Calculation Basis',
    'Calculated Salary (INR)',
  ];

  let totalDaysWorked = 0;
  let totalHoursWorked = 0;
  let totalSalary = 0;

  const summaryRows = matrix.employees.map((row) => {
    const monthlyWage = wageOverrides[row.name] ?? row.defaultMonthlyWage;
    const calc = calculateSalaryFromMatrix(row, monthlyWage, basis, baseDays, shiftHoursPerDay);
    totalDaysWorked += row.daysWorked;
    totalHoursWorked += row.totalHours;
    totalSalary += calc.earnedSalary;
    return [
      row.slNo,
      row.name,
      row.matchedBadgeId ?? 'Unmatched',
      row.daysWorked,
      row.completeDays,
      row.missingPunches,
      row.absentDays,
      row.totalHours,
      calc.monthlyWage,
      basis === 'days' ? `Daily (÷ ${baseDays} days)` : `Hourly (÷ ${baseDays * shiftHoursPerDay} hrs)`,
      calc.earnedSalary,
    ];
  });

  const summaryAoa: (string | number)[][] = [
    [`Attendance & Salary Summary - ${matrix.month}`],
    [`Source Sheet: ${matrix.sheetName} | Days in Sheet: ${matrix.dayCount}`],
    [],
    summaryHeader,
    ...summaryRows,
    [
      '',
      'TOTAL',
      '',
      totalDaysWorked,
      '',
      '',
      '',
      Math.round(totalHoursWorked * 100) / 100,
      '',
      '',
      totalSalary,
    ],
  ];

  const detailAoa: (string | number)[][] = [
    ['Employee Name', 'Day', 'Date', 'Check In', 'Check Out', 'Worked Hours', 'Status'],
    ...matrix.employees.flatMap((emp) =>
      emp.days.map((d) => [emp.name, d.day, d.date, d.checkIn, d.checkOut, d.hours, d.status])
    ),
  ];

  const wsSummary = XLSX.utils.aoa_to_sheet(summaryAoa);
  wsSummary['!cols'] = [
    { wch: 8 },
    { wch: 28 },
    { wch: 12 },
    { wch: 13 },
    { wch: 14 },
    { wch: 16 },
    { wch: 12 },
    { wch: 18 },
    { wch: 18 },
    { wch: 22 },
    { wch: 22 },
  ];

  const wsDetail = XLSX.utils.aoa_to_sheet(detailAoa);
  wsDetail['!cols'] = [{ wch: 28 }, { wch: 6 }, { wch: 12 }, { wch: 10 }, { wch: 10 }, { wch: 13 }, { wch: 15 }];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Salary Summary');
  XLSX.utils.book_append_sheet(wb, wsDetail, 'Daily Punches');
  const buf = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;
  return new Uint8Array(buf);
}
