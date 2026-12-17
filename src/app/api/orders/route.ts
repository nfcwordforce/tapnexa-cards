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
    const handledByEmployeeId = searchParams.get('handled_by_employee_id');

    if (!workspaceId) {
      return NextResponse.json({ error: 'workspace_id required' }, { status: 400 });
    }

    let query = supabase
      .from('orders')
      .select(`
        *,
        handler:employees!handled_by_employee_id(name, code_name)
      `)
      .eq('workspace_id', workspaceId)
      .order('created_at', { ascending: false });

    if (status) {
      query = query.eq('order_status', status);
    }
    if (handledByEmployeeId) {
      query = query.eq('handled_by_employee_id', handledByEmployeeId);
    }

    const { data, error, count } = await query;

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ orders: data || [], total: count || 0 });
  } catch (error) {
    console.error('Get orders error:', error);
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
      nfcProductType,
      cardMaterial,
      quantity,
      customizationDetails,
      agreedItemPrice,
      approvedDiscountPct = 0,
      currency = 'INR',
      deliveryAddress,
      deliveryMethod,
      conversationSummary,
      handledByEmployeeId,
    } = body;

    if (!workspaceId || !customerName || !customerEmail || !customerPhone ||
        !nfcProductType || !cardMaterial || !quantity || !agreedItemPrice ||
        !deliveryAddress) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    const supabase = await createServerClientRW();

    // Verify handler is active employee
    if (handledByEmployeeId) {
      const { data: handler } = await supabase
        .from('employees')
        .select('id, status')
        .eq('id', handledByEmployeeId)
        .single();

      if (!handler || handler.status !== 'active') {
        return NextResponse.json({ error: 'Invalid handler' }, { status: 400 });
      }

      // Check permission
      const permCheck = await enforcePermission(handledByEmployeeId, 'orders' as any, 'create' as any);
      if (!permCheck.allowed) {
        return NextResponse.json({ error: permCheck.reason }, { status: 403 });
      }
    }

    // Generate order number
    const { count: countData } = await supabase
      .from('orders')
      .select('id', { count: 'exact', head: true })
      .eq('workspace_id', workspaceId);

    const orderNumber = `ORD-${new Date().getFullYear()}-${String(((countData || 0) + 1)).padStart(4, '0')}`;

    const totalAmount = agreedItemPrice * quantity * (1 - approvedDiscountPct / 100);

    const { data: order, error } = await supabase
      .from('orders')
      .insert({
        workspace_id: workspaceId,
        order_number: orderNumber,
        customer_name: customerName,
        customer_email: customerEmail,
        customer_phone: customerPhone,
        nfc_product_type: nfcProductType,
        card_material: cardMaterial,
        quantity,
        customization_details: customizationDetails,
        agreed_item_price: agreedItemPrice,
        approved_discount_pct: approvedDiscountPct,
        total_amount: totalAmount,
        currency,
        delivery_address: deliveryAddress,
        delivery_method: deliveryMethod,
        payment_status: 'unpaid',
        order_status: 'pending_owner_approval',
        conversation_summary: conversationSummary,
        handled_by_employee_id: handledByEmployeeId,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Log audit
    await logAudit({
      workspaceId,
      actorType: handledByEmployeeId ? 'employee' : 'system',
      actorId: handledByEmployeeId || 'system',
      actorName: handledByEmployeeId ? '' : 'System',
      action: 'create_pending_order',
      category: 'orders',
      target: order.id,
      status: 'allowed',
      details: `Created pending order ${orderNumber} for ${customerName} - ${quantity}x ${cardMaterial}`,
    });

    return NextResponse.json({ order }, { status: 201 });
  } catch (error) {
    console.error('Create order error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
