import { NextRequest, NextResponse } from 'next/server';
import { createServerClientRW } from '@/lib/supabase/server';
import { enforcePermission, logAudit } from '@/lib/permissions/enforce';
import { acceptTask, startTask, completeTask, rejectTask } from '@/lib/orchestrator/router';

interface TaskResult {
  success: boolean;
  error?: string;
  task?: any;
}

const validTransitions: Record<string, string[]> = {
  created: ['permission_checked'],
  permission_checked: ['routed'],
  routed: ['assigned'],
  assigned: ['accepted'],
  accepted: ['in_progress'],
  in_progress: ['review', 'completed'],
  review: ['completed'],
  completed: [],
  blocked: [],
  rejected: [],
  cancelled: [],
  escalated: [],
  failed: [],
};

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { status, employeeId, result, reason, requiresReview } = body;

    if (!status || !employeeId) {
      return NextResponse.json(
        { error: 'Missing required fields: status, employeeId' },
        { status: 400 }
      );
    }

    const supabase = await createServerClientRW();

    // Get task
    const { data: task, error: taskError } = await supabase
      .from('tasks')
      .select('*')
      .eq('id', id)
      .single();

    if (taskError || !task) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 });
    }

    // Verify employee is assignee
    if (task.assignee_id !== employeeId) {
      return NextResponse.json({ error: 'Not authorized for this task' }, { status: 403 });
    }

    // Verify valid transition
    const currentStatus = task.status;
    const allowedNext = validTransitions[currentStatus] || [];
    if (!allowedNext.includes(status)) {
      return NextResponse.json(
        { error: `Invalid transition from ${currentStatus} to ${status}` },
        { status: 400 }
      );
    }

    // Check permission for the action
    const permCheck = await enforcePermission(employeeId, task.department_id as any, task.allowed_action as any);
    if (!permCheck.allowed) {
      await logAudit({
        workspaceId: task.workspace_id,
        actorType: 'employee',
        actorId: employeeId,
        actorName: '',
        action: `task_status_${status}`,
        category: task.department_id as any,
        target: id,
        status: 'blocked',
        details: `Blocked: ${permCheck.reason}`,
      });
      return NextResponse.json({ error: permCheck.reason }, { status: 403 });
    }

    let resultData: TaskResult = { success: false };

    // Handle specific transitions with orchestrator functions
    switch (status) {
      case 'accepted':
        resultData = await acceptTask(id, employeeId);
        break;
      case 'in_progress':
        resultData = await startTask(id, employeeId);
        break;
      case 'completed':
        resultData = await completeTask(id, employeeId, result || '', requiresReview === true);
        break;
      case 'review':
        resultData = await completeTask(id, employeeId, result || '', true);
        break;
      case 'rejected':
        resultData = await rejectTask(id, employeeId, reason || 'No reason provided');
        break;
      default:
        // Simple status update
        const { data: updated, error: updateError } = await supabase
          .from('tasks')
          .update({ status, updated_at: new Date().toISOString() })
          .eq('id', id)
          .select()
          .single();

        if (updateError) {
          return NextResponse.json({ error: updateError.message }, { status: 500 });
        }
        resultData = { success: true, task: updated };
    }

    if (!resultData.success) {
      return NextResponse.json({ error: resultData.error }, { status: 400 });
    }

    return NextResponse.json({ task: resultData.task || { id, status } });
  } catch (error) {
    console.error('Task status update error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}