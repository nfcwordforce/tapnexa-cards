import { NextRequest, NextResponse } from 'next/server';
import { can } from '@/lib/permissions';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { employeeId, category, action } = body;

    if (!employeeId || !category || !action) {
      return NextResponse.json(
        { error: 'Missing required fields: employeeId, category, action' },
        { status: 400 }
      );
    }

    // In production: look up employee permissions from DB
    // For Phase 1: simulate permission check
    const allowed = can({ employeeId, category, action });

    return NextResponse.json({ allowed });
  } catch (error) {
    console.error('Permission check error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
