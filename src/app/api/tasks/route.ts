import { NextRequest, NextResponse } from 'next/server';
export const dynamic = 'force-dynamic';
import { createServerClientRW } from '@/lib/supabase/server';
import { enforcePermission, logAudit } from '@/lib/permissions/enforce';
import { routeTask } from '@/lib/orchestrator/router';

export async function GET(request: NextRequest) {
  try {
    const supabase = await createServerClientRW();
    const { searchParams } = new URL(request.url);
    const workspaceId = searchParams.get('workspace_id');
    const status = searchParams.get('status');
    const departmentId = searchParams.get('department_id');
    const assigneeId = searchParams.get('assignee_id');

    let query = supabase
      .from('tasks')
      .select(`
        *,
        creator:employees!creator_id(name, code_name),
        assignee:employees!assignee_id(name, code_name)
      `)
      .order('created_at', { ascending: false });

    if (workspaceId) {
      query = query.eq('workspace_id', workspaceId);
    }
    if (status) {
      query = query.eq('status', status);
    }
    if (departmentId) {
      query = query.eq('department_id', departmentId);
    }
    if (assigneeId) {
      query = query.eq('assignee_id', assigneeId);
    }

    const { data, error } = await query;

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ tasks: data || [] });
  } catch (error) {
    console.error('Get tasks error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      workspaceId,
      title,
      description,
      departmentId,
      creatorId,
      assigneeId,
      priority = 'P2',
      allowedAction,
      maxDelegationDepth = 3,
      parentTaskId,
      approvalRequired = false,
      approvalId,
    } = body;

    if (!workspaceId || !title || !description || !departmentId || !creatorId || !allowedAction) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    const supabase = await createServerClientRW();

    // Verify creator is active employee in workspace
    const { data: creator, error: creatorError } = await supabase
      .from('employees')
      .select('id, name, department, workspace_id, status, is_director')
      .eq('id', creatorId)
      .single();

    if (creatorError || !creator || creator.workspace_id !== workspaceId || creator.status !== 'active') {
      return NextResponse.json({ error: 'Invalid creator' }, { status: 403 });
    }

    // Check permission
    const permCheck = await enforcePermission(creatorId, departmentId as any, allowedAction as any);
    if (!permCheck.allowed) {
      await logAudit({
        workspaceId,
        actorType: creator.is_director ? 'ai_director' : 'employee',
        actorId: creatorId,
        actorName: creator.name,
        action: 'create_task',
        category: departmentId as any,
        target: title,
        status: 'blocked',
        details: `Blocked: ${permCheck.reason}`,
      });
      return NextResponse.json({ error: permCheck.reason }, { status: 403 });
    }

    // If no assignee specified, route via Director (for cross-department)
    let finalAssigneeId = assigneeId;
    let finalStatus = 'created';

    if (!assigneeId) {
      // Auto-route to appropriate employee in department
      const { data: deptEmployees } = await supabase
        .from('employees')
        .select('id')
        .eq('workspace_id', workspaceId)
        .eq('department', departmentId)
        .eq('status', 'active')
        .order('tasks_completed', { ascending: true })
        .limit(1);

      if (deptEmployees && deptEmployees.length > 0) {
        finalAssigneeId = deptEmployees[0].id;
        finalStatus = 'assigned';
      }
    } else {
      // Verify assignee exists and is active
      const { data: assignee } = await supabase
        .from('employees')
        .select('id, status')
        .eq('id', assigneeId)
        .single();

      if (!assignee || assignee.status !== 'active') {
        return NextResponse.json({ error: 'Assignee not available' }, { status: 400 });
      }
      finalStatus = 'assigned';
    }

    // Check delegation depth
    let delegationDepth = 0;
    if (parentTaskId) {
      const { data: parent } = await supabase
        .from('tasks')
        .select('delegation_depth, max_delegation_depth')
        .eq('id', parentTaskId)
        .single();

      if (parent) {
        delegationDepth = parent.delegation_depth + 1;
        if (delegationDepth > (parent.max_delegation_depth || 3)) {
          return NextResponse.json({ error: 'Max delegation depth exceeded' }, { status: 400 });
        }
      }
    }

    // Create task
    const { data: task, error } = await supabase
      .from('tasks')
      .insert({
        workspace_id: workspaceId,
        title,
        description,
        department_id: departmentId,
        creator_id: creatorId,
        assignee_id: finalAssigneeId,
        priority,
        status: finalStatus,
        allowed_action: allowedAction,
        delegation_depth: delegationDepth,
        max_delegation_depth: maxDelegationDepth,
        parent_task_id: parentTaskId,
        approval_required: approvalRequired,
        approval_id: approvalId,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Log audit
    await logAudit({
      workspaceId,
      actorType: creator.is_director ? 'ai_director' : 'employee',
      actorId: creatorId,
      actorName: creator.name,
      action: 'create_task',
      category: departmentId as any,
      target: task.id,
      status: 'allowed',
      details: `Created task: ${title}${finalAssigneeId ? ` assigned to ${finalAssigneeId}` : ' (unassigned)'}`,
    });

    // If cross-department and Director, trigger routing
    if (creator.is_director && finalAssigneeId && creator.department !== departmentId) {
      await routeTask(task.id, workspaceId);
    }

    return NextResponse.json({ task }, { status: 201 });
  } catch (error) {
    console.error('Create task error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
