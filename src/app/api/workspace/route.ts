import { NextRequest, NextResponse } from 'next/server';
export const dynamic = 'force-dynamic';
import { createServerClientRW } from '@/lib/supabase/server';
import { logAudit } from '@/lib/permissions/enforce';

const FALLBACK_WORKSPACE_ID = process.env.NEXT_PUBLIC_FALLBACK_WORKSPACE_ID || '';

export async function GET(request: NextRequest) {
  try {
    const supabase = await createServerClientRW();
    const { searchParams } = new URL(request.url);
    const workspaceId = searchParams.get('workspace_id');

    let query = supabase.from('workspaces').select('*').limit(1);

    if (workspaceId) {
      query = query.eq('id', workspaceId);
    }

    const { data, error } = await query.single();

    // If not found and we have a fallback, try with fallback
    if ((error || !data) && FALLBACK_WORKSPACE_ID) {
      const { data: fallbackData, error: fallbackError } = await supabase
        .from('workspaces')
        .select('*')
        .eq('id', FALLBACK_WORKSPACE_ID)
        .single();

      if (!fallbackError && fallbackData) {
        // Use fallback workspace
        const { count: employeeCount } = await supabase
          .from('employees')
          .select('*', { count: 'exact', head: true })
          .eq('workspace_id', fallbackData.id);

        const { count: pendingApprovals } = await supabase
          .from('approvals')
          .select('*', { count: 'exact', head: true })
          .eq('workspace_id', fallbackData.id)
          .eq('status', 'pending');

        const { count: activeTasks } = await supabase
          .from('tasks')
          .select('*', { count: 'exact', head: true })
          .eq('workspace_id', fallbackData.id)
          .in('status', ['created', 'permission_checked', 'routed', 'assigned', 'accepted', 'in_progress', 'review']);

        return NextResponse.json({
          workspace: {
            ...fallbackData,
            employee_count: employeeCount || 0,
            pending_approvals: pendingApprovals || 0,
            active_tasks: activeTasks || 0,
          },
        });
      }
    }

    if (error || !data) {
      return NextResponse.json({ error: 'Workspace not found' }, { status: 404 });
    }

    // Get employee count
    const { count: employeeCount } = await supabase
      .from('employees')
      .select('*', { count: 'exact', head: true })
      .eq('workspace_id', data.id);

    // Get pending approvals count
    const { count: pendingApprovals } = await supabase
      .from('approvals')
      .select('*', { count: 'exact', head: true })
      .eq('workspace_id', data.id)
      .eq('status', 'pending');

    // Get active tasks count
    const { count: activeTasks } = await supabase
      .from('tasks')
      .select('*', { count: 'exact', head: true })
      .eq('workspace_id', data.id)
      .in('status', ['created', 'permission_checked', 'routed', 'assigned', 'accepted', 'in_progress', 'review']);

    return NextResponse.json({
      workspace: {
        ...data,
        employee_count: employeeCount || 0,
        pending_approvals: pendingApprovals || 0,
        active_tasks: activeTasks || 0,
      },
    });
  } catch (error) {
    console.error('Get workspace error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { workspaceId, ...updates } = body;

    if (!workspaceId) {
      return NextResponse.json({ error: 'workspaceId required' }, { status: 400 });
    }

    const supabase = await createServerClientRW();

    const { data, error } = await supabase
      .from('workspaces')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', workspaceId)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Log audit if emergency stop toggled
    if ('emergency_stop' in updates) {
      await logAudit({
        workspaceId,
        actorType: 'owner',
        actorId: 'owner',
        actorName: 'Owner',
        action: updates.emergency_stop ? 'activate_emergency_stop' : 'deactivate_emergency_stop',
        category: 'security',
        target: workspaceId,
        status: 'allowed',
        details: updates.emergency_stop ? 'Emergency stop ACTIVATED - all employees paused' : 'Emergency stop DEACTIVATED - workforce resumed',
      });
    }

    return NextResponse.json({ workspace: data });
  } catch (error) {
    console.error('Update workspace error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}