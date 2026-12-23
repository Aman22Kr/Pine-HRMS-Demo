import test from 'node:test';
import assert from 'node:assert/strict';
import {
  filterAndSortEmployees,
  computeDashboardKPIs,
  computeDepartmentHeadcount,
  computeTurnoverRate,
  getDaysOverdue,
  getOverdueTickets,
  countPendingApprovals,
  buildCSV,
  getInitials,
  getComplianceStatus,
  computeVehicleStats,
  calculateWorkedHours,
  parseAttendanceImportRows,
  getBatchablePayslips,
  computePayrollSummary,
  computeSocialSecurity,
  computeEmployeeMonthlyPay,
  normalizePayrollStatus,
  formatPeriodRange,
} from './hrmsLogic';
import type { Employee, Payslip, Ticket, Vehicle } from '../types/hrms';

const sampleEmployees: Employee[] = [
  {
    id: '1',
    badgeId: 'NTI0001',
    name: 'Emily Carter',
    email: 'emily@pine.test',
    phone: '+1 512 555 0101',
    department: 'Engineering',
    role: 'Engineering Lead',
    shift: 'Regular Shift',
    managerId: null,
    company: 'Northwind Technologies Inc.',
    status: 'Active',
    workMode: 'Hybrid',
    online: true,
    checkedInToday: true,
    onLeaveToday: false,
    shiftAssigned: true,
    gender: 'Female',
    hireDate: '2026-12-05',
    birthday: '04-12',
    salary: 145000,
    location: 'Austin, TX',
  },
  {
    id: '2',
    badgeId: 'NTI0002',
    name: 'Marcus Johnson',
    email: 'marcus@pine.test',
    phone: '+1 512 555 0102',
    department: 'Sales',
    role: 'Sales Director',
    shift: 'Evening Shift',
    managerId: '1',
    company: 'Northwind Technologies Inc.',
    status: 'Active',
    workMode: 'On-site',
    online: false,
    checkedInToday: false,
    onLeaveToday: true,
    shiftAssigned: true,
    gender: 'Male',
    hireDate: '2024-03-10',
    birthday: '08-22',
    salary: 132000,
    location: 'Austin, TX',
  },
  {
    id: '3',
    badgeId: 'NTI0003',
    name: 'Liam OConnor',
    email: 'liam@pine.test',
    phone: '+1 512 555 0103',
    department: 'Engineering',
    role: 'Backend Engineer',
    shift: 'Morning Shift',
    managerId: '1',
    company: 'Northwind Technologies Inc.',
    status: 'Active',
    workMode: 'Remote',
    online: false,
    checkedInToday: false,
    onLeaveToday: false,
    shiftAssigned: false,
    gender: 'Male',
    hireDate: '2025-07-01',
    birthday: '12-22',
    salary: 118000,
    location: 'Remote',
  },
];

test('filterAndSortEmployees filters by search, department, and sorts correctly', () => {
  const byDept = filterAndSortEmployees(sampleEmployees, { department: 'Engineering', sortBy: 'salary', sortDir: 'desc' });
  assert.equal(byDept.length, 2);
  assert.equal(byDept[0].name, 'Emily Carter');

  const byQuery = filterAndSortEmployees(sampleEmployees, { search: 'sales' });
  assert.equal(byQuery.length, 1);
  assert.equal(byQuery[0].id, '2');
});

test('computeDashboardKPIs computes active headcount and daily states', () => {
  const kpis = computeDashboardKPIs(sampleEmployees, '2026-12-22');
  assert.equal(kpis.totalEmployees, 3);
  assert.equal(kpis.hiredThisMonth, 1);
  assert.equal(kpis.checkedInToday, 1);
  assert.equal(kpis.onLeaveToday, 1);
  assert.equal(kpis.noShiftAssigned, 1);
  assert.equal(kpis.notCheckedInToday, 1);
});

test('computeDepartmentHeadcount aggregates active employees descending', () => {
  const counts = computeDepartmentHeadcount(sampleEmployees);
  assert.deepEqual(counts, [
    { name: 'Engineering', value: 2 },
    { name: 'Sales', value: 1 },
  ]);
});

test('computeTurnoverRate rounds to 1 decimal and guards divide-by-zero', () => {
  assert.equal(computeTurnoverRate(11, 34), 32.4);
  assert.equal(computeTurnoverRate(5, 0), 0);
});

test('getDaysOverdue and getOverdueTickets sort most overdue first and ignore closed', () => {
  assert.equal(getDaysOverdue('2026-12-02', '2026-12-22'), 20);
  assert.equal(getDaysOverdue('2026-12-25', '2026-12-22'), 0);

  const tickets: Ticket[] = [
    { id: '1', code: 'A-1', title: 'Closed old', description: '', requesterId: '1', assigneeId: '2', department: 'IT', priority: 'High', status: 'Closed', createdDate: '2026-11-01', deadline: '2026-11-10', comments: [] },
    { id: '2', code: 'A-2', title: 'Small overdue', description: '', requesterId: '1', assigneeId: '2', department: 'IT', priority: 'Low', status: 'New', createdDate: '2026-12-01', deadline: '2026-12-19', comments: [] },
    { id: '3', code: 'A-3', title: 'Big overdue', description: '', requesterId: '1', assigneeId: '2', department: 'HR', priority: 'Medium', status: 'In Progress', createdDate: '2026-11-20', deadline: '2026-12-02', comments: [] },
  ];

  const overdue = getOverdueTickets(tickets, '2026-12-22');
  assert.equal(overdue.length, 2);
  assert.equal(overdue[0].code, 'A-3');
  assert.equal(overdue[0].daysOverdue, 20);
});

