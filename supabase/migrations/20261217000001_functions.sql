-- Additional database functions for TapNexa Cards
-- Run after initial schema

-- Increment employee task completion count
CREATE OR REPLACE FUNCTION increment_task_count(p_employee_id UUID)
RETURNS VOID LANGUAGE plpgsql AS $$
BEGIN
  UPDATE employees
  SET tasks_completed = tasks_completed + 1,
      last_active_at = NOW(),
      updated_at = NOW()
  WHERE id = p_employee_id;
END;
$$;

-- Get workspace by owner
CREATE OR REPLACE FUNCTION get_workspace_by_owner(p_owner_id UUID)
RETURNS SETOF workspaces LANGUAGE sql STABLE AS $$
  SELECT * FROM workspaces WHERE owner_id = p_owner_id;
$$;

-- Check if employee can perform action (used by RLS policies)
CREATE OR REPLACE FUNCTION employee_can(
  p_employee_id UUID,
  p_category permission_category,
  p_action permission_action
)
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_granted BOOLEAN;
BEGIN
  SELECT granted INTO v_granted
  FROM permissions
  WHERE employee_id = p_employee_id
    AND category = p_category
    AND action = p_action;

  RETURN COALESCE(v_granted, FALSE);
END;
$$;

-- Get employee permission grid as JSON
CREATE OR REPLACE FUNCTION get_employee_permission_grid(p_employee_id UUID)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_result JSONB := '{}'::jsonb;
  v_categories CONSTANT permission_category[] := ARRAY[
    'customers', 'calls', 'sales_leads', 'orders', 'inventory',
    'marketing', 'team_management', 'approvals', 'business_settings', 'financial_info'
  ];
  v_actions CONSTANT permission_action[] := ARRAY[
    'read', 'create', 'update', 'delete', 'send_publish', 'export', 'approve', 'administer'
  ];
  v_cat permission_category;
  v_act permission_action;
  v_granted BOOLEAN;
BEGIN
  FOR v_cat IN SELECT * FROM unnest(v_categories) LOOP
    v_result := v_result || jsonb_build_object(v_cat, '{}'::jsonb);
    FOR v_act IN SELECT * FROM unnest(v_actions) LOOP
      SELECT COALESCE(granted, FALSE) INTO v_granted
      FROM permissions
      WHERE employee_id = p_employee_id
        AND category = v_cat
        AND action = v_act;

      v_result := jsonb_set(
        v_result,
        ARRAY[v_cat, v_act],
        to_jsonb(v_granted)
      );
    END LOOP;
  END LOOP;

  RETURN v_result;
END;
$$;

-- Daily token budget reset (for cron)
CREATE OR REPLACE FUNCTION reset_daily_token_budget()
RETURNS VOID LANGUAGE plpgsql AS $$
BEGIN
  UPDATE workspaces
  SET tokens_used_today = 0,
      token_budget_reset_at = NOW()
  WHERE token_budget_reset_at < NOW() - INTERVAL '24 hours';
END;
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION increment_task_count(UUID) TO service_role;
GRANT EXECUTE ON FUNCTION get_workspace_by_owner(UUID) TO service_role;
GRANT EXECUTE ON FUNCTION employee_can(UUID, permission_category, permission_action) TO service_role;
GRANT EXCHANGE ON FUNCTION get_employee_permission_grid(UUID) TO service_role;
GRANT EXECUTE ON FUNCTION reset_daily_token_budget() TO service_role;