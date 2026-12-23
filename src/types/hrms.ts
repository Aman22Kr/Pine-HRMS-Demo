export type Gender = 'Female' | 'Male' | 'Not Specified';
export type ShiftType = 'Regular Shift' | 'Morning Shift' | 'Evening Shift' | 'Night Shift';
export type DateRangePreset = 'today' | 'this_week' | 'last_week' | 'this_month' | 'last_month' | 'this_year' | 'custom';
export type RequestStatus = 'requested' | 'approved' | 'rejected';
export type AttendanceStatus = 'On Time' | 'Late Arrival' | 'Early Departure' | 'Absent';
export type CandidateStage = 'Applied' | 'Initial' | 'Technical Test' | 'Interview' | 'Offer' | 'Hired' | 'Rejected';
export type TicketPriority = 'High' | 'Medium' | 'Low';
export type TicketStatus = 'New' | 'In Progress' | 'On Hold' | 'Closed';

export interface EmployeeBenefits {
  hraEnabled: boolean;
  hraAmount?: number;
  conveyanceEnabled: boolean;
  conveyanceAmount?: number;
  messChargeEnabled: boolean;
  messChargeAmount?: number;
  mobileEnabled: boolean;
  mobileAmount?: number;
}

export interface EmployeeRecoveries {
  advance: number;
  fine: number;
  damage: number;
  other: number;
  remarks: string;
}

export interface Employee {
  id: string;
  badgeId: string;
  name: string;
  email: string;
  phone: string;
  department: string;
  role: string;
  shift: ShiftType;
  managerId: string | null;
  company: string;
  status: 'Active' | 'Inactive';
  workMode: 'On-site' | 'Hybrid' | 'Remote';
  online: boolean;
  checkedInToday: boolean;
  onLeaveToday: boolean;
  shiftAssigned: boolean;
  gender: Gender;
  hireDate: string; // YYYY-MM-DD
  birthday: string; // MM-DD
  salary: number;
  avatarKey?: 'mallika' | 'emily' | 'marcus' | 'priya' | 'ahmed';
  location: string;
  bio?: string;
  // Indian Employee Profile, ID Creation & Social Security fields
  workName?: string;
  permanentAddress?: string;
  presentAddress?: string;
  aadhaar?: string;
  pan?: string;
  emergencyContact?: string;
  bloodGroup?: string;
  bankAccountDetails?: string;
  bankAccountNumber?: string;
  bankIfsc?: string;
  passbookFileName?: string;
  wage?: number;
  pfNumber?: string;
  pfSubmitted?: boolean;
  esicNumber?: string;
  esicSubmitted?: boolean;
  esicRevalidationDate?: string;
  photoDataUrl?: string;
  photoFileName?: string;
  skillCertNumber?: string;
  skillCertValidity?: string;
  benefits?: EmployeeBenefits;
  appointmentLetterGenerated?: boolean;
  aadhaarOtpAccepted?: boolean;
  recoveries?: EmployeeRecoveries;
}

export interface AttendanceRecord {
  id: string;
  employeeId: string;
  date: string; // YYYY-MM-DD
  checkIn: string;
  checkOut: string;
  workedHours: number;
  status: AttendanceStatus;
  shift: ShiftType;
  validated: boolean;
  note?: string;
}

export interface LeaveRequest {
  id: string;
  employeeId: string;
  leaveType: 'Sick Leave' | 'Casual Leave' | 'Annual Leave' | 'Paid Leave' | 'Unpaid Leave';
  startDate: string;
  endDate: string;
  days: number;
  reason: string;
  status: RequestStatus;
  appliedAt: string;
}

export interface LeaveBalance {
  employeeId: string;
  annual: number;
  sick: number;
  casual: number;
  paid: number;
}

export type PayslipStatus = 'Draft' | 'Review Ongoing' | 'Confirmed' | 'Paid' | 'Approved' | 'Pending';
export type BatchStatus = 'Draft' | 'Review Ongoing' | 'Confirmed' | 'Paid' | 'Batched';