test('countPendingApprovals sums every approval queue', () => {
  const result = countPendingApprovals({
    leaveRequests: [{ id: '1', employeeId: '1', leaveType: 'Sick Leave', startDate: '2026-12-22', endDate: '2026-12-22', days: 1, reason: '', status: 'requested', appliedAt: '' }],
    attendance: [{ id: '1', employeeId: '1', date: '2026-12-22', checkIn: '09:00', checkOut: '17:00', workedHours: 8, status: 'On Time', shift: 'Regular Shift', validated: true }],
    assetRequests: [{ id: '1', employeeId: '1', assetType: 'Laptop', reason: '', requestDate: '', status: 'requested' }],
    shiftRequests: [],
    workTypeRequests: [{ id: '1', employeeId: '1', requestedMode: 'Remote', reason: '', status: 'requested', date: '' }],
    reimbursements: [{ id: '1', employeeId: '1', title: 'Flight', category: 'Travel', amount: 250, date: '', status: 'approved' }],
  });
  assert.equal(result.total, 3);
  assert.equal(result.reimbursements, 0);
});

test('buildCSV escapes commas, quotes, and newlines safely', () => {
  const csv = buildCSV(['Name', 'Note'], [['Carter, Emily', 'Says "hi"']]);
  assert.equal(csv, 'Name,Note\n"Carter, Emily","Says ""hi"""');
});

test('getInitials handles single and multi-word names', () => {
  assert.equal(getInitials('Mallika Rahman'), 'MR');
  assert.equal(getInitials('Admin'), 'AD');
});

test('getComplianceStatus classifies Valid, Expiring Soon, and Expired accurately', () => {
  assert.equal(getComplianceStatus('2027-06-01', '2026-12-22'), 'Valid');
  assert.equal(getComplianceStatus('2027-01-10', '2026-12-22'), 'Expiring Soon');
  assert.equal(getComplianceStatus('2026-12-10', '2026-12-22'), 'Expired');
  assert.equal(getComplianceStatus('', '2026-12-22'), 'Expired');
});

test('computeVehicleStats counts active, maintenance, PUC and insurance alerts', () => {
  const sampleVehicles: Vehicle[] = [
    {
      id: 'v1', registrationNumber: 'KA-01-AB-1234', make: 'Toyota', model: 'Innova', year: 2024, fuelType: 'Diesel', color: 'White',
      chassisNumber: 'C1', engineNumber: 'E1', odometerKm: 20000, assignedToId: null, status: 'Active',
      pucNumber: 'P1', pucIssueDate: '2026-07-01', pucExpiryDate: '2027-01-05',
      insuranceProvider: 'Acme', insurancePolicyNumber: 'IP1', insuranceType: 'Comprehensive', insuranceIssueDate: '2026-06-01', insuranceExpiryDate: '2027-05-31', insurancePremium: 400,
      rcExpiryDate: '2039-01-01', roadTaxExpiryDate: '2027-12-31', permitType: 'Private', lastServiceDate: '2026-10-01', nextServiceDueDate: '2027-04-01', notes: '',
    },
    {
      id: 'v2', registrationNumber: 'KA-02-CD-5678', make: 'Tata', model: 'Nexon EV', year: 2025, fuelType: 'Electric', color: 'Grey',
      chassisNumber: 'C2', engineNumber: 'E2', odometerKm: 12000, assignedToId: null, status: 'Maintenance',
      pucNumber: 'EXEMPT', pucIssueDate: '2026-01-01', pucExpiryDate: '2028-01-01',
      insuranceProvider: 'Acme', insurancePolicyNumber: 'IP2', insuranceType: 'Comprehensive', insuranceIssueDate: '2025-12-01', insuranceExpiryDate: '2026-12-01', insurancePremium: 500,
      rcExpiryDate: '2040-01-01', roadTaxExpiryDate: '2028-12-31', permitType: 'Commercial', lastServiceDate: '2026-11-01', nextServiceDueDate: '2027-05-01', notes: '',
    },
  ];
  const stats = computeVehicleStats(sampleVehicles, '2026-12-22');
  assert.deepEqual(stats, { total: 2, active: 1, maintenance: 1, pucAttention: 1, insuranceAttention: 1 });
});

