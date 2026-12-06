export type UserRole = 'owner' | 'co_owner' | 'manager' | 'caretaker' | 'accountant';

export type UnitStatus =
  | 'Available'
  | 'Reserved'
  | 'Occupied'
  | 'Notice given'
  | 'Under repair'
  | 'Off-market'
  | 'Archived';

export type UnitType =
  | 'Bedsitter'
  | 'Single Room'
  | '1 Bedroom'
  | '2 Bedroom'
  | 'Shared Student Room';

export type LeaseType = 'monthly' | 'term' | 'three_month' | 'custom';

export type ChargeType = 'rent' | 'water' | 'garbage' | 'wifi' | 'penalty' | 'booking';

export type LeadStage =
  | 'Enquiry'
  | 'Viewing'
  | 'Unit offered'
  | 'Booking fee paid'
  | 'Agreement signed'
  | 'Moved in';

export type ApprovalType =
  | 'expense'
  | 'discount'
  | 'payment_plan'
  | 'cash_receipt'
  | 'deposit_refund'
  | 'opening_balance'
  | 'rent_change';

export type ApprovalStatus = 'pending' | 'approved' | 'declined';

export interface BrandTheme {
  displayName: string;
  tagline: string;
  logoText: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  subdomain: string;
  customDomain?: string;
  smsSenderName: string;
  whatsappNumber?: string;
  emailSender: string;
  legalEntityName: string;
  kraPin: string;
}

export interface PaybillConfig {
  id: string;
  accountId: string;
  shortcode: string;
  registeredBusinessName: string;
  darajaEnvironment: 'sandbox' | 'production';
  verifiedAt: string;
  testTransactionReceipt: string;
  locked: boolean;
  pendingChange?: {
    newShortcode: string;
    newBusinessName: string;
    requestedAt: string;
    coolingOffEndsAt: string;
  };
}

export interface Account {
  id: string;
  plan: 'Starter' | 'Growth' | 'Pro';
  status: 'active' | 'trial';
  isNonResidentOwner: boolean;
  approvalLimitKes: number;
  defaultGraceDays: number;
  partMonthRule: 'daily_prorata' | 'half_month' | 'full_month';
  allocationOrder: ChargeType[];
  brand: BrandTheme;
  paybill: PaybillConfig;
  dataRetentionMonths: number;
  createdAt: string;
}

export interface StaffUser {
  id: string;
  accountId: string;
  name: string;
  phone: string;
  email: string;
  role: UserRole;
  twoFactorEnabled: boolean;
  propertyIds: string[];
}

export interface AcademicTerm {
  id: string;
  name: string;
  institution: string;
  startDate: string;
  endDate: string;
  expectedHelbDate?: string;
}

export interface Property {
  id: string;
  accountId: string;
  name: string;
  location: string;
  type: 'family_apartments' | 'student_hostel' | 'mixed';
  kraPropertyNumber: string;
  managerUserId: string;
  distanceToCampus?: string;
  academicTerms: AcademicTerm[];
  archived: boolean;
}

export interface ChargePlan {
  id: string;
  unitId: string;
  monthlyRent: number;
  termRent: number;
  waterRatePerUnit: number;
  waterMinimumCharge: number;
  garbageFee: number;
  wifiFee: number;
  depositMonths: number;
  bookingFee: number;
  lateFeeAllowed: boolean;
  lateFeeAmount: number;
  effectiveFrom: string;
}

export interface Unit {
  id: string;
  accountId: string;
  propertyId: string;
  code: string;
  nickname: string;
  block: string;
  floor: number;
  type: UnitType;
  maxOccupants: number;
  waterMeterNo: string;
  kplcMeterNo: string;
  status: UnitStatus;
  statusReason?: string;
  expectedReturnDate?: string;
  conditionScore: number; // 1-5
  amenities: string[];
  chargePlan: ChargePlan;
  photoLabel: string;
}

export interface Tenant {
  id: string;
  accountId: string;
  fullName: string;
  phone: string;
  idNumber: string;
  isStudent: boolean;
  institution?: string;
  studentRegNo?: string;
  guardianName?: string;
  guardianPhone?: string;
  nextOfKinName: string;
  nextOfKinPhone: string;
  consentAcceptedAt: string;
  preferredLang: 'en' | 'sw';
}

export interface Lead {
  id: string;
  accountId: string;
  propertyId: string;
  name: string;
  phone: string;
  source: 'Walk-in' | 'WhatsApp' | 'Portal Booking' | 'Referral';
  stage: LeadStage;
  preferredUnitId?: string;
  preferredLeaseType: LeaseType;
  roommateName?: string;
  holdExpiresAt?: string;
  waitlistForTerm?: string;
  createdAt: string;
}

