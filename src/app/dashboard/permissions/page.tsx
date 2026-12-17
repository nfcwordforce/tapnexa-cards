'use client';

import { useState } from 'react';
import {
  Users,
  Shield,
  Check,
  X,
  Search,
  ChevronDown,
  ChevronRight,
  Save,
  RotateCcw,
  AlertTriangle,
  Info,
} from 'lucide-react';
import { sampleEmployees } from '@/data/workspace';
import type { Employee, PermissionCategory, PermissionAction, PermissionGrid, EmployeeRank, Department } from '@/types';

const categories: PermissionCategory[] = [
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

const actions: PermissionAction[] = [
  'read',
  'create',
  'update',
  'delete',
  'send_publish',
  'export',
  'approve',
  'administer',
];

const categoryLabels: Record<PermissionCategory, string> = {
  customers: 'Customers',
  calls: 'Calls',
  sales_leads: 'Sales & Leads',
  orders: 'Orders',
  inventory: 'Inventory',
  marketing: 'Marketing',
  team_management: 'Team Mgmt',
  approvals: 'Approvals',
  business_settings: 'Business Settings',
  financial_info: 'Financial Info',
};

const actionLabels: Record<PermissionAction, string> = {
  read: 'Read',
  create: 'Create',
  update: 'Update',
  delete: 'Delete',
  send_publish: 'Send/Publish',
  export: 'Export',
  approve: 'Approve',
  administer: 'Administer',
};

const categoryDescriptions: Record<PermissionCategory, string> = {
  customers: 'Customer records, profiles, contact info',
  calls: 'Call logs, recordings, transcripts',
  sales_leads: 'Lead data, pipeline, qualifications',
  orders: 'Order records, fulfillment, tracking',
  inventory: 'Stock levels, products, variants',
  marketing: 'Campaigns, content, analytics',
  team_management: 'Employee roles, permissions, status',
  approvals: 'Approval requests, decisions',
  business_settings: 'Brand, policies, integrations',
  financial_info: 'Revenue, payments, pricing, margins',
};

const actionDescriptions: Record<PermissionAction, string> = {
  read: 'View existing records',
  create: 'Add new records',
  update: 'Modify existing records',
  delete: 'Remove records permanently',
  send_publish: 'Send messages, publish content',
  export: 'Download/export data',
  approve: 'Approve/reject requests',
  administer: 'Full admin control',
};

const rankPresets: Record<EmployeeRank, Partial<Record<PermissionCategory, Partial<Record<PermissionAction, boolean>>>>> = {
  1: {
    customers: { read: true },
    calls: { read: true },
    sales_leads: { read: true },
    orders: { read: true },
    inventory: { read: true },
    marketing: { read: true },
    team_management: {},
    approvals: {},
    business_settings: {},
    financial_info: {},
  },
  2: {
    customers: { read: true, create: true, update: true },
    calls: { read: true, create: true },
    sales_leads: { read: true, create: true, update: true },
    orders: { read: true, create: true, update: true },
    inventory: { read: true, create: true },
    marketing: { read: true, create: true, send_publish: true },
    team_management: {},
    approvals: { read: true },
    business_settings: {},
    financial_info: { read: true },
  },
  3: {
    customers: { read: true, create: true, update: true, export: true },
    calls: { read: true, create: true, update: true, export: true },
    sales_leads: { read: true, create: true, update: true, export: true, approve: true },
    orders: { read: true, create: true, update: true, export: true, approve: true },
    inventory: { read: true, create: true, update: true },
    marketing: { read: true, create: true, update: true, send_publish: true, export: true },
    team_management: { read: true },
    approvals: { read: true, approve: true },
    business_settings: { read: true },
    financial_info: { read: true, export: true },
  },
  4: {
    customers: { read: true, create: true, update: true, export: true, administer: true },
    calls: { read: true, create: true, update: true, export: true },
    sales_leads: { read: true, create: true, update: true, export: true, approve: true, administer: true },
    orders: { read: true, create: true, update: true, export: true, approve: true, administer: true },
    inventory: { read: true, create: true, update: true, export: true, administer: true },
    marketing: { read: true, create: true, update: true, send_publish: true, export: true, approve: true, administer: true },
    team_management: { read: true, create: true, update: true, approve: true },
    approvals: { read: true, create: true, approve: true, administer: true },
    business_settings: { read: true, update: true },
    financial_info: { read: true, export: true, approve: true },
  },
  5: {
    customers: { read: true, create: true, update: true, export: true, administer: true },
    calls: { read: true, create: true, update: true, export: true, administer: true },
    sales_leads: { read: true, create: true, update: true, export: true, approve: true, administer: true },
    orders: { read: true, create: true, update: true, export: true, approve: true, administer: true },
    inventory: { read: true, create: true, update: true, export: true, administer: true },
    marketing: { read: true, create: true, update: true, send_publish: true, export: true, approve: true, administer: true },
    team_management: { read: true, create: true, update: true, delete: true, export: true, approve: true, administer: true },
    approvals: { read: true, create: true, update: true, approve: true, administer: true },
    business_settings: { read: true, create: true, update: true, export: true, administer: true },
    financial_info: { read: true, create: true, update: true, export: true, approve: true, administer: true },
  },
};

function emptyGrid(): PermissionGrid {
  const grid = {} as PermissionGrid;
  for (const c of categories) {
    grid[c] = {} as Record<PermissionAction, boolean>;
    for (const a of actions) grid[c][a] = false;
  }
  return grid;
}

function applyPreset(rank: EmployeeRank): PermissionGrid {
  const grid = emptyGrid();
  const preset = rankPresets[rank];
  for (const [cat, catPerms] of Object.entries(preset)) {
    for (const [act, value] of Object.entries(catPerms)) {
      grid[cat as PermissionCategory][act as PermissionAction] = value;
    }
  }
  return grid;
}

function PermissionCell({
  category,
  action,
  value,
  onChange,
  disabled,
}: {
  category: PermissionCategory;
  action: PermissionAction;
  value: boolean;
  onChange: (cat: PermissionCategory, act: PermissionAction, val: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <button
      onClick={() => !disabled && onChange(category, action, !value)}
      disabled={disabled}
      className={`w-10 h-10 rounded-lg transition-all duration-150 flex items-center justify-center ${
        value
          ? 'bg-brand-600 text-white hover:bg-brand-700 shadow-lg shadow-brand-500/30'
          : 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700'
      } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
      title={`${actionLabels[action]} ${categoryLabels[category].toLowerCase()}`}
    >
      {value ? <Check className="w-5 h-5" /> : <X className="w-5 h-5" />}
    </button>
  );
}

function CategoryHeader({ category }: { category: PermissionCategory }) {
  return (
    <th className="sticky top-0 z-10 px-3 py-2 text-left text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-700"
      title={categoryDescriptions[category]}
    >
      <div className="max-w-[120px] truncate">{categoryLabels[category]}</div>
    </th>
  );
}

function ActionRowHeader({ action }: { action: PermissionAction }) {
  return (
    <th className="sticky left-0 z-20 px-3 py-2 text-left text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-700"
      title={actionDescriptions[action]}
    >
      <div className="max-w-[100px] truncate">{actionLabels[action]}</div>
    </th>
  );
}

export default function PermissionsPage() {
  const [employees, setEmployees] = useState<Employee[]>(sampleEmployees);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>(sampleEmployees[0]?.id || '');
  const [hasChanges, setHasChanges] = useState(false);
  const [showPresetModal, setShowPresetModal] = useState(false);

  const selectedEmployee = employees.find(e => e.id === selectedEmployeeId);
  const permissions = selectedEmployee?.permissions || emptyGrid();

  const handleToggle = (cat: PermissionCategory, act: PermissionAction, val: boolean) => {
    if (!selectedEmployee) return;
    setEmployees(prev => prev.map(e => {
      if (e.id !== selectedEmployeeId) return e;
      return {
        ...e,
        permissions: {
          ...e.permissions,
          [cat]: { ...e.permissions[cat], [act]: val }
        }
      };
    }));
    setHasChanges(true);
  };

  const handleApplyPreset = (rank: EmployeeRank) => {
    if (!selectedEmployee) return;
    const newGrid = applyPreset(rank);
    setEmployees(prev => prev.map(e => {
      if (e.id !== selectedEmployeeId) return e;
      return { ...e, permissions: newGrid };
    }));
    setHasChanges(true);
    setShowPresetModal(false);
  };

  const handleSave = () => {
    // In production: POST to /api/employees/[id]/permissions
    setHasChanges(false);
    alert('Permissions saved! (In production, this would call the API)');
  };

  const handleReset = () => {
    if (!selectedEmployee) return;
    const newGrid = applyPreset(selectedEmployee.rank);
    setEmployees(prev => prev.map(e => {
      if (e.id !== selectedEmployeeId) return e;
      return { ...e, permissions: newGrid };
    }));
    setHasChanges(true);
  };

  const grantCount = categories.reduce((sum, cat) => sum + actions.filter(act => permissions[cat]?.[act]).length, 0);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-4 lg:p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Permission Grid</h1>
          <p className="text-slate-600 dark:text-slate-400 mt-1">10 categories × 8 actions per employee — server-side enforced</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleSave}
            disabled={!hasChanges}
            className="px-4 py-2.5 rounded-lg bg-brand-600 text-white font-semibold hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            Save Changes
          </button>
        </div>
      </div>

      {/* Employee Selector + Stats */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4 flex-wrap">
          <label className="flex items-center gap-3 text-sm font-medium text-slate-700 dark:text-slate-300">
            <Users className="w-5 h-5" />
            Employee:
            <select
              value={selectedEmployeeId}
              onChange={(e) => { setSelectedEmployeeId(e.target.value); setHasChanges(false); }}
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:border-transparent min-w-[280px]"
            >
              {employees.map(e => (
                <option key={e.id} value={e.id}>
                  {e.name} — {e.roleTitle} (Rank {e.rank})
                </option>
              ))}
            </select>
          </label>

          {selectedEmployee && (
            <div className="flex items-center gap-2">
              <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                selectedEmployee.rank === 5 ? 'bg-brand-100 text-brand-700 dark:bg-brand-900/30 dark:text-brand-400' :
                selectedEmployee.rank === 4 ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' :
                selectedEmployee.rank === 3 ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400' :
                selectedEmployee.rank === 2 ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' :
                'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}>
                Rank {selectedEmployee.rank} — {['Junior Agent', 'Specialist', 'Senior Agent', 'Dept. Manager', 'AI Director'][selectedEmployee.rank - 1]}
              </span>
              <button
                onClick={() => setShowPresetModal(true)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Apply Rank Preset
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center gap-6 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded bg-brand-600" />
            <span className="text-slate-600 dark:text-slate-400">Granted</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700" />
            <span className="text-slate-600 dark:text-slate-400">Denied</span>
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-brand-100 dark:bg-brand-900/30 text-brand-700 dark:text-brand-400 font-semibold">
            {grantCount} / 80
          </div>
        </div>
      </div>

      {/* Permission Grid */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1400px]">
            <thead>
              <tr>
                <th className="sticky left-0 z-30 w-48 px-3 py-2 text-left text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-700 border-r border-slate-200 dark:border-slate-700">
                  Action →
                </th>
                {actions.map(action => (
                  <ActionRowHeader key={action} action={action} />
                ))}
              </tr>
            </thead>
            <tbody>
              {categories.map(category => (
                <tr key={category} className="border-b border-slate-100 dark:border-slate-800 last:border-0 hover:bg-slate-50/50 dark:hover:bg-slate-800/50">
                  <td className="sticky left-0 z-20 w-48 px-3 py-2 font-medium text-slate-900 dark:text-white bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-700">
                    <div className="flex items-center gap-2" title={categoryDescriptions[category]}>
                      <Info className="w-4 h-4 text-slate-400" />
                      <span>{categoryLabels[category]}</span>
                    </div>
                  </td>
                  {actions.map(action => (
                    <td key={action} className="px-2 py-1.5 text-center border-r border-slate-100 dark:border-slate-800 last:border-0">
                      <PermissionCell
                        category={category}
                        action={action}
                        value={permissions[category]?.[action] || false}
                        onChange={handleToggle}
                        disabled={category === 'team_management' && action === 'administer' && selectedEmployee?.isDirector}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Legend */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 flex flex-wrap items-center gap-6 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded bg-brand-600 flex items-center justify-center">
              <Check className="w-3 h-3 text-white" />
            </div>
            <span className="text-slate-600 dark:text-slate-400">Granted</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 flex items-center justify-center">
              <X className="w-3 h-3 text-slate-400" />
            </div>
            <span className="text-slate-600 dark:text-slate-400">Denied</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 opacity-50 flex items-center justify-center">
              <X className="w-3 h-3 text-slate-400" />
            </div>
            <span className="text-slate-600 dark:text-slate-400">Inherited/Denied</span>
          </div>
          <AlertTriangle className="w-4 h-4 text-amber-500" />
          <span className="text-sm text-amber-700 dark:text-amber-400">Changes require Save to take effect. Server enforces on every action.</span>
        </div>
      </div>

      {/* Preset Modal */}
      {showPresetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-slate-900 dark:text-white">Apply Rank Preset</h2>
              <button onClick={() => setShowPresetModal(false)} className="p-2 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-slate-600 dark:text-slate-400 mb-4">Select a rank to apply its default permission template. This will overwrite current permissions.</p>
            <div className="space-y-2">
              {Object.entries(rankPresets).map(([rankKey]) => {
                const rank = Number(rankKey) as EmployeeRank;
                const rankNames = ['Junior Agent', 'Specialist', 'Senior Agent', 'Dept. Manager', 'AI Director'];
                return (
                  <button
                    key={rankKey}
                    onClick={() => handleApplyPreset(rank)}
                    className={`w-full px-4 py-3 rounded-xl text-left border-2 transition-colors ${
                      selectedEmployee?.rank === rank
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/20'
                        : 'border-slate-200 dark:border-slate-700 hover:border-brand-300 dark:hover:border-brand-700'
                    }`}
                  >
                    <div className="font-medium text-slate-900 dark:text-white">Rank {rank} — {rankNames[rank - 1]}</div>
                    <div className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                      {Object.entries(rankPresets[rank]).filter(([, perms]) => Object.values(perms).some(v => v)).length} categories with permissions
                    </div>
                  </button>
                );
              })}
            </div>
            <button
              onClick={handleReset}
              className="w-full mt-4 px-4 py-2.5 rounded-lg text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700"
            >
              Reset to Current Rank Default
            </button>
          </div>
        </div>
      )}
    </div>
  );
}