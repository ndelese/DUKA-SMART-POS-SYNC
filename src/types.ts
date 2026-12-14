export type Language = 'en' | 'sw';

export type UserRole = 'owner' | 'staff';

export type StaffPermission = 'insert_only' | 'read_only' | 'full';

export interface Branch {
  id: string;
  name: string;
  location: string;
  managerName: string;
}

export interface UserAccount {
  id: string;
  name: string;
  username: string;
  pin: string;
  role: UserRole;
  permission: StaffPermission;
  branchId: string;
}

export type ProductCategory = 'drinks' | 'groceries' | 'clothing' | 'wholesale' | 'other';

export interface Product {
  id: string;
  branchId: string;
  name: string;
  category: ProductCategory;
  buyingPrice: number;
  sellingPrice: number;
  openingStock: number;
  purchases: number;
  quantity: number; // actual remaining stock
  soldUnits: number; // recorded sales units
  lowStockThreshold: number;
  isQuickSale: boolean;
  lastSoldAt: string;
  updatedAt: string;
}

export interface ProductBundle {
  id: string;
  branchId: string;
  name: string;
  productIds: string[];
  normalTotal: number;
  bundlePrice: number;
  active: boolean;
}

export type PaymentMethod = 'cash' | 'mpesa' | 'airtel_money' | 'tigo_pesa' | 'credit';

export interface SaleRecord {
  id: string;
  branchId: string;
  productId: string;
  productName: string;
  bundleId?: string;
  quantity: number;
  buyingPrice: number;
  sellingPrice: number;
  total: number;
  profit: number;
  paymentMethod: PaymentMethod;
  creditMode?: 'full_credit' | 'profit_only';
  customerId?: string;
  customerName?: string;
  userId: string;
  userName: string;
  timestamp: string;
  synced: boolean;
}

export type ExpenseType =
  | 'rent'
  | 'transport'
  | 'utilities'
  | 'salaries'
  | 'taxes'
  | 'personal_drawing'
  | 'other';

export interface ExpenseRecord {
  id: string;
  branchId: string;
  type: ExpenseType;
  isPersonalDrawing: boolean;
  description: string;
  amount: number;
  date: string;
  userId: string;
  userName: string;
  synced: boolean;
}

export type CreditGrade = 'A' | 'B' | 'C';

export interface CreditCustomer {
  id: string;
  branchId: string;
  name: string;
  phone: string;
  totalOwed: number;
  paidOnTimeCount: number;
  lateCount: number;
  dueDate: string; // e.g., 15 days term
  creditMode: 'full_credit' | 'profit_only';
  lastPaymentAt?: string;
}

export interface SupplierPayable {
  id: string;
  branchId: string;
  supplierName: string;
  phone: string;
  amountOwed: number;
  dueDate: string; // e.g., 30 days term
  termDays: number;
  status: 'unpaid' | 'paid';
}

export interface StockAuditRecord {
  id: string;
  branchId: string;
  productId: string;
  productName: string;
  expectedStock: number;
  actualStock: number;
  missingUnits: number;
  lossValue: number;
  theftAlert: boolean;
  auditedBy: string;
  timestamp: string;
}

export interface SuspiciousAlert {
  id: string;
  branchId: string;
  severity: 'high' | 'medium';
  type: 'theft_mismatch' | 'unrecorded_stock_drop' | 'excessive_edits' | 'sales_drop' | 'personal_drawings';
  messageEn: string;
  messageSw: string;
  timestamp: string;
  resolved: boolean;
}

export interface AuditLogEntry {
  id: string;
  branchId: string;
  actionType: 'sale' | 'stock_edit' | 'deletion' | 'audit' | 'expense' | 'payment' | 'login';
  detailsEn: string;
  detailsSw: string;
  userId: string;
  userName: string;
  timestamp: string;
}

export interface CustomerFeedback {
  id: string;
  branchId: string;
  customerName: string;
  rating: number; // 1 to 5
  comment: string;
  timestamp: string;
}

export type SubscriptionPlan = 'trial' | 'basic' | 'pro';

export interface SubscriptionState {
  plan: SubscriptionPlan;
  trialDaysLeft: number;
  expired: boolean;
  expiresAt: string;
  lastPaymentMethod?: 'mpesa' | 'airtel_money' | 'tigo_pesa';
  lastPaymentPhone?: string;
}

export interface PendingSyncAction {
  id: string;
  kind: string;
  timestamp: string;
}

export interface AppState {
  language: Language;
  isOffline: boolean;
  lastSyncedAt: string | null;
  pendingActions: PendingSyncAction[];
  activeBranchId: string; // 'all' or branch id
  currentUserId: string | null;
  ownerCapital: number;
  branches: Branch[];
  users: UserAccount[];
  products: Product[];
  bundles: ProductBundle[];
  sales: SaleRecord[];
  expenses: ExpenseRecord[];
  customers: CreditCustomer[];
  suppliers: SupplierPayable[];
  stockAudits: StockAuditRecord[];
  alerts: SuspiciousAlert[];
  auditLogs: AuditLogEntry[];
  feedbacks: CustomerFeedback[];
  subscription: SubscriptionState;
}
