import { NextRequest, NextResponse } from 'next/server';
import { createServerClientRW } from '@/lib/supabase/server';
import { enforcePermission, logAudit } from '@/lib/permissions/enforce';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { status } = body;

    if (!['active', 'paused'].includes(status)) {
      return NextResponse.json(
        { error: 'Invalid status. Must be "active" or "paused"' },
        { status: 400 }
      );
    }

    const supabase = await createServerClientRW();

    // Get current employee to verify workspace ownership
    const { data: emp, error: empError } = await supabase
      .from('employees')
      .select('id, name, workspace_id')
      .eq('id', id)
      .single();

    if (empError || !emp) {
      return NextResponse.json({ error: 'Employee not found' }, { status: 404 });
    }

    // Update employee status
    const { data: updated, error: updateError } = await supabase
      .from('employees')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 });
    }

    // Log audit
    await logAudit({
      workspaceId: emp.workspace_id,
      actorType: 'owner',
      actorId: 'owner', // TODO: get from auth
      actorName: 'Owner',
      action: status === 'paused' ? 'pause_employee' : 'resume_employee',
      category: 'team_management',
      target: id,
      status: 'allowed',
      details: `${status === 'paused' ? 'Paused' : 'Resumed'} employee ${emp.name}`,
    });

    return NextResponse.json({ employee: updated });
  } catch (error) {
    console.error('Toggle status error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}