export interface Payslip {
  id: string;
  employeeId: string;
  month: string; // e.g. 'December 2026'
  startDate?: string; // YYYY-MM-DD
  endDate?: string; // YYYY-MM-DD
  basic: number;
  allowances: number;
  deductions: number;
  netPay: number;
  status: PayslipStatus;
  issuedDate: string;
  batchId?: string;
}

export interface PayrollBatch {
  id: string;
  code: string;
  title: string;
  period: string;
  startDate?: string;
  endDate?: string;
  payDate?: string;
  runBy?: string;
  payslipIds: string[];
  grossAmount?: number;
  deductionsAmount?: number;
  totalAmount: number;
  status: BatchStatus;
  createdDate: string;
  paidDate?: string;
}

export interface Reimbursement {
  id: string;
  employeeId: string;
  title: string;
  category: 'Travel' | 'Equipment' | 'Meals' | 'Training' | 'Other';
  amount: number;
  date: string;
  status: RequestStatus;
}

export interface LoanRecord {
  id: string;
  employeeId: string;
  type: 'Salary Advance' | 'Equipment Loan' | 'Emergency Loan';
  amount: number;
  remaining: number;
  monthlyInstallment: number;
  startDate: string;
  status: 'Active' | 'Settled' | 'Pending';
}

export interface JobOpening {
  id: string;
  title: string;
  department: string;
  location: string;
  openings: number;
  filled: number;
  status: 'Open' | 'Closed';
  hiringManager: string;
}

export interface Candidate {
  id: string;
  jobId: string;
  name: string;
  email: string;
  phone: string;
  position: string;
  stage: CandidateStage;
  rating: number;
  appliedDate: string;
  experienceYears: number;
  notes?: string;
}

export interface OnboardingTask {
  id: string;
  candidateName: string;
  role: string;
  department: string;
  startDate: string;
  stage: 'Offer Accepted' | 'Documentation' | 'IT Setup' | 'Orientation' | 'Complete';
  tasks: { id: string; label: string; done: boolean }[];
}

export interface OffboardingRecord {
  id: string;
  employeeId: string;
  reason: 'Resignation' | 'Relocation' | 'Contract End' | 'Career Growth';
  lastWorkingDay: string;
  stage: 'Notice Period' | 'Knowledge Transfer' | 'Asset Return' | 'Final Settlement' | 'Completed';
  clearance: { id: string; label: string; done: boolean }[];
}

export interface Survey {
  id: string;
  title: string;
  category: 'Engagement' | 'Onboarding' | 'Culture' | 'Benefits';
  status: 'Active' | 'Draft' | 'Closed';
  responses: number;
  target: number;
  dueDate: string;
  questions: string[];
}

export interface Objective {
  id: string;
  title: string;
  ownerId: string;
  quarter: string;
  progress: number;
  status: 'On Track' | 'At Risk' | 'Behind' | 'Completed';
  keyResults: { id: string; label: string; current: number; target: number; unit: string }[];
}

export interface FeedbackItem {
  id: string;
  fromEmployeeId: string;
  toEmployeeId: string;
  cycle: string;
  rating: number;
  comment: string;
  date: string;
}

export interface ProjectItem {
  id: string;
  name: string;
  client: string;
  leadId: string;
  memberIds?: string[];
  location?: string;
  status: 'Active' | 'On Hold' | 'Completed';
  dueDate: string;
  progress: number;
  loggedHours: number;
  budgetHours: number;
}

export interface TaskItem {
  id: string;
  projectId: string;
  title: string;
  assigneeId: string;
  priority: TicketPriority;
  status: 'To Do' | 'In Progress' | 'Review' | 'Done';
  dueDate: string;
  hours: number;
}

export interface AssetItem {
  id: string;
  tag: string;
  name: string;
  category: 'Laptop' | 'Monitor' | 'Phone' | 'Accessory' | 'Access Card';
  assignedToId: string | null;
  status: 'Available' | 'Assigned' | 'Maintenance';
  purchaseDate: string;
  value: number;
}

export interface AssetRequest {
  id: string;
  employeeId: string;
  assetType: string;
  reason: string;
  requestDate: string;
  status: RequestStatus;
}

