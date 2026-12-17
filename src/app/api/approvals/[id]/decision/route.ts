import { NextRequest, NextResponse } from 'next/server';
import { createServerClientRW } from '@/lib/supabase/server';
import { logAudit } from '@/lib/permissions/enforce';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { decision, notes } = body; // decision: 'approve' | 'reject'

    if (!['approve', 'reject'].includes(decision)) {
      return NextResponse.json(
        { error: 'Decision must be "approve" or "reject"' },
        { status: 400 }
      );
    }

    const supabase = await createServerClientRW();

    // Get approval with requester info
    const { data: approval, error: apprError } = await supabase
      .from('approvals')
      .select(`
        *,
        requester:employees!requester_employee_id(name, department, workspace_id)
      `)
      .eq('id', id)
      .single();

    if (apprError || !approval) {
      return NextResponse.json({ error: 'Approval not found' }, { status: 404 });
    }

    if (approval.status !== 'pending') {
      return NextResponse.json({ error: 'Approval already decided' }, { status: 400 });
    }

    // Update approval
    const newStatus = decision === 'approve' ? 'approved' : 'rejected';
    const { data: updated, error: updateError } = await supabase
      .from('approvals')
      .update({
        status: newStatus,
        reviewed_by: 'owner', // TODO: get from auth
        reviewed_at: new Date().toISOString(),
        review_notes: notes,
      })
      .eq('id', id)
      .select()
      .single();

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 });
    }

    // If approved and linked to order, update order status
    if (decision === 'approve' && approval.affected_record_type === 'order') {
      await supabase
        .from('orders')
        .update({
          order_status: 'approved_for_production',
          approved_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', approval.affected_record_id);
    }

    // Log audit
    await logAudit({
      workspaceId: approval.workspace_id,
      actorType: 'owner',
      actorId: 'owner',
      actorName: 'Owner',
      action: decision === 'approve' ? 'approve_request' : 'reject_request',
      category: approval.category as any,
      target: id,
      status: newStatus,
      details: `${decision === 'approve' ? 'Approved' : 'Rejected'}: ${approval.title}${notes ? ` - ${notes}` : ''}`,
    });

    return NextResponse.json({ approval: updated });
  } catch (error) {
    console.error('Approval decision error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}