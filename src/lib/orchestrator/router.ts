import { createAdminClient } from '@/lib/supabase/admin';
import { enforcePermission, logAudit } from '@/lib/permissions/enforce';

const MAX_DELEGATION_DEPTH = 3;
const MAX_RETRIES = 3;

/**
 * AI Director routes cross-department tasks
 * Enforces delegation depth limits and loop prevention
 */
export async function routeTask(taskId: string, workspaceId: string): Promise<void> {
  const supabase = createAdminClient();

  // Get task details
  const { data: task, error } = await supabase
    .from('tasks')
    .select(`
      *,
      creator:employees!creator_id(name, department, is_director),
      assignee:employees!assignee_id(name, department)
    `)
    .eq('id', taskId)
    .single();

  if (error || !task) {
    console.error('Task not found for routing:', taskId);
    return;
  }

  // Only Director can route cross-department tasks
  if (!task.creator?.is_director) {
    return;
  }

  // Check if already routed
  if (task.status === 'routed' || task.status === 'assigned') {
    return;
  }

  // Update status to routed
  await supabase
    .from('tasks')
    .update({ status: 'routed', updated_at: new Date().toISOString() })
    .eq('id', taskId);

  // Find best assignee in target department
  const { data: candidates } = await supabase
    .from('employees')
    .select('id, name, tasks_completed')
    .eq('workspace_id', workspaceId)
    .eq('department', task.department_id)
    .eq('status', 'active')
    .order('tasks_completed', { ascending: true });

  if (!candidates || candidates.length === 0) {
    // No available employees - block task
    await supabase
      .from('tasks')
      .update({ status: 'blocked', error: 'No available employees in target department', updated_at: new Date().toISOString() })
      .eq('id', taskId);

    await logAudit({
      workspaceId,
      actorType: 'ai_director',
      actorId: task.creator_id,
      actorName: task.creator?.name || 'AI Director',
      action: 'route_task_failed',
      category: task.department_id as any,
      target: taskId,
      status: 'blocked',
      details: `No active employees in ${task.department_id} department`,
    });
    return;
  }

  const assignee = candidates[0];

  // Check delegation depth
  if (task.delegation_depth >= (task.max_delegation_depth || MAX_DELEGATION_DEPTH)) {
    await supabase
      .from('tasks')
      .update({ status: 'blocked', error: 'Max delegation depth exceeded', updated_at: new Date().toISOString() })
      .eq('id', taskId);

    await logAudit({
      workspaceId,
      actorType: 'ai_director',
      actorId: task.creator_id,
      actorName: task.creator?.name || 'AI Director',
      action: 'route_task_failed',
      category: task.department_id as any,
      target: taskId,
      status: 'blocked',
      details: `Max delegation depth (${task.max_delegation_depth}) exceeded`,
    });
    return;
  }

  // Check for circular delegation (same task chain)
  let currentParentId = task.parent_task_id;
  let depth = 0;
  while (currentParentId && depth < 10) {
    const { data: parent } = await supabase
      .from('tasks')
      .select('parent_task_id, creator_id, assignee_id')
      .eq('id', currentParentId)
      .single();

    if (parent) {
      if (parent.creator_id === assignee.id || parent.assignee_id === assignee.id) {
        // Circular delegation detected
        await supabase
          .from('tasks')
          .update({ status: 'blocked', error: 'Circular delegation detected', updated_at: new Date().toISOString() })
          .eq('id', taskId);

        await logAudit({
          workspaceId,
          actorType: 'ai_director',
          actorId: task.creator_id,
          actorName: task.creator?.name || 'AI Director',
          action: 'route_task_failed',
          category: task.department_id as any,
          target: taskId,
          status: 'blocked',
          details: `Circular delegation prevented - employee ${assignee.id} already in chain`,
        });
        return;
      }
      currentParentId = parent.parent_task_id;
      depth++;
    } else {
      break;
    }
  }

  // Assign task
  const { error: assignError } = await supabase
    .from('tasks')
    .update({
      assignee_id: assignee.id,
      status: 'assigned',
      delegation_depth: task.delegation_depth + 1,
      updated_at: new Date().toISOString(),
    })
    .eq('id', taskId);

  if (assignError) {
    console.error('Failed to assign task:', assignError);
    return;
  }

  // Log audit
  await logAudit({
    workspaceId,
    actorType: 'ai_director',
    actorId: task.creator_id,
    actorName: task.creator?.name || 'AI Director',
    action: 'route_task',
    category: task.department_id as any,
    target: taskId,
    status: 'allowed',
    details: `Routed task "${task.title}" to ${assignee.name} (${task.department_id})`,
  });
}

