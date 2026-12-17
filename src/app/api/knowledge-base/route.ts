import { NextRequest, NextResponse } from 'next/server';
export const dynamic = 'force-dynamic';
import { createServerClientRW } from '@/lib/supabase/server';
import { enforcePermission, logAudit } from '@/lib/permissions/enforce';

export async function GET(request: NextRequest) {
  try {
    const supabase = await createServerClientRW();
    const { searchParams } = new URL(request.url);
    const workspaceId = searchParams.get('workspace_id');
    const category = searchParams.get('category');
    const department = searchParams.get('department');
    const approvedOnly = searchParams.get('approved_only') === 'true';

    if (!workspaceId) {
      return NextResponse.json({ error: 'workspace_id required' }, { status: 400 });
    }

    let query = supabase
      .from('knowledge_base')
      .select('*')
      .eq('workspace_id', workspaceId)
      .order('updated_at', { ascending: false });

    if (category) {
      query = query.eq('category', category);
    }
    if (approvedOnly) {
      query = query.eq('is_owner_approved', true);
    }
    if (department) {
      query = query.or(`allowed_departments.cs.{${department}},allowed_departments.eq.{}`);
    }

    const { data, error } = await query;

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ items: data || [] });
  } catch (error) {
    console.error('Get knowledge base error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      workspaceId,
      category,
      title,
      content,
      isOwnerApproved = false,
      allowedDepartments = [],
    } = body;

    if (!workspaceId || !category || !title || !content) {
      return NextResponse.json(
        { error: 'Missing required fields: workspaceId, category, title, content' },
        { status: 400 }
      );
    }

    const supabase = await createServerClientRW();

    // Check permission (only owner can create KB items)
    // For now, allow any authenticated owner action
    const { data: item, error } = await supabase
      .from('knowledge_base')
      .insert({
        workspace_id: workspaceId,
        category,
        title,
        content,
        is_owner_approved: isOwnerApproved,
        allowed_departments: allowedDepartments,
        last_updated_by: 'owner',
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Log audit
    await logAudit({
      workspaceId,
      actorType: 'owner',
      actorId: 'owner',
      actorName: 'Owner',
      action: 'create_knowledge_base_item',
      category: 'business_settings',
      target: item.id,
      status: 'allowed',
      details: `Created KB item: ${title} (${category})`,
    });

    return NextResponse.json({ item }, { status: 201 });
  } catch (error) {
    console.error('Create KB item error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