export interface ShiftRequest {
  id: string;
  employeeId: string;
  requestedShift: ShiftType;
  reason: string;
  status: RequestStatus;
  date: string;
}

export interface WorkTypeRequest {
  id: string;
  employeeId: string;
  requestedMode: 'On-site' | 'Hybrid' | 'Remote';
  reason: string;
  status: RequestStatus;
  date: string;
}

export interface TicketComment {
  id: string;
  authorName: string;
  message: string;
  createdAt: string;
}

export interface Ticket {
  id: string;
  code: string;
  title: string;
  description: string;
  requesterId: string;
  assigneeId: string;
  department: string;
  priority: TicketPriority;
  status: TicketStatus;
  createdDate: string;
  deadline: string;
  comments: TicketComment[];
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  postedDate: string;
  expiresDate: string;
  author: string;
  department: string;
}

export interface Holiday {
  id: string;
  name: string;
  date: string;
  type: 'Public' | 'Company';
}

export interface NotificationItem {
  id: string;
  title: string;
  description: string;
  time: string;
  read: boolean;
  link: string;
}

export interface DashboardWidgets {
  kpis: boolean;
  projectStaffing?: boolean;
  vehicleLocations?: boolean;
  pfEsicCompliance?: boolean;
  departmentHeadcount: boolean;
  leaveTrends: boolean;
  genderDistribution: boolean;
  leaveTypeBreakdown: boolean;
  attendanceOverview: boolean;
  recruitmentTrend: boolean;
  hireVsTurnover: boolean;
  openTickets: boolean;
  overdueTickets: boolean;
  announcements: boolean;
  birthdays: boolean;
  pendingApprovals: boolean;
}

export interface CompanySettings {
  companyName: string;
  timezone: string;
  currency: string;
  workStart: string;
  workEnd: string;
  lateGraceMinutes: number;
  emailNotifications: boolean;
}

export interface Vehicle {
  id: string;
  registrationNumber: string;
  make: string;
  model: string;
  year: number;
  fuelType: 'Petrol' | 'Diesel' | 'Electric' | 'Hybrid' | 'CNG';
  color: string;
  chassisNumber: string;
  engineNumber: string;
  odometerKm: number;
  assignedToId: string | null;
  currentLocation?: string;
  locationUpdatedAt?: string;
  status: 'Active' | 'Maintenance' | 'Inactive';
  // PUC (Pollution Under Control)
  pucNumber: string;
  pucIssueDate: string;
  pucExpiryDate: string;
  // Insurance
  insuranceProvider: string;
  insurancePolicyNumber: string;
  insuranceType: 'Comprehensive' | 'Third Party';
  insuranceIssueDate: string;
  insuranceExpiryDate: string;
  insurancePremium: number;
  // Other compliance & maintenance
  rcExpiryDate: string;
  roadTaxExpiryDate: string;
  permitType: string;
  lastServiceDate: string;
  nextServiceDueDate: string;
  notes: string;
}

export interface HRMSState {
  employees: Employee[];
  attendance: AttendanceRecord[];
  leaveRequests: LeaveRequest[];
  leaveBalances: LeaveBalance[];
  payslips: Payslip[];
  payrollBatches: PayrollBatch[];
  reimbursements: Reimbursement[];
  loans: LoanRecord[];
  jobs: JobOpening[];
  candidates: Candidate[];
  onboarding: OnboardingTask[];
  offboarding: OffboardingRecord[];
  surveys: Survey[];
  objectives: Objective[];
  feedback: FeedbackItem[];
  projects: ProjectItem[];
  tasks: TaskItem[];
  assets: AssetItem[];
  assetRequests: AssetRequest[];
  vehicles: Vehicle[];
  shiftRequests: ShiftRequest[];
  workTypeRequests: WorkTypeRequest[];
  tickets: Ticket[];
  announcements: Announcement[];
  holidays: Holiday[];
  notifications: NotificationItem[];
  settings: CompanySettings;
  dashboardWidgets: DashboardWidgets;
}
