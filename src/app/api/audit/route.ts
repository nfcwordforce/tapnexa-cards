import { NextRequest, NextResponse } from 'next/server';
export const dynamic = 'force-dynamic';
import { createServerClientRW } from '@/lib/supabase/server';

export async function GET(request: NextRequest) {
  try {
    const supabase = await createServerClientRW();
    const { searchParams } = new URL(request.url);
    const workspaceId = searchParams.get('workspace_id');
    const actorType = searchParams.get('actor_type');
    const category = searchParams.get('category');
    const status = searchParams.get('status');
    const dateRange = searchParams.get('date_range');
    const limit = parseInt(searchParams.get('limit') || '100');
    const offset = parseInt(searchParams.get('offset') || '0');

    if (!workspaceId) {
      return NextResponse.json({ error: 'workspace_id required' }, { status: 400 });
    }

    let query = supabase
      .from('audit_log')
      .select('*', { count: 'exact' })
      .eq('workspace_id', workspaceId)
      .order('timestamp', { ascending: false })
      .range(offset, offset + limit - 1);

    if (actorType) {
      query = query.eq('actor_type', actorType);
    }
    if (category) {
      query = query.eq('category', category);
    }
    if (status) {
      query = query.eq('status', status);
    }
    if (dateRange && dateRange !== 'all') {
      const now = new Date();
      let since: Date | undefined;
      if (dateRange === 'today') {
        since = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      } else if (dateRange === 'week') {
        since = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      } else if (dateRange === 'month') {
        since = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      }
      if (since) {
        query = query.gte('timestamp', since.toISOString());
      }
    }

    const { data, error, count } = await query;

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      logs: data || [],
      total: count || 0,
      limit,
      offset,
    });
  } catch (error) {
    console.error('Get audit logs error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