test('parseAttendanceImportRows matches badge, email, and name, computes hours, and reports errors', () => {
  assert.equal(calculateWorkedHours('09:00', '17:30'), 8.5);
  const result = parseAttendanceImportRows(
    [
      { 'Badge ID': 'NTI0001', Date: '2026-12-22', 'Check In': '09:00', 'Check Out': '17:30', Status: 'On Time' },
      { Employee: 'marcus@pine.test', Date: '2026-12-22', 'Check In': '09:20', 'Check Out': '17:20', Status: 'Late', Note: 'Traffic' },
      { Name: 'Liam OConnor', Date: '2026-12-22', Status: 'Absent' },
      { 'Badge ID': 'UNKNOWN-99', Date: '2026-12-22', 'Check In': '09:00', 'Check Out': '17:00' },
      { 'Badge ID': 'NTI0001', Date: 'not-a-date', 'Check In': '09:00', 'Check Out': '17:00' },
    ],
    sampleEmployees
  );

  assert.equal(result.records.length, 3);
  assert.equal(result.errors.length, 2);
  assert.equal(result.records[0].employeeId, '1');
  assert.equal(result.records[0].workedHours, 8.5);
  assert.equal(result.records[1].status, 'Late Arrival');
  assert.equal(result.records[1].note, 'Traffic');
  assert.equal(result.records[2].status, 'Absent');
  assert.equal(result.records[2].workedHours, 0);
  assert.equal(result.errors[0].row, 5);
  assert.equal(result.errors[1].row, 6);
});

test('getBatchablePayslips and computePayrollSummary group approved unpaid payslips accurately', () => {
  const payslips: Payslip[] = [
    { id: 'p1', employeeId: '1', month: 'December 2026', basic: 5000, allowances: 1000, deductions: 500, netPay: 5500, status: 'Paid', issuedDate: '2026-12-20' },
    { id: 'p2', employeeId: '2', month: 'December 2026', basic: 6000, allowances: 1000, deductions: 1000, netPay: 6000, status: 'Approved', issuedDate: '2026-12-22' },
    { id: 'p3', employeeId: '3', month: 'December 2026', basic: 4000, allowances: 500, deductions: 500, netPay: 4000, status: 'Approved', issuedDate: '2026-12-22', batchId: 'bat-1' },
    { id: 'p4', employeeId: '1', month: 'December 2026', basic: 3000, allowances: 0, deductions: 0, netPay: 3000, status: 'Pending', issuedDate: '2026-12-22' },
  ];

  const batchable = getBatchablePayslips(payslips);
  assert.equal(batchable.length, 1);
  assert.equal(batchable[0].id, 'p2');

  const summary = computePayrollSummary(payslips);
  assert.deepEqual(summary, {
    totalNet: 18500,
    paidTotal: 5500,
    approvedTotal: 10000,
    pendingOrDraftTotal: 3000,
    paidCount: 1,
    approvedCount: 2,
    unpaidCount: 3,
  });
});

test('computeSocialSecurity enforces ESIC daily wage limit and PF ₹25,000 cap', () => {
  const eligible = computeSocialSecurity(20000);
  assert.equal(eligible.esicEligible, true);
  assert.equal(eligible.esicEmployee, 150);
  assert.equal(eligible.esicEmployer, 650);
  assert.equal(eligible.pfWageBase, 20000);
  assert.equal(eligible.pfEmployee, 2400);
  assert.equal(eligible.pfEmployer, 2600);
  assert.equal(eligible.gratuity, 962);
  assert.equal(eligible.bonus, 1666);
  assert.equal(eligible.leaveWithWages, 1000);

  const highWage = computeSocialSecurity(40000);
  assert.equal(highWage.esicEligible, false);
  assert.equal(highWage.esicEmployee, 0);
  assert.equal(highWage.esicEmployer, 0);
  assert.equal(highWage.pfWageBase, 25000);
  assert.equal(highWage.pfEmployee, 3000);
  assert.equal(highWage.pfEmployer, 3250);
});

test('computeEmployeeMonthlyPay includes benefits and recoveries, and payroll formatters normalize statuses', () => {
  const emp: Employee = {
    ...sampleEmployees[0],
    salary: 240000, // 20,000 / mo
    benefits: {
      hraEnabled: true,
      hraAmount: 2000,
      conveyanceEnabled: true,
      conveyanceAmount: 500,
      messChargeEnabled: true,
      messChargeAmount: 500,
      mobileEnabled: false,
    },
    recoveries: {
      advance: 1000,
      fine: 200,
      damage: 0,
      other: 0,
      remarks: 'Advance recovery',
    },
  };
  const pay = computeEmployeeMonthlyPay(emp);
  assert.equal(pay.basic, 12000);
  assert.equal(pay.allowances, 11000); // 8000 base + 3000 extra benefits
  assert.equal(pay.gross, 23000); // 23000/26 = 884.61 > 807.69 -> ESIC 0, PF 12% of 23000 = 2760
  assert.equal(pay.deductions, 2760 + 1200);
  assert.equal(pay.netPay, 23000 - 3960);

  assert.equal(normalizePayrollStatus('Approved'), 'Confirmed');
  assert.equal(normalizePayrollStatus('Pending'), 'Review Ongoing');
  assert.equal(normalizePayrollStatus('Paid'), 'Paid');
  assert.equal(normalizePayrollStatus('Draft'), 'Draft');
  assert.equal(formatPeriodRange('2026-12-01', '2026-12-31'), '1 Dec – 31 Dec 2026');
});
