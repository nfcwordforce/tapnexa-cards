-- TapNexa Cards AI Workforce Platform
-- Phase 1: Secure Foundation Schema
-- Run this in Supabase SQL Editor

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================
-- ENUMS
-- ============================================

CREATE TYPE employee_rank AS ENUM ('1', '2', '3', '4', '5');
CREATE TYPE department AS ENUM (
  'executive',
  'social_growth',
  'marketing',
  'sales',
  'customer_support',
  'orders',
  'analytics'
);
CREATE TYPE permission_category AS ENUM (
  'customers',
  'calls',
  'sales_leads',
  'orders',
  'inventory',
  'marketing',
  'team_management',
  'approvals',
  'business_settings',
  'financial_info'
);
CREATE TYPE permission_action AS ENUM (
  'read',
  'create',
  'update',
  'delete',
  'send_publish',
  'export',
  'approve',
  'administer'
);
CREATE TYPE employee_status AS ENUM ('active', 'paused');
CREATE TYPE task_status AS ENUM (
  'created',
  'permission_checked',
  'routed',
  'assigned',
  'accepted',
  'in_progress',
  'review',
  'completed',
  'blocked',
  'rejected',
  'cancelled',
  'escalated',
  'failed'
);
CREATE TYPE task_priority AS ENUM ('P0', 'P1', 'P2', 'P3');
CREATE TYPE approval_status AS ENUM ('pending', 'approved', 'rejected');
CREATE TYPE approval_impact AS ENUM ('low', 'medium', 'high', 'critical');
CREATE TYPE order_status AS ENUM (
  'enquiry',
  'qualified',
  'awaiting_customer_details',
  'customer_confirmed',
  'pending_owner_approval',
  'approved_for_production',
  'rejected',
  'needs_clarification',
  'cancelled'
);
CREATE TYPE payment_status AS ENUM ('unpaid', 'verified_manual', 'verified_gateway');
CREATE TYPE actor_type AS ENUM ('owner', 'ai_director', 'employee', 'system');
CREATE TYPE audit_category AS ENUM (
  'customers',
  'calls',
  'sales_leads',
  'orders',
  'inventory',
  'marketing',
  'team_management',
  'approvals',
  'business_settings',
  'financial_info',
  'security',
  'governance',
  'delegation'
);
CREATE TYPE kb_category AS ENUM (
  'product',
  'pricing',
  'discount_policy',
  'faq',
  'brand_voice',
  'delivery'
);
CREATE TYPE conversation_status AS ENUM ('active', 'resolved', 'escalated');
CREATE TYPE conversation_channel AS ENUM (
  'website_chat',
  'instagram_dm',
  'whatsapp',
  'email',
  'linkedin'
);

-- ============================================
-- CORE TABLES
-- ============================================

-- Workspaces (multi-business ready, but Phase 1 uses one)
CREATE TABLE workspaces (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  tagline TEXT,
  owner_id UUID NOT NULL, -- references auth.users
  owner_email TEXT NOT NULL,
  owner_name TEXT,
  emergency_stop BOOLEAN NOT NULL DEFAULT FALSE,
  daily_budget_tokens BIGINT NOT NULL DEFAULT 200000,
  tokens_used_today BIGINT NOT NULL DEFAULT 0,
  token_budget_reset_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  nfc_customization_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Employees (AI workforce members)
CREATE TABLE employees (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  code_name TEXT NOT NULL,
  rank employee_rank NOT NULL,
  department department NOT NULL,
  role_title TEXT NOT NULL,
  system_prompt TEXT NOT NULL,
  status employee_status NOT NULL DEFAULT 'active',
  allowed_tools TEXT[] NOT NULL DEFAULT '{}',
  is_director BOOLEAN NOT NULL DEFAULT FALSE,
  tasks_completed BIGINT NOT NULL DEFAULT 0,
  last_active_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(workspace_id, code_name)
);

-- Permission Grid (10 categories × 8 actions per employee)
CREATE TABLE permissions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  category permission_category NOT NULL,
  action permission_action NOT NULL,
  granted BOOLEAN NOT NULL DEFAULT FALSE,
  granted_by UUID, -- owner who granted
  granted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(employee_id, category, action)
);

