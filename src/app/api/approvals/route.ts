import { NextRequest, NextResponse } from 'next/server';
export const dynamic = 'force-dynamic';
import { createServerClientRW } from '@/lib/supabase/server';
import { enforcePermission, logAudit } from '@/lib/permissions/enforce';

export async function GET(request: NextRequest) {
  try {
    const supabase = await createServerClientRW();
    const { searchParams } = new URL(request.url);
    const workspaceId = searchParams.get('workspace_id');
    const status = searchParams.get('status');

    let query = supabase
      .from('approvals')
      .select(`
        *,
        requester:employees!requester_employee_id(name, code_name, department)
      `)
      .order('created_at', { ascending: false });

    if (workspaceId) {
      query = query.eq('workspace_id', workspaceId);
    }
    if (status) {
      query = query.eq('status', status);
    }

    const { data, error } = await query;

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ approvals: data || [] });
  } catch (error) {
    console.error('Get approvals error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      workspaceId,
      requesterEmployeeId,
      category,
      action,
      title,
      reason,
      affectedRecordType,
      affectedRecordId,
      expectedImpact = 'medium',
      metadata,
    } = body;

    if (!workspaceId || !requesterEmployeeId || !category || !action || !title || !reason || !affectedRecordType || !affectedRecordId) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    const supabase = await createServerClientRW();

    // Verify requester is active employee in workspace
    const { data: requester, error: reqError } = await supabase
      .from('employees')
      .select('id, name, department, workspace_id, status')
      .eq('id', requesterEmployeeId)
      .single();

    if (reqError || !requester || requester.workspace_id !== workspaceId || requester.status !== 'active') {
      return NextResponse.json({ error: 'Invalid requester' }, { status: 403 });
    }

    // Check if requester has permission to request this approval
    const permCheck = await enforcePermission(requesterEmployeeId, category as any, action as any);
    if (!permCheck.allowed) {
      await logAudit({
        workspaceId,
        actorType: 'employee',
        actorId: requesterEmployeeId,
        actorName: requester.name,
        action: 'request_approval',
        category,
        target: affectedRecordId,
        status: 'blocked',
        details: `Blocked: ${permCheck.reason}`,
      });
      return NextResponse.json({ error: permCheck.reason }, { status: 403 });
    }

    // Create approval request
    const { data: approval, error } = await supabase
      .from('approvals')
      .insert({
        workspace_id: workspaceId,
        requester_employee_id: requesterEmployeeId,
        category,
        action,
        title,
        reason,
        affected_record_type: affectedRecordType,
        affected_record_id: affectedRecordId,
        expected_impact: expectedImpact,
        metadata,
        status: 'pending',
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Log audit
    await logAudit({
      workspaceId,
      actorType: 'employee',
      actorId: requesterEmployeeId,
      actorName: requester.name,
      action: 'submit_approval_request',
      category,
      target: approval.id,
      status: 'allowed',
      details: `Requested approval: ${title}`,
    });

    return NextResponse.json({ approval }, { status: 201 });
  } catch (error) {
    console.error('Create approval error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
