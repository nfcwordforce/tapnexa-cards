import { createAdminClient } from '@/lib/supabase/admin';

/**
 * Apply rank-based permission defaults to an employee
 */
export async function applyRankPermissions(
  employeeId: string,
  rank: '1' | '2' | '3' | '4' | '5'
): Promise<void> {
  const supabase = createAdminClient();

  // Clear existing permissions
  await supabase.from('permissions').delete().eq('employee_id', employeeId);

  const permissionsToInsert: Array<{
    employee_id: string;
    category: string;
    action: string;
    granted: boolean;
  }> = [];

  // Rank 1: Junior Agent - Read only on basic categories
  if (rank === '1') {
    const categories = ['customers', 'calls', 'sales_leads', 'orders', 'inventory', 'marketing'];
    for (const cat of categories) {
      permissionsToInsert.push({ employee_id: employeeId, category: cat, action: 'read', granted: true });
    }
  }

  // Rank 2: Specialist - Read/Create/Update on operational categories
  if (rank === '2') {
    const categories = ['customers', 'calls', 'sales_leads', 'orders', 'inventory', 'marketing'];
    const actions = ['read', 'create', 'update'];
    for (const cat of categories) {
      for (const act of actions) {
        permissionsToInsert.push({ employee_id: employeeId, category: cat, action: act, granted: true });
      }
    }
    permissionsToInsert.push(
      { employee_id: employeeId, category: 'team_management', action: 'read', granted: true },
      { employee_id: employeeId, category: 'approvals', action: 'read', granted: true },
      { employee_id: employeeId, category: 'financial_info', action: 'read', granted: true }
    );
  }

  // Rank 3: Senior Agent - + Export, Approve on key categories
  if (rank === '3') {
    const categories = ['customers', 'calls', 'sales_leads', 'orders', 'inventory', 'marketing'];
    const actions = ['read', 'create', 'update', 'export'];
    for (const cat of categories) {
      for (const act of actions) {
        permissionsToInsert.push({ employee_id: employeeId, category: cat, action: act, granted: true });
      }
    }
    for (const cat of ['sales_leads', 'orders']) {
      permissionsToInsert.push({ employee_id: employeeId, category: cat, action: 'approve', granted: true });
    }
    permissionsToInsert.push(
      { employee_id: employeeId, category: 'team_management', action: 'read', granted: true },
      { employee_id: employeeId, category: 'approvals', action: 'read', granted: true },
      { employee_id: employeeId, category: 'approvals', action: 'approve', granted: true },
      { employee_id: employeeId, category: 'business_settings', action: 'read', granted: true },
      { employee_id: employeeId, category: 'financial_info', action: 'read', granted: true },
      { employee_id: employeeId, category: 'financial_info', action: 'export', granted: true }
    );
  }

  // Rank 4: Department Manager - + Administer on department categories
  if (rank === '4') {
    const categories = ['customers', 'calls', 'sales_leads', 'orders', 'inventory', 'marketing'];
    const actions = ['read', 'create', 'update', 'export', 'administer'];
    for (const cat of categories) {
      for (const act of actions) {
        permissionsToInsert.push({ employee_id: employeeId, category: cat, action: act, granted: true });
      }
    }
    for (const cat of ['sales_leads', 'orders', 'inventory', 'marketing']) {
      permissionsToInsert.push({ employee_id: employeeId, category: cat, action: 'approve', granted: true });
    }
    const teamActions = ['read', 'create', 'update', 'approve'];
    for (const act of teamActions) {
      permissionsToInsert.push({ employee_id: employeeId, category: 'team_management', action: act, granted: true });
    }
    const approvalActions = ['read', 'create', 'approve', 'administer'];
    for (const act of approvalActions) {
      permissionsToInsert.push({ employee_id: employeeId, category: 'approvals', action: act, granted: true });
    }
    permissionsToInsert.push(
      { employee_id: employeeId, category: 'business_settings', action: 'read', granted: true },
      { employee_id: employeeId, category: 'business_settings', action: 'update', granted: true },
      { employee_id: employeeId, category: 'financial_info', action: 'read', granted: true },
      { employee_id: employeeId, category: 'financial_info', action: 'export', granted: true },
      { employee_id: employeeId, category: 'financial_info', action: 'approve', granted: true }
    );
  }

  // Rank 5: AI Director - Full access (except self-permissions)
  if (rank === '5') {
    const categories = [
      'customers', 'calls', 'sales_leads', 'orders', 'inventory',
      'marketing', 'team_management', 'approvals',
      'business_settings', 'financial_info'
    ];
    const actions = [
      'read', 'create', 'update', 'delete', 'send_publish',
      'export', 'approve', 'administer'
    ];
    for (const cat of categories) {
      for (const act of actions) {
        permissionsToInsert.push({ employee_id: employeeId, category: cat, action: act, granted: true });
      }
    }
  }

  if (permissionsToInsert.length > 0) {
    const { error } = await supabase.from('permissions').insert(permissionsToInsert);
    if (error) {
      console.error('Failed to apply rank permissions:', error);
      throw error;
    }
  }
}

/**
 * Get rank label
 */
export function getRankLabel(rank: '1' | '2' | '3' | '4' | '5'): string {
  const labels = {
    '1': 'Junior Agent',
    '2': 'Specialist',
    '3': 'Senior Agent',
    '4': 'Dept. Manager',
    '5': 'AI Director',
  };
  return labels[rank];
}

/**
 * Get rank description
 */
export function getRankDescription(rank: '1' | '2' | '3' | '4' | '5'): string {
  const descriptions = {
    '1': 'Handles bounded, routine tasks and escalates work beyond its scope',
    '2': 'Performs a specific job using its assigned tools and permissions',
    '3': 'Handles complex tasks and supports junior agents within its assigned scope',
    '4': 'Leads one department, allocates work within that department and reviews team output',
    '5': 'Coordinates the workforce, routes cross-department tasks, monitors work and reports to the owner',
  };
  return descriptions[rank];
}