'use client';

export const dynamic = 'force-dynamic';

import { useState, useEffect } from 'react';
import {
  Building2,
  User,
  Shield,
  Bell,
  CreditCard,
  Zap,
  Trash2,
  Save,
  RotateCcw,
  AlertTriangle,
  CheckCircle,
  XCircle,
  ToggleLeft,
  ToggleRight,
  Loader2,
  Bot,
} from 'lucide-react';
import { useWorkspace } from '@/lib/workspace-context';
import { getWorkspace, updateWorkspace } from '@/lib/api';
import type { BusinessWorkspace, EmployeeRank } from '@/types';

const initialWorkspace: BusinessWorkspace = {
  id: '',
  name: 'TapNexa Cards',
  tagline: 'Smart NFC Cards for Modern Business',
  emergencyStop: false,
  dailyBudgetTokens: 200000,
  tokensUsedToday: 0,
  ownerName: 'Karthik',
  ownerEmail: 'nfcaiworkforce@gmail.com',
  nfcCustomizationEnabled: true,
};

export default function SettingsPage() {
  const { workspaceId } = useWorkspace();
  const [workspace, setWorkspace] = useState<BusinessWorkspace>(initialWorkspace);
  const [activeTab, setActiveTab] = useState<'general' | 'budget' | 'security' | 'integrations' | 'employees' | 'danger'>('general');
  const [hasChanges, setHasChanges] = useState(false);
  const [showEmergencyConfirm, setShowEmergencyConfirm] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    if (workspaceId) {
      loadWorkspace();
    }
  }, [workspaceId]);

  const loadWorkspace = async () => {
    if (!workspaceId) return;
    try {
      const { workspace: data } = await getWorkspace(workspaceId);
      setWorkspace(data);
    } catch (err: any) {
      console.error('Failed to load workspace:', err);
    }
  };

  const handleChange = (field: keyof BusinessWorkspace, value: any) => {
    setWorkspace(prev => ({ ...prev, [field]: value }));
    setHasChanges(true);
  };

  const handleSave = async () => {
    if (!workspaceId) return;
    try {
      setSaving(true);
      setSaveError('');
      await updateWorkspace(workspaceId, workspace);
      setHasChanges(false);
    } catch (err: any) {
      setSaveError(err.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const handleEmergencyStop = async () => {
    if (!workspaceId) return;
    try {
      await updateWorkspace(workspaceId, { emergencyStop: true });
      setWorkspace(prev => ({ ...prev, emergencyStop: true }));
      setHasChanges(true);
      setShowEmergencyConfirm(false);
      alert('🚨 EMERGENCY STOP ACTIVATED — All AI employees paused immediately');
    } catch (err: any) {
      alert(err.message || 'Failed to activate emergency stop');
    }
  };

  const handleResume = async () => {
    if (!workspaceId) return;
    try {
      await updateWorkspace(workspaceId, { emergencyStop: false });
      setWorkspace(prev => ({ ...prev, emergencyStop: false }));
      setHasChanges(true);
      alert('✅ Workforce resumed');
    } catch (err: any) {
      alert(err.message || 'Failed to resume workforce');
    }
  };

  const tabs = [
    { id: 'general', label: 'General', icon: Building2 },
    { id: 'budget', label: 'Budget & Limits', icon: CreditCard },
    { id: 'security', label: 'Security', icon: Shield },
    { id: 'integrations', label: 'Integrations', icon: Zap },
    { id: 'employees', label: 'Employee Defaults', icon: User },
    { id: 'danger', label: 'Danger Zone', icon: AlertTriangle },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-4 lg:p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Settings</h1>
          <p className="text-slate-600 dark:text-slate-400 mt-1">Configure workspace, budgets, security, and integrations</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleSave}
            disabled={!hasChanges || saving}
            className="px-4 py-2.5 rounded-lg bg-brand-600 text-white font-semibold hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>

      {/* Emergency Stop Banner */}
      {workspace.emergencyStop && (
        <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-xl p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-red-100 dark:bg-red-900/50 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400" />
            </div>
            <div>
              <p className="font-semibold text-red-700 dark:text-red-400">Emergency Stop Active</p>
              <p className="text-sm text-red-600 dark:text-red-500">All AI employees are paused. No tasks will be processed.</p>
            </div>
          </div>
          <button
            onClick={handleResume}
            className="px-4 py-2 rounded-lg bg-green-600 text-white font-semibold hover:bg-green-700 flex items-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            Resume Workforce
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="border-b border-slate-200 dark:border-slate-800 overflow-x-auto">
          <nav className="flex gap-1 p-1 min-w-max" role="tablist">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                role="tab"
                aria-selected={activeTab === tab.id}
                className={`flex items-center gap-2 px-4 py-3 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-brand-50 dark:bg-brand-900/30 text-brand-700 dark:text-brand-400'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}>
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="p-6">
          {saveError && (
            <div className="mb-6 p-4 rounded-lg bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-400">
              {saveError}
            </div>
          )}

          {/* General Tab */}
          {activeTab === 'general' && (
            <div className="space-y-6 max-w-3xl">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Workspace Profile</h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField label="Business Name">
                  <input
                    type="text"
                    value={workspace.name}
                    onChange={(e) => handleChange('name', e.target.value)}
                    className="w-full px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:border-transparent"
                  />
                </FormField>

                <FormField label="Tagline">
                  <input
                    type="text"
                    value={workspace.tagline}
                    onChange={(e) => handleChange('tagline', e.target.value)}
                    className="w-full px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:border-transparent"
                  />
                </FormField>

                <FormField label="Owner Name">
                  <input
                    type="text"
                    value={workspace.ownerName}
                    onChange={(e) => handleChange('ownerName', e.target.value)}
                    className="w-full px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:border-transparent"
                  />
                </FormField>

                <FormField label="Owner Email">
                  <input
                    type="email"
                    value={workspace.ownerEmail}
                    onChange={(e) => handleChange('ownerEmail', e.target.value)}
                    className="w-full px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:border-transparent"
                  />
                </FormField>
              </div>

              <div className="pt-6 border-t border-slate-200 dark:border-slate-800">
                <h3 className="font-medium text-slate-900 dark:text-white mb-4">NFC Business Settings</h3>
                <div className="space-y-4">
                  <ToggleSetting
                    label="NFC Customization Enabled"
                    description="Allow customers to customize card designs, materials, and profiles"
                    checked={workspace.nfcCustomizationEnabled}
                    onChange={(checked) => handleChange('nfcCustomizationEnabled', checked)}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Budget Tab */}
          {activeTab === 'budget' && (
            <div className="space-y-6 max-w-3xl">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Budget & Usage Limits</h2>

              <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p className="font-medium text-slate-900 dark:text-white">Daily Token Budget</p>
                    <p className="text-sm text-slate-600 dark:text-slate-400">Model API tokens allocated per day</p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-slate-900 dark:text-white">
                      {workspace.tokensUsedToday.toLocaleString()} / {workspace.dailyBudgetTokens.toLocaleString()}
                    </p>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      {Math.round((workspace.tokensUsedToday / workspace.dailyBudgetTokens) * 100)}% used
                    </p>
                  </div>
                </div>
                <div className="h-3 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-brand-600 rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, (workspace.tokensUsedToday / workspace.dailyBudgetTokens) * 100)}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField label="Daily Token Budget">
                  <input
                    type="number"
                    value={workspace.dailyBudgetTokens}
                    onChange={(e) => handleChange('dailyBudgetTokens', Number(e.target.value))}
                    className="w-full px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:border-transparent"
                    min="1000"
                    step="1000"
                  />
                </FormField>

                <FormField label="Alert Threshold (%)">
                  <input
                    type="number"
                    value={80}
                    onChange={() => {}}
                    className="w-full px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:border-transparent"
                    min="50"
                    max="95"
                  />
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Notify when usage exceeds this percentage</p>
                </FormField>
              </div>

              <div className="pt-6 border-t border-slate-200 dark:border-slate-800">
                <h3 className="font-medium text-slate-900 dark:text-white mb-4">Rate Limits</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <RateLimitField label="Max Tasks/Day" value="500" />
                  <RateLimitField label="Max API Calls/Hour" value="1000" />
                  <RateLimitField label="Max Delegation Depth" value="3" />
                </div>
              </div>
            </div>
          )}

          {/* Security Tab */}
          {activeTab === 'security' && (
            <div className="space-y-6 max-w-3xl">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Security Settings</h2>

              <div className="space-y-4">
                <ToggleSetting
                  label="Require Approval for Financial Actions"
                  description="All payments, refunds, and ad spend require owner approval"
                  checked={true}
                  onChange={() => {}}
                />
                <ToggleSetting
                  label="Require Approval for Bulk Exports"
                  description="Exporting customer data, leads, or financial reports needs owner sign-off"
                  checked={true}
                  onChange={() => {}}
                />
                <ToggleSetting
                  label="Require Approval for Employee Changes"
                  description="Creating, deleting, or changing employee permissions requires approval"
                  checked={true}
                  onChange={() => {}}
                />
                <ToggleSetting
                  label="Audit Log Retention"
                  description="Keep audit logs for 1 year (cannot be disabled for compliance)"
                  checked={true}
                  onChange={() => {}}
                  disabled
                />
              </div>

              <div className="pt-6 border-t border-slate-200 dark:border-slate-800">
                <h3 className="font-medium text-slate-900 dark:text-white mb-4">Session & Access</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField label="Session Timeout (minutes)">
                    <input type="number" value={480} className="w-full px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:border-transparent" />
                  </FormField>
                  <FormField label="Max Concurrent Sessions">
                    <input type="number" value={3} className="w-full px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:border-transparent" />
                  </FormField>
                </div>
              </div>
            </div>
          )}

          {/* Integrations Tab */}
          {activeTab === 'integrations' && (
            <div className="space-y-6 max-w-3xl">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">External Integrations</h2>
              <p className="text-slate-600 dark:text-slate-400">Configure API credentials. Keys are stored server-side only.</p>

              <div className="space-y-4">
                <IntegrationCard
                  name="Anthropic (Claude)"
                  description="AI model provider for all employees"
                  status="configured"
                  icon={<Bot className="w-5 h-5" />}
                />
                <IntegrationCard
                  name="Supabase"
                  description="Database, auth, and realtime"
                  status="configured"
                  icon={<Shield className="w-5 h-5" />}
                />
                <IntegrationCard
                  name="Instagram / Facebook"
                  description="Social publishing via Meta Graph API"
                  status="pending"
                  icon={<Bot className="w-5 h-5" />}
                />
                <IntegrationCard
                  name="LinkedIn"
                  description="B2B content publishing and lead gen"
                  status="pending"
                  icon={<Bot className="w-5 h-5" />}
                />
                <IntegrationCard
                  name="WhatsApp Business"
                  description="Customer support and notifications"
                  status="pending"
                  icon={<Bell className="w-5 h-5" />}
                />
                <IntegrationCard
                  name="Razorpay / Stripe"
                  description="Payment processing for orders"
                  status="pending"
                  icon={<CreditCard className="w-5 h-5" />}
                />
                <IntegrationCard
                  name="Twilio / Exotel"
                  description="Voice calls and SMS (Phase 4)"
                  status="pending"
                  icon={<Bot className="w-5 h-5" />}
                />
                <IntegrationCard
                  name="Video Generation API"
                  description="AI video creation (Phase 3)"
                  status="pending"
                  icon={<Bot className="w-5 h-5" />}
                />
              </div>
            </div>
          )}

          {/* Employee Defaults Tab */}
          {activeTab === 'employees' && (
            <div className="space-y-6 max-w-3xl">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Default Employee Settings</h2>
              <p className="text-slate-600 dark:text-slate-400">Defaults applied when creating new employees</p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField label="Default Rank">
                  <select className="w-full px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:border-transparent">
                    <option value="1">Rank 1 — Junior Agent</option>
                    <option value="2" selected>Rank 2 — Specialist</option>
                    <option value="3">Rank 3 — Senior Agent</option>
                    <option value="4">Rank 4 — Dept. Manager</option>
                    <option value="5">Rank 5 — AI Director</option>
                  </select>
                </FormField>

                <FormField label="Default Department">
                  <select className="w-full px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:border-transparent">
                    <option value="sales">Sales</option>
                    <option value="customer_support">Customer Support</option>
                    <option value="social_growth">Social & Growth</option>
                    <option value="marketing">Marketing</option>
                    <option value="orders">Orders</option>
                    <option value="analytics">Analytics</option>
                  </select>
                </FormField>
              </div>

              <div className="pt-6 border-t border-slate-200 dark:border-slate-800">
                <h3 className="font-medium text-slate-900 dark:text-white mb-4">Default Permissions by Rank</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">New employees get rank-based permission presets (editable per employee)</p>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[600px]">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-700 text-left text-sm">
                        <th className="px-4 py-2 font-medium text-slate-600 dark:text-slate-400">Rank</th>
                        <th className="px-4 py-2 font-medium text-slate-600 dark:text-slate-400">Title</th>
                        <th className="px-4 py-2 font-medium text-slate-600 dark:text-slate-400">Categories Granted</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      <tr><td className="px-4 py-2">1</td><td className="px-4 py-2">Junior Agent</td><td className="px-4 py-2 text-slate-600 dark:text-slate-400">Read-only across 6 categories</td></tr>
                      <tr><td className="px-4 py-2">2</td><td className="px-4 py-2">Specialist</td><td className="px-4 py-2 text-slate-600 dark:text-slate-400">Read/Create/Update on 7 categories</td></tr>
                      <tr><td className="px-4 py-2">3</td><td className="px-4 py-2">Senior Agent</td><td className="px-4 py-2 text-slate-600 dark:text-slate-400">+ Export, Approve on 4 categories</td></tr>
                      <tr><td className="px-4 py-2">4</td><td className="px-4 py-2">Dept. Manager</td><td className="px-4 py-2 text-slate-600 dark:text-slate-400">+ Administer on dept categories</td></tr>
                      <tr><td className="px-4 py-2">5</td><td className="px-4 py-2">AI Director</td><td className="px-4 py-2 text-slate-600 dark:text-slate-400">Full access (except self-permissions)</td></tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Danger Zone Tab */}
          {activeTab === 'danger' && (
            <div className="space-y-6 max-w-3xl">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Danger Zone</h2>
              <p className="text-slate-600 dark:text-slate-400">Irreversible actions. Use with extreme caution.</p>

              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-6">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-red-100 dark:bg-red-900/50 flex items-center justify-center flex-shrink-0">
                    <AlertTriangle className="w-6 h-6 text-red-600 dark:text-red-400" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-red-700 dark:text-red-400 mb-2">Emergency Stop</h3>
                    <p className="text-red-600 dark:text-red-500 mb-4">
                      Immediately pauses ALL AI employees. No tasks will be processed, no API calls made.
                      Use only for security incidents or runaway behavior.
                    </p>
                    {workspace.emergencyStop ? (
                      <button
                        onClick={handleResume}
                        className="px-4 py-2 rounded-lg bg-green-600 text-white font-semibold hover:bg-green-700 flex items-center gap-2"
                      >
                        <RotateCcw className="w-4 h-4" />
                        Resume Workforce
                      </button>
                    ) : (
                      <button
                        onClick={() => setShowEmergencyConfirm(true)}
                        className="px-4 py-2 rounded-lg bg-red-600 text-white font-semibold hover:bg-red-700 flex items-center gap-2"
                      >
                        <AlertTriangle className="w-4 h-4" />
                        Activate Emergency Stop
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-6">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-red-100 dark:bg-red-900/50 flex items-center justify-center flex-shrink-0">
                    <Trash2 className="w-6 h-6 text-red-600 dark:text-red-400" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-red-700 dark:text-red-400 mb-2">Delete Workspace</h3>
                    <p className="text-red-600 dark:text-red-500 mb-4">
                      Permanently deletes this workspace, all employees, tasks, approvals, audit logs, and knowledge base.
                      THIS CANNOT BE UNDONE.
                    </p>
                    <button
                      onClick={() => setShowDeleteConfirm(true)}
                      className="px-4 py-2 rounded-lg bg-red-700 text-white font-semibold hover:bg-red-800 flex items-center gap-2"
                    >
                      <Trash2 className="w-4 h-4" />
                      Delete Workspace Permanently
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Emergency Stop Confirm Modal */}
      {showEmergencyConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl max-w-md w-full p-6 text-center">
            <div className="w-16 h-16 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-8 h-8 text-red-600 dark:text-red-400" />
            </div>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">Activate Emergency Stop?</h3>
            <p className="text-slate-600 dark:text-slate-400 mb-6">
              This will immediately pause all AI employees. No tasks, no API calls, no autonomous actions.
              You must manually resume from Settings.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowEmergencyConfirm(false)}
                className="flex-1 px-4 py-2.5 rounded-lg text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                onClick={handleEmergencyStop}
                className="flex-1 px-4 py-2.5 rounded-lg text-white bg-red-600 hover:bg-red-700"
              >
                Yes, Stop Everything
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Workspace Confirm Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items_center justify_center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl max-w-md w-full p-6 text-center">
            <div className="w-16 h-16 rounded-full bg-red-100 dark:bg-red-900/30 flex items_center justify_center mx-auto mb-4">
              <Trash2 className="w-8 h-8 text-red-600 dark:text-red-400" />
            </div>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">Delete Workspace?</h3>
            <p className="text-slate-600 dark:text-slate-400 mb-2">
              Type <strong>"DELETE TAPNEXA"</strong> to confirm.
            </p>
            <input
              type="text"
              placeholder="DELETE TAPNEXA"
              className="w-full px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:border-transparent mb-4"
            />
            <div className="flex gap-3">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="flex-1 px-4 py-2.5 rounded-lg text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                className="flex-1 px-4 py-2.5 rounded-lg text-white bg-red-700 hover:bg-red-800 opacity-50 cursor-not-allowed"
                disabled
              >
                Delete Workspace
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function FormField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">{label}</label>
      {children}
    </div>
  );
}

function ToggleSetting({
  label,
  description,
  checked,
  onChange,
  disabled = false,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div className={`flex items-center justify-between p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 ${disabled ? 'opacity-60' : ''}`}>
      <div className="flex-1">
        <p className="font-medium text-slate-900 dark:text-white">{label}</p>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">{description}</p>
      </div>
      <button
        onClick={() => !disabled && onChange(!checked)}
        disabled={disabled}
        role="switch"
        aria-checked={checked}
        className={`relative w-12 h-7 rounded-full transition-colors flex items-center p-1 ${
          checked ? 'bg-brand-600' : 'bg-slate-300 dark:bg-slate-600'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
      >
        <span className={`w-5 h-5 rounded-full bg-white shadow-md transition-transform ${checked ? 'translate-x-5' : 'translate-x-0'}`} />
      </button>
    </div>
  );
}

function RateLimitField({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4 border border-slate-200 dark:border-slate-700">
      <p className="text-sm text-slate-600 dark:text-slate-400 mb-1">{label}</p>
      <p className="text-2xl font-bold text-slate-900 dark:text-white">{value}</p>
    </div>
  );
}

function IntegrationCard({
  name,
  description,
  status,
  icon,
}: {
  name: string;
  description: string;
  status: 'configured' | 'pending';
  icon: React.ReactNode;
}) {
  const statusConfig = {
    configured: { color: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400', label: 'Configured' },
    pending: { color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400', label: 'Not Configured' },
  };
  const cfg = statusConfig[status];

  return (
    <div className="flex items-center gap-4 p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
      <div className="w-12 h-12 rounded-xl bg-brand-100 dark:bg-brand-900/30 flex items-center justify-center text-brand-600 dark:text-brand-400">
        {icon}
      </div>
      <div className="flex-1">
        <p className="font-medium text-slate-900 dark:text-white">{name}</p>
        <p className="text-sm text-slate-600 dark:text-slate-400">{description}</p>
      </div>
      <span className={`px-3 py-1 rounded-full text-xs font-medium ${cfg.color}`}>{cfg.label}</span>
    </div>
  );
}

