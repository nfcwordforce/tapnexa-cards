import { createClient } from '@/lib/supabase/client';

const supabase = createClient();

// Generic API error handler
async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(error.error || `HTTP ${response.status}`);
  }
  return response.json();
}

// Workspace
export async function getWorkspace(workspaceId: string) {
  const res = await fetch(`/api/workspace?workspace_id=${workspaceId}`);
  return handleResponse<{ workspace: any }>(res);
}

export async function updateWorkspace(workspaceId: string, updates: any) {
  const res = await fetch('/api/workspace', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ workspaceId, ...updates }),
  });
  return handleResponse<{ workspace: any }>(res);
}

// Employees
export async function getEmployees(workspaceId: string) {
  const res = await fetch(`/api/employees?workspace_id=${workspaceId}`);
  return handleResponse<{ employees: any[] }>(res);
}

export async function createEmployee(data: {
  workspaceId: string;
  name: string;
  rank: string;
  department: string;
  roleTitle: string;
  systemPrompt?: string;
  allowedTools?: string[];
}) {
  const res = await fetch('/api/employees', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleResponse<{ employee: any }>(res);
}

export async function toggleEmployeeStatus(employeeId: string, status: 'active' | 'paused') {
  const res = await fetch(`/api/employees/${employeeId}/status`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });
  return handleResponse<{ employee: any }>(res);
}

// Approvals
export async function getApprovals(workspaceId: string, status?: string) {
  const params = new URLSearchParams({ workspace_id: workspaceId });
  if (status) params.append('status', status);
  const res = await fetch(`/api/approvals?${params}`);
  return handleResponse<{ approvals: any[] }>(res);
}

export async function createApproval(data: {
  workspaceId: string;
  requesterEmployeeId: string;
  category: string;
  action: string;
  title: string;
  reason: string;
  affectedRecordType: string;
  affectedRecordId: string;
  expectedImpact?: string;
  metadata?: any;
}) {
  const res = await fetch('/api/approvals', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleResponse<{ approval: any }>(res);
}

export async function decideApproval(approvalId: string, decision: 'approve' | 'reject', notes?: string) {
  const res = await fetch(`/api/approvals/${approvalId}/decision`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ decision, notes }),
  });
  return handleResponse<{ approval: any }>(res);
}

// Tasks
export async function getTasks(workspaceId: string, filters?: { status?: string; departmentId?: string; assigneeId?: string }) {
  const params = new URLSearchParams({ workspace_id: workspaceId });
  if (filters?.status) params.append('status', filters.status);
  if (filters?.departmentId) params.append('department_id', filters.departmentId);
  if (filters?.assigneeId) params.append('assignee_id', filters.assigneeId);
  const res = await fetch(`/api/tasks?${params}`);
  return handleResponse<{ tasks: any[] }>(res);
}

export async function createTask(data: {
  workspaceId: string;
  title: string;
  description: string;
  departmentId: string;
  creatorId: string;
  assigneeId?: string;
  priority?: string;
  allowedAction: string;
  maxDelegationDepth?: number;
  parentTaskId?: string;
  approvalRequired?: boolean;
  approvalId?: string;
}) {
  const res = await fetch('/api/tasks', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleResponse<{ task: any }>(res);
}

export async function updateTaskStatus(taskId: string, employeeId: string, status: string, result?: string, reason?: string, requiresReview?: boolean) {
  const res = await fetch(`/api/tasks/${taskId}/status`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status, employeeId, result, reason, requiresReview }),
  });
  return handleResponse<{ task: any }>(res);
}

// Audit Log
export async function getAuditLogs(workspaceId: string, filters?: {
  actorType?: string;
  category?: string;
  status?: string;
  dateRange?: string;
  limit?: number;
  offset?: number;
}) {
  const params = new URLSearchParams({ workspace_id: workspaceId });
  if (filters?.actorType) params.append('actor_type', filters.actorType);
  if (filters?.category) params.append('category', filters.category);
  if (filters?.status) params.append('status', filters.status);
  if (filters?.dateRange) params.append('date_range', filters.dateRange);
  if (filters?.limit) params.append('limit', filters.limit.toString());
  if (filters?.offset) params.append('offset', filters.offset.toString());
  const res = await fetch(`/api/audit?${params}`);
  return handleResponse<{ logs: any[]; total: number; limit: number; offset: number }>(res);
}

// Knowledge Base
export async function getKnowledgeBase(workspaceId: string, filters?: { category?: string; department?: string; approvedOnly?: boolean }) {
  const params = new URLSearchParams({ workspace_id: workspaceId });
  if (filters?.category) params.append('category', filters.category);
  if (filters?.department) params.append('department', filters.department);
  if (filters?.approvedOnly) params.append('approved_only', 'true');
  const res = await fetch(`/api/knowledge-base?${params}`);
  return handleResponse<{ items: any[] }>(res);
}

export async function createKnowledgeBaseItem(data: {
  workspaceId: string;
  category: string;
  title: string;
  content: string;
  isOwnerApproved?: boolean;
  allowedDepartments?: string[];
}) {
  const res = await fetch('/api/knowledge-base', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleResponse<{ item: any }>(res);
}

// Conversations
export async function getConversations(workspaceId: string, filters?: {
  status?: string;
  channel?: string;
  department?: string;
  assigneeId?: string;
  limit?: number;
  offset?: number;
}) {
  const params = new URLSearchParams({ workspace_id: workspaceId });
  if (filters?.status) params.append('status', filters.status);
  if (filters?.channel) params.append('channel', filters.channel);
  if (filters?.department) params.append('department', filters.department);
  if (filters?.assigneeId) params.append('assignee_id', filters.assigneeId);
  if (filters?.limit) params.append('limit', filters.limit.toString());
  if (filters?.offset) params.append('offset', filters.offset.toString());
  const res = await fetch(`/api/conversations?${params}`);
  return handleResponse<{ conversations: any[]; total: number; limit: number; offset: number }>(res);
}

// Orders
export async function getOrders(workspaceId: string, filters?: { status?: string; handledByEmployeeId?: string }) {
  const params = new URLSearchParams({ workspace_id: workspaceId });
  if (filters?.status) params.append('status', filters.status);
  if (filters?.handledByEmployeeId) params.append('handled_by_employee_id', filters.handledByEmployeeId);
  const res = await fetch(`/api/orders?${params}`);
  return handleResponse<{ orders: any[]; total: number }>(res);
}

export async function createOrder(data: {
  workspaceId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  nfcProductType: string;
  cardMaterial: string;
  quantity: number;
  customizationDetails?: string;
  agreedItemPrice: number;
  approvedDiscountPct?: number;
  currency?: string;
  deliveryAddress: string;
  deliveryMethod?: string;
  conversationSummary?: string;
  handledByEmployeeId?: string;
}) {
  const res = await fetch('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return handleResponse<{ order: any }>(res);
}