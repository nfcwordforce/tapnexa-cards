export type EmployeeRank = 1 | 2 | 3 | 4 | 5;

export type Department =
  | 'executive'
  | 'social_growth'
  | 'marketing'
  | 'sales'
  | 'customer_support'
  | 'orders'
  | 'analytics';

export type PermissionCategory =
  | 'customers'
  | 'calls'
  | 'sales_leads'
  | 'orders'
  | 'inventory'
  | 'marketing'
  | 'team_management'
  | 'approvals'
  | 'business_settings'
  | 'financial_info';

export type PermissionAction =
  | 'read'
  | 'create'
  | 'update'
  | 'delete'
  | 'send_publish'
  | 'export'
  | 'approve'
  | 'administer';

export type PermissionGrid = Record<PermissionCategory, Record<PermissionAction, boolean>>;

export interface Employee {
  id: string;
  name: string;
  codeName: string;
  rank: EmployeeRank;
  department: Department;
  roleTitle: string;
  systemPrompt: string;
  status: 'active' | 'paused';
  allowedTools: string[];
  permissions: PermissionGrid;
  tasksCompleted: number;
  lastActive: string;
  isDirector?: boolean;
}

export type TaskPriority = 'P0' | 'P1' | 'P2' | 'P3';

export type TaskStatus =
  | 'created'
  | 'permission_checked'
  | 'routed'
  | 'assigned'
  | 'accepted'
  | 'in_progress'
  | 'review'
  | 'completed'
  | 'blocked'
  | 'rejected'
  | 'cancelled'
  | 'escalated'
  | 'failed'
  | 'approved'
  | 'needs_clarification';

export interface WorkforceTask {
  id: string;
  title: string;
  description: string;
  workspaceId: string;
  departmentId: Department;
  creatorId: string;
  creatorName: string;
  assigneeId: string;
  assigneeName: string;
  priority: TaskPriority;
  status: TaskStatus;
  allowedAction: string;
  delegationDepth: number;
  maxDelegationDepth: number;
  parentTaskId?: string;
  approvalRequired: boolean;
  approvalId?: string;
  result?: string;
  error?: string;
  createdAt: string;
  updatedAt: string;
}

export type OrderStatus =
  | 'enquiry'
  | 'qualified'
  | 'awaiting_customer_details'
  | 'customer_confirmed'
  | 'pending_owner_approval'
  | 'approved_for_production'
  | 'rejected'
  | 'needs_clarification'
  | 'cancelled';

export type PaymentStatus =
  | 'unpaid'
  | 'verified_manual'
  | 'verified_gateway';

export interface NFCOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  nfcProductType: string;
  cardMaterial: 'Matte PVC' | 'Matte Black Metal' | 'Eco Bamboo Wood' | 'Gold Mirror Metal';
  quantity: number;
  customizationDetails: string;
  agreedItemPrice: number;
  approvedDiscountPct: number;
  totalAmount: number;
  currency: 'INR' | 'USD';
  deliveryAddress: string;
  deliveryMethod: string;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  conversationSummary: string;
  handledByEmployeeId: string;
  handledByEmployeeName: string;
  ownerNotes?: string;
  createdAt: string;
  updatedAt: string;
  approvedAt?: string;
}

export type ApprovalImpact = 'low' | 'medium' | 'high' | 'critical';

export interface ApprovalRequest {
  id: string;
  requesterEmployeeId: string;
  employeeName: string;
  department: Department;
  category: PermissionCategory;
  action: PermissionAction;
  title: string;
  reason: string;
  affectedRecordType: 'order' | 'permission' | 'campaign' | 'financial_export' | 'integration' | 'account_setting';
  affectedRecordId: string;
  expectedImpact: ApprovalImpact;
  status: 'pending' | 'approved' | 'rejected';
  metadata?: Record<string, any>;
  createdAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
  reviewNotes?: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actorType: 'owner' | 'ai_director' | 'employee' | 'system';
  actorId: string;
  actorName: string;
  action: string;
  category: PermissionCategory | 'security' | 'governance' | 'delegation';
  target: string;
  status: 'allowed' | 'blocked' | 'approved' | 'rejected' | 'escalated';
  details: string;
  ipAddress?: string;
}

export interface KnowledgeBaseItem {
  id: string;
  category: 'product' | 'pricing' | 'discount_policy' | 'faq' | 'brand_voice' | 'delivery';
  title: string;
  content: string;
  isOwnerApproved: boolean;
  allowedDepartments: Department[];
  lastUpdated: string;
}

export interface BusinessWorkspace {
  id: string;
  name: string;
  tagline: string;
  emergencyStop: boolean;
  dailyBudgetTokens: number;
  tokensUsedToday: number;
  ownerName: string;
  ownerEmail: string;
  nfcCustomizationEnabled: boolean;
}