export interface Lease {
  id: string;
  accountId: string;
  propertyId: string;
  unitId: string;
  tenantIds: string[];
  primaryTenantId: string;
  leaseType: LeaseType;
  startDate: string;
  endDate?: string;
  dueDay: number;
  graceDays: number;
  depositRequired: number;
  status: 'active' | 'notice_given' | 'ended';
  noticeDate?: string;
  vacateDate?: string;
  helbExpectedDate?: string;
  studentWaterMode: 'monthly' | 'settle_at_moveout';
  agreementId?: string;
  paymentPlanNote?: string;
}

export interface Charge {
  id: string;
  accountId: string;
  leaseId: string;
  unitId: string;
  period: string; // e.g. '2026-12'
  type: ChargeType;
  description: string;
  amount: number;
  dueDate: string;
  createdAt: string;
  meterPhotoRef?: string;
}

export interface Payment {
  id: string;
  accountId: string;
  leaseId: string;
  unitId: string;
  mpesaReceipt: string;
  amount: number;
  payerPhone: string;
  payerName: string;
  accountReferenceUsed: string;
  channel: 'stk_push' | 'c2b_paybill' | 'cash_approved';
  confirmedAt: string;
  immutable: true;
}

export interface Allocation {
  id: string;
  paymentId: string;
  chargeId: string;
  amount: number;
}

export interface DepositEntry {
  id: string;
  accountId: string;
  leaseId: string;
  entryType: 'paid' | 'deduction' | 'refund';
  amount: number;
  reason: string;
  receiptRef?: string;
  photoRef?: string;
  approvedBy?: string;
  mpesaB2CRef?: string;
  createdAt: string;
}

export interface MeterReading {
  id: string;
  accountId: string;
  unitId: string;
  previousValue: number;
  currentValue: number;
  unitsConsumed: number;
  averageUnits: number;
  anomalyFlagged: boolean;
  photoCaptured: boolean;
  photoLabel: string;
  readBy: string;
  readAt: string;
  offlineSynced?: boolean;
}

export interface InspectionItem {
  area: string;
  score: number; // 1-5
  note: string;
  hasPhoto: boolean;
}

export interface Inspection {
  id: string;
  accountId: string;
  unitId: string;
  leaseId?: string;
  type: 'move_in' | 'mid_term' | 'move_out' | 'ad_hoc';
  overallScore: number;
  waterReading: number;
  kplcTokenBalance: string;
  keysCount: number;
  items: InspectionItem[];
  inspectorName: string;
  inspectedAt: string;
}

export interface RepairTicket {
  id: string;
  accountId: string;
  propertyId: string;
  unitId: string;
  title: string;
  category: 'Plumbing' | 'Electrical' | 'Carpentry' | 'Painting' | 'Roofing' | 'Security';
  urgency: 'Low' | 'Medium' | 'High' | 'Emergency';
  status: 'Open' | 'Quoted' | 'Approved' | 'In Progress' | 'Completed';
  reportedBy: string;
  quoteLabour: number;
  quoteMaterials: number;
  fundiName?: string;
  fundiPhone?: string;
  billTo: 'owner_unit' | 'tenant_damage' | 'common_area';
  requiresVacantUnit: boolean;
  beforePhotoLabel?: string;
  afterPhotoLabel?: string;
  receiptRef?: string;
  tenantRating?: number;
  createdAt: string;
}

export interface ApprovalItem {
  id: string;
  accountId: string;
  type: ApprovalType;
  title: string;
  description: string;
  amountKes: number;
  unitCode?: string;
  requestedBy: string;
  requestedAt: string;
  status: ApprovalStatus;
  hasReceiptPhoto: boolean;
  evidenceSummary: string;
  decisionComment?: string;
  decidedAt?: string;
  payload?: Record<string, string | number>;
}

export interface AgreementRecord {
  id: string;
  accountId: string;
  leaseId: string;
  templateVersion: string;
  sha256Hash: string;
  status: 'draft' | 'signed_electronic' | 'signed_paper';
  signedByName?: string;
  signedPhone?: string;
  otpVerified?: boolean;
  signedAt?: string;
  deviceSummary?: string;
}

export interface MessageLog {
  id: string;
  accountId: string;
  tenantId?: string;
  channel: 'SMS' | 'WhatsApp' | 'In-App';
  recipient: string;
  subject: string;
  body: string;
  lang: 'en' | 'sw';
  sentAt: string;
}

export interface ScamReport {
  id: string;
  accountId: string;
  reportedByTenantId: string;
  suspiciousInput: string;
  verdict: 'scam_flagged' | 'official_verified';
  reason: string;
  broadcastSent: boolean;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  accountId: string;
  actor: string;
  role: UserRole | 'tenant' | 'system';
  action: string;
  entity: string;
  before?: string;
  after?: string;
  timestamp: string;
}

export interface OfflineQueueItem {
  id: string;
  accountId: string;
  kind: 'water_reading' | 'repair_ticket' | 'cash_receipt' | 'inspection';
  summary: string;
  unitCode: string;
  createdAt: string;
  payload: Record<string, unknown>;
}