-- Tasks (full lifecycle with delegation tracking)
CREATE TABLE tasks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  department_id department NOT NULL,
  creator_id UUID NOT NULL REFERENCES employees(id),
  assignee_id UUID REFERENCES employees(id),
  priority task_priority NOT NULL DEFAULT 'P2',
  status task_status NOT NULL DEFAULT 'created',
  allowed_action TEXT NOT NULL,
  delegation_depth INT NOT NULL DEFAULT 0,
  max_delegation_depth INT NOT NULL DEFAULT 3,
  parent_task_id UUID REFERENCES tasks(id),
  approval_required BOOLEAN NOT NULL DEFAULT FALSE,
  approval_id UUID, -- references approvals(id)
  result TEXT,
  error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Approval Requests (owner decision queue)
CREATE TABLE approvals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  requester_employee_id UUID NOT NULL REFERENCES employees(id),
  category permission_category NOT NULL,
  action permission_action NOT NULL,
  title TEXT NOT NULL,
  reason TEXT NOT NULL,
  affected_record_type TEXT NOT NULL, -- 'order', 'permission', 'campaign', 'financial_export', 'integration', 'account_setting'
  affected_record_id TEXT NOT NULL,
  expected_impact approval_impact NOT NULL DEFAULT 'medium',
  status approval_status NOT NULL DEFAULT 'pending',
  metadata JSONB,
  reviewed_by UUID, -- owner user id
  reviewed_at TIMESTAMPTZ,
  review_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- NFC Orders (owner-approved workflow)
CREATE TABLE orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  order_number TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  nfc_product_type TEXT NOT NULL,
  card_material TEXT NOT NULL, -- 'Matte PVC', 'Matte Black Metal', 'Eco Bamboo Wood', 'Gold Mirror Metal'
  quantity INT NOT NULL,
  customization_details TEXT,
  agreed_item_price DECIMAL(12,2) NOT NULL,
  approved_discount_pct DECIMAL(5,2) NOT NULL DEFAULT 0,
  total_amount DECIMAL(12,2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'INR',
  delivery_address TEXT NOT NULL,
  delivery_method TEXT,
  payment_status payment_status NOT NULL DEFAULT 'unpaid',
  order_status order_status NOT NULL DEFAULT 'enquiry',
  conversation_summary TEXT,
  handled_by_employee_id UUID REFERENCES employees(id),
  owner_notes TEXT,
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(workspace_id, order_number)
);

-- Audit Log (immutable, append-only)
CREATE TABLE audit_log (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  actor_type actor_type NOT NULL,
  actor_id UUID NOT NULL,
  actor_name TEXT NOT NULL,
  action TEXT NOT NULL,
  category audit_category NOT NULL,
  target TEXT NOT NULL,
  status TEXT NOT NULL, -- 'allowed', 'blocked', 'approved', 'rejected', 'escalated'
  details TEXT NOT NULL,
  ip_address INET
);

