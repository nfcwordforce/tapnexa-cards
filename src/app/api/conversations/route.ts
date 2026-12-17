import { NextRequest, NextResponse } from 'next/server';
export const dynamic = 'force-dynamic';
import { createServerClientRW } from '@/lib/supabase/server';
import { logAudit } from '@/lib/permissions/enforce';

export async function GET(request: NextRequest) {
  try {
    const supabase = await createServerClientRW();
    const { searchParams } = new URL(request.url);
    const workspaceId = searchParams.get('workspace_id');
    const status = searchParams.get('status');
    const channel = searchParams.get('channel');
    const department = searchParams.get('department');
    const assigneeId = searchParams.get('assignee_id');
    const limit = parseInt(searchParams.get('limit') || '50');
    const offset = parseInt(searchParams.get('offset') || '0');

    if (!workspaceId) {
      return NextResponse.json({ error: 'workspace_id required' }, { status: 400 });
    }

    let query = supabase
      .from('conversations')
      .select(`
        *,
        assignee:employees!assignee_id(name, code_name, department),
        messages:messages(order: created_at.asc, limit: 10)
      `)
      .eq('workspace_id', workspaceId)
      .order('updated_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (status) {
      query = query.eq('status', status);
    }
    if (channel) {
      query = query.eq('channel', channel);
    }
    if (department) {
      query = query.eq('department', department);
    }
    if (assigneeId) {
      query = query.eq('assignee_id', assigneeId);
    }

    const { data, error, count } = await query;

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      conversations: data || [],
      total: count || 0,
      limit,
      offset,
    });
  } catch (error) {
    console.error('Get conversations error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      workspaceId,
      customerName,
      customerEmail,
      customerPhone,
      channel,
      department,
      priority = 'P2',
      assigneeId,
      tags = [],
    } = body;

    if (!workspaceId || !customerName || !channel || !department) {
      return NextResponse.json(
        { error: 'Missing required fields: workspaceId, customerName, channel, department' },
        { status: 400 }
      );
    }

    const supabase = await createServerClientRW();

    // Auto-assign if no assignee specified
    let finalAssigneeId = assigneeId;
    if (!finalAssigneeId) {
      const { data: deptEmployees } = await supabase
        .from('employees')
        .select('id')
        .eq('workspace_id', workspaceId)
        .eq('department', department)
        .eq('status', 'active')
        .order('tasks_completed', { ascending: true })
        .limit(1);

      if (deptEmployees && deptEmployees.length > 0) {
        finalAssigneeId = deptEmployees[0].id;
      }
    }

    const { data: conversation, error } = await supabase
      .from('conversations')
      .insert({
        workspace_id: workspaceId,
        customer_name: customerName,
        customer_email: customerEmail,
        customer_phone: customerPhone,
        channel,
        department,
        priority,
        assignee_id: finalAssigneeId,
        tags,
        status: 'active',
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Log audit
    await logAudit({
      workspaceId,
      actorType: 'system',
      actorId: 'system',
      actorName: 'System',
      action: 'create_conversation',
      category: 'customers',
      target: conversation.id,
      status: 'allowed',
      details: `New conversation from ${customerName} via ${channel}`,
    });

    return NextResponse.json({ conversation }, { status: 201 });
  } catch (error) {
    console.error('Create conversation error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