/**
 * Process task acceptance by assignee
 */
export async function acceptTask(taskId: string, employeeId: string): Promise<{ success: boolean; error?: string }> {
  const supabase = createAdminClient();

  const { data: task, error } = await supabase
    .from('tasks')
    .select('*')
    .eq('id', taskId)
    .single();

  if (error || !task) {
    return { success: false, error: 'Task not found' };
  }

  if (task.assignee_id !== employeeId) {
    return { success: false, error: 'Not assigned to this employee' };
  }

  if (task.status !== 'assigned') {
    return { success: false, error: 'Task not in assigned state' };
  }

  // Check permission
  const permCheck = await enforcePermission(employeeId, task.department_id as any, task.allowed_action as any);
  if (!permCheck.allowed) {
    return { success: false, error: permCheck.reason };
  }

  // Update task
  await supabase
    .from('tasks')
    .update({
      status: 'accepted',
      updated_at: new Date().toISOString(),
    })
    .eq('id', taskId);

  // Log audit
  await logAudit({
    workspaceId: task.workspace_id,
    actorType: 'employee',
    actorId: employeeId,
    actorName: '', // will be filled by trigger
    action: 'accept_task',
    category: task.department_id as any,
    target: taskId,
    status: 'allowed',
    details: `Accepted task: ${task.title}`,
  });

  return { success: true };
}

/**
 * Start task execution
 */
export async function startTask(taskId: string, employeeId: string): Promise<{ success: boolean; error?: string }> {
  const supabase = createAdminClient();

  const { data: task } = await supabase
    .from('tasks')
    .select('*')
    .eq('id', taskId)
    .single();

  if (!task || task.assignee_id !== employeeId) {
    return { success: false, error: 'Invalid task or assignee' };
  }

  if (task.status !== 'accepted') {
    return { success: false, error: 'Task not in accepted state' };
  }

  await supabase
    .from('tasks')
    .update({
      status: 'in_progress',
      updated_at: new Date().toISOString(),
    })
    .eq('id', taskId);

  return { success: true };
}

/**
 * Complete task with result
 */
export async function completeTask(
  taskId: string,
  employeeId: string,
  result: string,
  requiresReview: boolean = false
): Promise<{ success: boolean; error?: string }> {
  const supabase = createAdminClient();

  const { data: task } = await supabase
    .from('tasks')
    .select('*')
    .eq('id', taskId)
    .single();

  if (!task || task.assignee_id !== employeeId) {
    return { success: false, error: 'Invalid task or assignee' };
  }

  if (task.status !== 'in_progress') {
    return { success: false, error: 'Task not in progress' };
  }

  const newStatus = requiresReview ? 'review' : 'completed';

  await supabase
    .from('tasks')
    .update({
      status: newStatus,
      result,
      updated_at: new Date().toISOString(),
    })
    .eq('id', taskId);

  // Increment employee task count
  await supabase.rpc('increment_task_count', { p_employee_id: employeeId });

  // Log audit
  await logAudit({
    workspaceId: task.workspace_id,
    actorType: 'employee',
    actorId: employeeId,
    actorName: '',
    action: 'complete_task',
    category: task.department_id as any,
    target: taskId,
    status: 'allowed',
    details: `Completed task: ${task.title}`,
  });

  // If approval required and completed, notify owner
  if (task.approval_required && task.approval_id && newStatus === 'completed') {
    // Notification would go here (email, in-app, etc.)
  }

  return { success: true };
}

/**
 * Reject task (escalate back to creator)
 */
export async function rejectTask(taskId: string, employeeId: string, reason: string): Promise<{ success: boolean }> {
  const supabase = createAdminClient();

  await supabase
    .from('tasks')
    .update({
      status: 'rejected',
      error: reason,
      updated_at: new Date().toISOString(),
    })
    .eq('id', taskId);

  // Log audit
  const { data: task } = await supabase
    .from('tasks')
    .select('workspace_id, title, creator_id')
    .eq('id', taskId)
    .single();

  if (task) {
    // Fetch full task to get department_id
    const { data: fullTask } = await supabase
      .from('tasks')
      .select('department_id')
      .eq('id', taskId)
      .single();

    await logAudit({
      workspaceId: task.workspace_id,
      actorType: 'employee',
      actorId: employeeId,
      actorName: '',
      action: 'reject_task',
      category: fullTask?.department_id as any,
      target: taskId,
      status: 'rejected',
      details: `Rejected task: ${task.title} - ${reason}`,
    });
  }

  return { success: true };
}