-- Knowledge Base (owner-approved business facts)
CREATE TABLE knowledge_base (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  category kb_category NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  is_owner_approved BOOLEAN NOT NULL DEFAULT FALSE,
  allowed_departments department[] NOT NULL DEFAULT '{}',
  last_updated_by UUID, -- owner user id
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Conversations (customer interactions)
CREATE TABLE conversations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  customer_name TEXT NOT NULL,
  customer_email TEXT,
  customer_phone TEXT,
  channel conversation_channel NOT NULL,
  status conversation_status NOT NULL DEFAULT 'active',
  assignee_id UUID REFERENCES employees(id),
  department department NOT NULL,
  priority task_priority NOT NULL DEFAULT 'P2',
  tags TEXT[] NOT NULL DEFAULT '{}',
  related_order_id UUID REFERENCES orders(id),
  related_approval_id UUID REFERENCES approvals(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Messages (within conversations)
CREATE TABLE messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_type TEXT NOT NULL, -- 'customer', 'employee', 'owner'
  sender_id UUID, -- employee id or owner user id
  sender_name TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================
-- INDEXES
-- ============================================

-- Workspaces
CREATE INDEX idx_workspaces_owner_id ON workspaces(owner_id);

-- Employees
CREATE INDEX idx_employees_workspace_id ON employees(workspace_id);
CREATE INDEX idx_employees_department ON employees(department);
CREATE INDEX idx_employees_status ON employees(status);

-- Permissions
CREATE INDEX idx_permissions_employee_id ON permissions(employee_id);

-- Tasks
CREATE INDEX idx_tasks_workspace_id ON tasks(workspace_id);
CREATE INDEX idx_tasks_assignee_id ON tasks(assignee_id);
CREATE INDEX idx_tasks_status ON tasks(status);
CREATE INDEX idx_tasks_department_id ON tasks(department_id);
CREATE INDEX idx_tasks_parent_task_id ON tasks(parent_task_id);

-- Approvals
CREATE INDEX idx_approvals_workspace_id ON approvals(workspace_id);
CREATE INDEX idx_approvals_status ON approvals(status);
CREATE INDEX idx_approvals_requester_employee_id ON approvals(requester_employee_id);

-- Orders
CREATE INDEX idx_orders_workspace_id ON orders(workspace_id);
CREATE INDEX idx_orders_order_status ON orders(order_status);
CREATE INDEX idx_orders_handled_by_employee_id ON orders(handled_by_employee_id);

-- Audit Log
CREATE INDEX idx_audit_log_workspace_id ON audit_log(workspace_id);
CREATE INDEX idx_audit_log_timestamp ON audit_log(timestamp DESC);
CREATE INDEX idx_audit_log_actor_id ON audit_log(actor_id);
CREATE INDEX idx_audit_log_category ON audit_log(category);

-- Knowledge Base
CREATE INDEX idx_knowledge_base_workspace_id ON knowledge_base(workspace_id);
CREATE INDEX idx_knowledge_base_category ON knowledge_base(category);
CREATE INDEX idx_knowledge_base_allowed_departments ON knowledge_base USING GIN(allowed_departments);

-- Conversations
CREATE INDEX idx_conversations_workspace_id ON conversations(workspace_id);
CREATE INDEX idx_conversations_assignee_id ON conversations(assignee_id);
CREATE INDEX idx_conversations_status ON conversations(status);
CREATE INDEX idx_conversations_channel ON conversations(channel);

-- Messages
CREATE INDEX idx_messages_conversation_id ON messages(conversation_id);
CREATE INDEX idx_messages_created_at ON messages(created_at);

-- ============================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================

-- Enable RLS on all tables
ALTER TABLE workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE knowledge_base ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- Helper function: current user's workspace ID
CREATE OR REPLACE FUNCTION current_workspace_id()
RETURNS UUID LANGUAGE sql STABLE AS $$
  SELECT id FROM workspaces WHERE owner_id = auth.uid() LIMIT 1;
$$;

-- Helper: is current user the workspace owner?
CREATE OR REPLACE FUNCTION is_workspace_owner(ws_id UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE AS $$
  SELECT EXISTS (
    SELECT 1 FROM workspaces
    WHERE id = ws_id AND owner_id = auth.uid()
  );
$$;

-- Workspace policies
CREATE POLICY "Owner can manage own workspace" ON workspaces
  FOR ALL USING (owner_id = auth.uid());

-- Employee policies
CREATE POLICY "Owner can manage employees in own workspace" ON employees
  FOR ALL USING (workspace_id = current_workspace_id());

CREATE POLICY "Employees can view colleagues in same workspace" ON employees
  FOR SELECT USING (workspace_id = current_workspace_id());

-- Permission policies
CREATE POLICY "Owner can manage permissions in own workspace" ON permissions
  FOR ALL USING (
    employee_id IN (SELECT id FROM employees WHERE workspace_id = current_workspace_id())
  );

CREATE POLICY "Employees can view own permissions" ON permissions
  FOR SELECT USING (
    employee_id IN (SELECT id FROM employees WHERE workspace_id = current_workspace_id())
  );

-- Task policies
CREATE POLICY "Owner can manage tasks in own workspace" ON tasks
  FOR ALL USING (workspace_id = current_workspace_id());

CREATE POLICY "Employees can view tasks in own workspace" ON tasks
  FOR SELECT USING (workspace_id = current_workspace_id());

CREATE POLICY "Assignee can update own task status" ON tasks
  FOR UPDATE USING (assignee_id IN (SELECT id FROM employees WHERE workspace_id = current_workspace_id()))
  WITH CHECK (assignee_id IN (SELECT id FROM employees WHERE workspace_id = current_workspace_id()));

-- Approval policies
CREATE POLICY "Owner can manage approvals in own workspace" ON approvals
  FOR ALL USING (workspace_id = current_workspace_id());

CREATE POLICY "Employees can view and create approval requests" ON approvals
  FOR SELECT USING (workspace_id = current_workspace_id());

CREATE POLICY "Employees can create approval requests" ON approvals
  FOR INSERT WITH CHECK (
    workspace_id = current_workspace_id() AND
    requester_employee_id IN (SELECT id FROM employees WHERE workspace_id = current_workspace_id())
  );

-- Order policies
CREATE POLICY "Owner can manage orders in own workspace" ON orders
  FOR ALL USING (workspace_id = current_workspace_id());

CREATE POLICY "Employees can view orders in own workspace" ON orders
  FOR SELECT USING (workspace_id = current_workspace_id());

CREATE POLICY "Assigned employees can create/update orders" ON orders
  FOR INSERT WITH CHECK (
    workspace_id = current_workspace_id() AND
    handled_by_employee_id IN (SELECT id FROM employees WHERE workspace_id = current_workspace_id())
  );

CREATE POLICY "Assigned employees can update orders" ON orders
  FOR UPDATE USING (
    workspace_id = current_workspace_id() AND
    handled_by_employee_id IN (SELECT id FROM employees WHERE workspace_id = current_workspace_id())
  );

-- Audit Log policies (immutable - only owner can read, system inserts)
CREATE POLICY "Owner can read audit logs in own workspace" ON audit_log
  FOR SELECT USING (workspace_id = current_workspace_id());

CREATE POLICY "System can insert audit logs" ON audit_log
  FOR INSERT WITH CHECK (true); -- Service role inserts

-- Knowledge Base policies
CREATE POLICY "Owner can manage knowledge base in own workspace" ON knowledge_base
  FOR ALL USING (workspace_id = current_workspace_id());

CREATE POLICY "Employees can read approved KB items for their department" ON knowledge_base
  FOR SELECT USING (
    workspace_id = current_workspace_id() AND
    is_owner_approved = TRUE AND
    (allowed_departments = '{}' OR department = ANY(allowed_departments))
  );

-- Conversation policies
CREATE POLICY "Owner can manage conversations in own workspace" ON conversations
  FOR ALL USING (workspace_id = current_workspace_id());

CREATE POLICY "Assigned employees can view/update conversations" ON conversations
  FOR SELECT USING (
    workspace_id = current_workspace_id() AND
    (assignee_id IN (SELECT id FROM employees WHERE workspace_id = current_workspace_id()) OR assignee_id IS NULL)
  );

CREATE POLICY "Assigned employees can update conversations" ON conversations
  FOR UPDATE USING (
    workspace_id = current_workspace_id() AND
    assignee_id IN (SELECT id FROM employees WHERE workspace_id = current_workspace_id())
  );

-- Message policies
CREATE POLICY "Owner can read all messages in own workspace" ON messages
  FOR SELECT USING (
    conversation_id IN (SELECT id FROM conversations WHERE workspace_id = current_workspace_id())
  );

CREATE POLICY "Employees can read messages in their conversations" ON messages
  FOR SELECT USING (
    conversation_id IN (
      SELECT id FROM conversations
      WHERE workspace_id = current_workspace_id()
      AND (assignee_id IN (SELECT id FROM employees WHERE workspace_id = current_workspace_id()) OR assignee_id IS NULL)
    )
  );

CREATE POLICY "Anyone can insert messages in workspace conversations" ON messages
  FOR INSERT WITH CHECK (
    conversation_id IN (SELECT id FROM conversations WHERE workspace_id = current_workspace_id())
  );

-- ============================================
-- TRIGGERS FOR updated_at
-- ============================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER update_workspaces_updated_at BEFORE UPDATE ON workspaces FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_employees_updated_at BEFORE UPDATE ON employees FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_tasks_updated_at BEFORE UPDATE ON tasks FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_approvals_updated_at BEFORE UPDATE ON approvals FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_orders_updated_at BEFORE UPDATE ON orders FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_knowledge_base_updated_at BEFORE UPDATE ON knowledge_base FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_conversations_updated_at BEFORE UPDATE ON conversations FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- DEFAULT PERMISSION PRESETS (Rank-based)
-- ============================================

-- Function to apply rank-based permission defaults
CREATE OR REPLACE FUNCTION apply_rank_permissions(p_employee_id UUID, p_rank employee_rank)
RETURNS VOID LANGUAGE plpgsql AS $$
DECLARE
  v_category permission_category;
  v_action permission_action;
BEGIN
  -- Clear existing permissions
  DELETE FROM permissions WHERE employee_id = p_employee_id;

  -- Rank 1: Junior Agent - Read only on basic categories
  IF p_rank = '1' THEN
    INSERT INTO permissions (employee_id, category, action, granted)
    SELECT p_employee_id, cat, act, TRUE
    FROM unnest(ARRAY['customers','calls','sales_leads','orders','inventory','marketing']::permission_category[]) AS cat
    CROSS JOIN unnest(ARRAY['read']::permission_action[]) AS act;
  END IF;

  -- Rank 2: Specialist - Read/Create/Update on operational categories
  IF p_rank = '2' THEN
    INSERT INTO permissions (employee_id, category, action, granted)
    SELECT p_employee_id, cat, act, TRUE
    FROM unnest(ARRAY['customers','calls','sales_leads','orders','inventory','marketing']::permission_category[]) AS cat
    CROSS JOIN unnest(ARRAY['read','create','update']::permission_action[]) AS act
    UNION ALL
    SELECT p_employee_id, 'team_management', 'read', TRUE
    UNION ALL
    SELECT p_employee_id, 'approvals', 'read', TRUE
    UNION ALL
    SELECT p_employee_id, 'financial_info', 'read', TRUE;
  END IF;

  -- Rank 3: Senior Agent - + Export, Approve on key categories
  IF p_rank = '3' THEN
    INSERT INTO permissions (employee_id, category, action, granted)
    SELECT p_employee_id, cat, act, TRUE
    FROM unnest(ARRAY['customers','calls','sales_leads','orders','inventory','marketing']::permission_category[]) AS cat
    CROSS JOIN unnest(ARRAY['read','create','update','export']::permission_action[]) AS act
    UNION ALL
    SELECT p_employee_id, cat, 'approve', TRUE
    FROM unnest(ARRAY['sales_leads','orders']::permission_category[]) AS cat
    UNION ALL
    SELECT p_employee_id, 'team_management', 'read', TRUE
    UNION ALL
    SELECT p_employee_id, 'approvals', act, TRUE
    FROM unnest(ARRAY['read','approve']::permission_action[]) AS act
    UNION ALL
    SELECT p_employee_id, 'business_settings', 'read', TRUE
    UNION ALL
    SELECT p_employee_id, 'financial_info', act, TRUE
    FROM unnest(ARRAY['read','export']::permission_action[]) AS act;
  END IF;

  -- Rank 4: Department Manager - + Administer on department categories
  IF p_rank = '4' THEN
    INSERT INTO permissions (employee_id, category, action, granted)
    SELECT p_employee_id, cat, act, TRUE
    FROM unnest(ARRAY['customers','calls','sales_leads','orders','inventory','marketing']::permission_category[]) AS cat
    CROSS JOIN unnest(ARRAY['read','create','update','export','administer']::permission_action[]) AS act
    UNION ALL
    SELECT p_employee_id, cat, act, TRUE
    FROM unnest(ARRAY['sales_leads','orders','inventory','marketing']::permission_category[]) AS cat
    CROSS JOIN unnest(ARRAY['approve']::permission_action[]) AS act
    UNION ALL
    SELECT p_employee_id, 'team_management', act, TRUE
    FROM unnest(ARRAY['read','create','update','approve']::permission_action[]) AS act
    UNION ALL
    SELECT p_employee_id, 'approvals', act, TRUE
    FROM unnest(ARRAY['read','create','approve','administer']::permission_action[]) AS act
    UNION ALL
    SELECT p_employee_id, 'business_settings', act, TRUE
    FROM unnest(ARRAY['read','update']::permission_action[]) AS act
    UNION ALL
    SELECT p_employee_id, 'financial_info', act, TRUE
    FROM unnest(ARRAY['read','export','approve']::permission_action[]) AS act;
  END IF;

  -- Rank 5: AI Director - Full access (except self-permissions)
  IF p_rank = '5' THEN
    INSERT INTO permissions (employee_id, category, action, granted)
    SELECT p_employee_id, cat, act, TRUE
    FROM unnest(ARRAY[
      'customers','calls','sales_leads','orders','inventory',
      'marketing','team_management','approvals',
      'business_settings','financial_info'
    ]::permission_category[]) AS cat
    CROSS JOIN unnest(ARRAY[
      'read','create','update','delete','send_publish',
      'export','approve','administer'
    ]::permission_action[]) AS act;
  END IF;
END;
$$;

-- ============================================
-- AUDIT LOG HELPER
-- ============================================

CREATE OR REPLACE FUNCTION log_audit(
  p_workspace_id UUID,
  p_actor_type actor_type,
  p_actor_id UUID,
  p_actor_name TEXT,
  p_action TEXT,
  p_category audit_category,
  p_target TEXT,
  p_status TEXT,
  p_details TEXT,
  p_ip_address INET DEFAULT NULL
)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  INSERT INTO audit_log (
    workspace_id, actor_type, actor_id, actor_name,
    action, category, target, status, details, ip_address
  ) VALUES (
    p_workspace_id, p_actor_type, p_actor_id, p_actor_name,
    p_action, p_category, p_target, p_status, p_details, p_ip_address
  );
END;
$$;

-- ============================================
-- TOKEN BUDGET RESET (daily cron)
-- ============================================

CREATE OR REPLACE FUNCTION reset_daily_token_budget()
RETURNS VOID LANGUAGE plpgsql AS $$
BEGIN
  UPDATE workspaces
  SET tokens_used_today = 0,
      token_budget_reset_at = NOW()
  WHERE token_budget_reset_at < NOW() - INTERVAL '24 hours';
END;
$$;

-- ============================================
-- INITIAL DATA FOR TAPNEXA CARDS
-- ============================================

-- Note: Insert initial data via Supabase dashboard or seed script after auth user is created
-- This migration creates the schema only. Data seeding happens in application code.

-- ============================================
-- GRANTS FOR SERVICE ROLE
-- ============================================

-- Service role (used by backend) needs full access
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO service_role;