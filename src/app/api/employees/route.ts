import { NextRequest, NextResponse } from 'next/server';
export const dynamic = 'force-dynamic';
import { createServerClientRW } from '@/lib/supabase/server';
import { enforcePermission, logAudit } from '@/lib/permissions/enforce';
import { applyRankPermissions } from '@/lib/permissions/presets';

export async function GET(request: NextRequest) {
  try {
    const supabase = await createServerClientRW();
    const { searchParams } = new URL(request.url);
    const workspaceId = searchParams.get('workspace_id');

    let query = supabase.from('employees').select(`
      *,
      permissions:permissions(category, action, granted)
    `).order('created_at', { ascending: true });

    if (workspaceId) {
      query = query.eq('workspace_id', workspaceId);
    }

    const { data, error } = await query;

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Transform permissions to grid format
    const employees = (data || []).map((emp: any) => {
      const grid: Record<string, Record<string, boolean>> = {};
      const categories = [
        'customers', 'calls', 'sales_leads', 'orders', 'inventory',
        'marketing', 'team_management', 'approvals', 'business_settings', 'financial_info'
      ];
      const actions = ['read', 'create', 'update', 'delete', 'send_publish', 'export', 'approve', 'administer'];

      for (const cat of categories) {
        grid[cat] = {};
        for (const act of actions) grid[cat][act] = false;
      }

      for (const p of emp.permissions || []) {
        if (grid[p.category] && p.action in grid[p.category]) {
          grid[p.category][p.action] = p.granted;
        }
      }

      return { ...emp, permissions: grid };
    });

    return NextResponse.json({ employees });
  } catch (error) {
    console.error('Get employees error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, rank, department, roleTitle, workspaceId, systemPrompt, allowedTools = [] } = body;

    if (!name || !rank || !department || !roleTitle || !workspaceId) {
      return NextResponse.json(
        { error: 'Missing required fields: name, rank, department, roleTitle, workspaceId' },
        { status: 400 }
      );
    }

    const supabase = await createServerClientRW();

    // Create employee
    const { data: employee, error: empError } = await supabase
      .from('employees')
      .insert({
        workspace_id: workspaceId,
        name,
        code_name: name.toLowerCase().replace(/\s+/g, '-'),
        rank,
        department,
        role_title: roleTitle,
        system_prompt: systemPrompt || `You are a ${roleTitle} for TapNexa Cards.`,
        status: 'active',
        allowed_tools: allowedTools,
        is_director: rank === '5',
      })
      .select()
      .single();

    if (empError) {
      return NextResponse.json({ error: empError.message }, { status: 500 });
    }

    // Apply rank-based permission defaults
    await applyRankPermissions(employee.id, rank);

    // Log audit
    await logAudit({
      workspaceId,
      actorType: 'owner',
      actorId: 'owner',
      actorName: 'Owner',
      action: 'create_employee',
      category: 'team_management',
      target: employee.id,
      status: 'allowed',
      details: `Created employee ${name} (Rank ${rank}, ${department})`,
    });

    return NextResponse.json({ employee }, { status: 201 });
  } catch (error) {
    console.error('Create employee error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
