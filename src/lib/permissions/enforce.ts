import { createAdminClient } from '@/lib/supabase/admin';
import type { PermissionCategory, PermissionAction } from '@/types';

/**
 * Server-side permission enforcement.
 * Every mutating action must call this before proceeding.
 * Returns { allowed: true } or { allowed: false, reason: string }
 */
export async function enforcePermission(
  employeeId: string,
  category: PermissionCategory,
  action: PermissionAction
): Promise<{ allowed: boolean; reason?: string }> {
  const supabase = createAdminClient();

  const { data: perm, error } = await supabase
    .from('permissions')
    .select('granted')
    .eq('employee_id', employeeId)
    .eq('category', category)
    .eq('action', action)
    .single();

  if (error) {
    if (error.code === 'PGRST116') {
      // No permission row found = denied by default
      return { allowed: false, reason: `No permission rule found for ${category}.${action}` };
    }
    console.error('Permission check error:', error);
    return { allowed: false, reason: 'Permission check failed' };
  }

  if (!perm.granted) {
    return { allowed: false, reason: `Permission denied: ${category}.${action} not granted` };
  }

  return { allowed: true };
}

/**
 * Check if employee exists and is active
 */
export async function getActiveEmployee(employeeId: string) {
  const supabase = createAdminClient();

  const { data: emp, error } = await supabase
    .from('employees')
    .select('id, name, status, workspace_id, is_director')
    .eq('id', employeeId)
    .single();

  if (error || !emp) {
    return null;
  }

  if (emp.status !== 'active') {
    return null;
  }

  return emp;
}

/**
 * Check workspace emergency stop
 */
export async function checkEmergencyStop(workspaceId: string): Promise<boolean> {
  const supabase = createAdminClient();

  const { data: ws } = await supabase
    .from('workspaces')
    .select('emergency_stop')
    .eq('id', workspaceId)
    .single();

  return ws?.emergency_stop === true;
}

/**
 * Log audit entry
 */
export async function logAudit(params: {
  workspaceId: string;
  actorType: 'owner' | 'ai_director' | 'employee' | 'system';
  actorId: string;
  actorName: string;
  action: string;
  category: string;
  target: string;
  status: 'allowed' | 'blocked' | 'approved' | 'rejected' | 'escalated';
  details: string;
  ipAddress?: string;
}) {
  const supabase = createAdminClient();

  await supabase.rpc('log_audit', {
    p_workspace_id: params.workspaceId,
    p_actor_type: params.actorType,
    p_actor_id: params.actorId,
    p_actor_name: params.actorName,
    p_action: params.action,
    p_category: params.category,
    p_target: params.target,
    p_status: params.status,
    p_details: params.details,
    p_ip_address: params.ipAddress || null,
  });
}

/**
 * Get employee's full permission grid
 */
export async function getEmployeePermissions(employeeId: string) {
  const supabase = createAdminClient();

  const { data, error } = await supabase
    .from('permissions')
    .select('category, action, granted')
    .eq('employee_id', employeeId);

  if (error) return {};

  const grid: Record<PermissionCategory, Record<PermissionAction, boolean>> = {} as any;
  const categories: PermissionCategory[] = [
    'customers', 'calls', 'sales_leads', 'orders', 'inventory',
    'marketing', 'team_management', 'approvals', 'business_settings', 'financial_info'
  ];
  const actions: PermissionAction[] = [
    'read', 'create', 'update', 'delete', 'send_publish', 'export', 'approve', 'administer'
  ];

  for (const cat of categories) {
    grid[cat] = {} as Record<PermissionAction, boolean>;
    for (const act of actions) {
      grid[cat][act] = false;
    }
  }

  for (const row of data || []) {
    const cat = row.category as PermissionCategory;
    const act = row.action as PermissionAction;
    if (grid[cat] && act in grid[cat]) {
      grid[cat][act] = row.granted;
    }
  }

  return grid;
}