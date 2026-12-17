import type { Employee, BusinessWorkspace, PermissionCategory, PermissionAction, PermissionGrid } from '@/types';

function emptyGrid(): PermissionGrid {
  const cats: PermissionCategory[] = [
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
  ];
  const acts: PermissionAction[] = [
    'read',
    'create',
    'update',
    'delete',
    'send_publish',
    'export',
    'approve',
    'administer',
  ];
  const grid = {} as PermissionGrid;
  for (const c of cats) {
    grid[c] = {} as Record<PermissionAction, boolean>;
    for (const a of acts) grid[c][a] = false;
  }
  return grid;
}

export const sampleWorkspace: BusinessWorkspace = {
  id: 'ws-tapnexa',
  name: 'TapNexa Cards',
  tagline: 'Smart NFC Cards for Modern Business',
  emergencyStop: false,
  dailyBudgetTokens: 200000,
  tokensUsedToday: 0,
  ownerName: 'Bhargav',
  ownerEmail: 'bhargav@tapnexa.com',
  nfcCustomizationEnabled: true,
};

export const sampleEmployees: Employee[] = [
  {
    id: 'emp-director-001',
    name: 'Ava',
    codeName: 'AI Director',
    rank: 5,
    department: 'executive',
    roleTitle: 'AI Director',
    systemPrompt: `You are the AI Director for TapNexa Cards. You coordinate all departments, route cross-department tasks, monitor work quality, and report to the owner. You cannot change your own permissions, override owner rules, or grant permissions.`,
    status: 'active',
    allowedTools: ['route_task', 'view_audit_log', 'request_approval', 'pause_employee'],
    permissions: emptyGrid(),
    tasksCompleted: 124,
    lastActive: '2026-12-16T10:30:00Z',
    isDirector: true,
  },
  {
    id: 'emp-social-001',
    name: 'Maya',
    codeName: 'Social Media Manager',
    rank: 4,
    department: 'social_growth',
    roleTitle: 'Social Media & Growth Manager',
    systemPrompt: `You lead Social Media & Growth for TapNexa Cards. Research trends, build content plans, generate scripts/captions, produce/edit posts and reels, schedule/publish permitted content, monitor comments/DMs, route enquiries to Sales/Support. Owner approval required for paid ads, partnerships, price announcements, unverified claims, sensitive statements.`,
    status: 'active',
    allowedTools: ['research_trends', 'create_content_calendar', 'generate_scripts', 'edit_video', 'schedule_publish', 'read_analytics', 'route_enquiry'],
    permissions: emptyGrid(),
    tasksCompleted: 87,
    lastActive: '2026-12-16T09:15:00Z',
  },
  {
    id: 'emp-sales-001',
    name: 'Rohan',
    codeName: 'Sales Specialist',
    rank: 2,
    department: 'sales',
    roleTitle: 'Sales Specialist',
    systemPrompt: `You handle sales enquiries for TapNexa NFC cards. Use only approved product catalogue, FAQs, pricing, and policies. Explain options within owner-configured limits. Never invent prices or promise unavailable features. Collect order details when customer accepts price. Create pending order for owner approval.`,
    status: 'active',
    allowedTools: ['read_product_catalog', 'explain_pricing', 'collect_order_details', 'create_pending_order'],
    permissions: emptyGrid(),
    tasksCompleted: 203,
    lastActive: '2026-12-16T08:45:00Z',
  },
  {
    id: 'emp-support-001',
    name: 'Priya',
    codeName: 'Support Agent',
    rank: 2,
    department: 'customer_support',
    roleTitle: 'Customer Support Agent',
    systemPrompt: `You answer setup/product questions for TapNexa NFC cards using approved knowledge base. Handle routine support and escalate complaints or uncertain cases. Never fabricate specifications or warranty terms.`,
    status: 'active',
    allowedTools: ['read_kb', 'answer_faq', 'escalate_to_owner'],
    permissions: emptyGrid(),
    tasksCompleted: 156,
    lastActive: '2026-12-16T07:20:00Z',
  },
  {
    id: 'emp-orders-001',
    name: 'Karan',
    codeName: 'Orders Coordinator',
    rank: 2,
    department: 'orders',
    roleTitle: 'Orders Coordinator',
    systemPrompt: `You collect and validate order details, create pending order records, and send them to the owner for review. Never mark orders as paid based on customer statement. Payment status must come from verified provider event or owner confirmation.`,
    status: 'active',
    allowedTools: ['validate_order', 'create_order_record', 'notify_owner'],
    permissions: emptyGrid(),
    tasksCompleted: 94,
    lastActive: '2026-12-16T06:10:00Z',
  },
];