'use client';

export const dynamic = 'force-dynamic';

import { useState, useEffect } from 'react';
import {
  CheckCircle,
  XCircle,
  Clock,
  AlertTriangle,
  FileText,
  CreditCard,
  Megaphone,
  Settings,
  Shield,
  Eye,
  MoreVertical,
  Filter,
  Search,
  ChevronDown,
  RefreshCw,
  Loader2,
} from 'lucide-react';
import { useWorkspace } from '@/lib/workspace-context';
import { getApprovals, decideApproval } from '@/lib/api';
import type { ApprovalRequest, ApprovalImpact, Department, PermissionCategory, PermissionAction } from '@/types';

const impactColors: Record<ApprovalImpact, string> = {
  low: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  medium: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  high: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
  critical: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
};

const statusColors: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  approved: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  rejected: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
};

const statusIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  pending: Clock,
  approved: CheckCircle,
  rejected: XCircle,
};

const categoryIcons: Record<PermissionCategory, React.ComponentType<{ className?: string }>> = {
  customers: FileText,
  calls: Settings,
  sales_leads: Megaphone,
  orders: CreditCard,
  inventory: Shield,
  marketing: Megaphone,
  team_management: Settings,
  approvals: Shield,
  business_settings: Settings,
  financial_info: CreditCard,
};

function ApprovalRow({
  approval,
  onApprove,
  onReject,
  onView,
}: {
  approval: ApprovalRequest;
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
  onView: (approval: ApprovalRequest) => void;
}) {
  const StatusIcon = statusIcons[approval.status];
  const CategoryIcon = categoryIcons[approval.category];
  const ImpactBadge = approval.expectedImpact;

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 hover:border-brand-300 dark:hover:border-brand-700 transition-colors group">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 flex-wrap mb-2">
            <div className="w-10 h-10 rounded-lg bg-brand-100 dark:bg-brand-900/30 flex items-center justify-center">
              <CategoryIcon className="w-5 h-5 text-brand-600 dark:text-brand-400" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-slate-900 dark:text-white truncate">{approval.title}</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 truncate">{approval.reason}</p>
            </div>
            <div className="flex items-center gap-2">
              <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${statusColors[approval.status]}`}>
                <StatusIcon className="w-3 h-3 inline mr-1" />
                {approval.status.charAt(0).toUpperCase() + approval.status.slice(1)}
              </span>
              <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${impactColors[ImpactBadge]}`}>
                {ImpactBadge.charAt(0).toUpperCase() + ImpactBadge.slice(1)} Impact
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
            <div>
              <p className="text-slate-500 dark:text-slate-400">Requested by</p>
              <p className="font-medium text-slate-900 dark:text-white">{approval.employeeName}</p>
            </div>
            <div>
              <p className="text-slate-500 dark:text-slate-400">Department</p>
              <p className="font-medium text-slate-900 dark:text-white capitalize">{approval.department.replace('_', ' ')}</p>
            </div>
            <div>
              <p className="text-slate-500 dark:text-slate-400">Category / Action</p>
              <p className="font-medium text-slate-900 dark:text-white capitalize">{approval.category.replace('_', ' ')} / {approval.action.replace('_', ' ')}</p>
            </div>
            <div>
              <p className="text-slate-500 dark:text-slate-400">Requested</p>
              <p className="font-medium text-slate-900 dark:text-white">{new Date(approval.createdAt).toLocaleString()}</p>
            </div>
          </div>

          {approval.metadata && (
            <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800">
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">Details</p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                {Object.entries(approval.metadata).map(([key, value]) => (
                  <div key={key} className="bg-slate-50 dark:bg-slate-800/50 rounded-lg p-2">
                    <p className="text-slate-400 dark:text-slate-500">{key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}</p>
                    <p className="font-medium text-slate-900 dark:text-white">{String(value)}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {approval.reviewedAt && (
            <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 text-sm text-slate-600 dark:text-slate-400">
              <p>Reviewed by <span className="font-medium text-slate-900 dark:text-white">{approval.reviewedBy}</span> at {new Date(approval.reviewedAt!).toLocaleString()}</p>
              {approval.reviewNotes && <p className="mt-1">Notes: <span className="font-medium">{approval.reviewNotes}</span></p>}
            </div>
          )}
        </div>

        <div className="flex flex-col items-end gap-2 shrink-0">
          {approval.status === 'pending' && (
            <div className="flex gap-2">
              <button
                onClick={() => onApprove(approval.id)}
                className="px-4 py-2 rounded-lg bg-green-600 text-white font-medium hover:bg-green-700 transition-colors flex items-center gap-2"
              >
                <CheckCircle className="w-4 h-4" />
                Approve
              </button>
              <button
                onClick={() => onReject(approval.id)}
                className="px-4 py-2 rounded-lg bg-red-600 text-white font-medium hover:bg-red-700 transition-colors flex items-center gap-2"
              >
                <XCircle className="w-4 h-4" />
                Reject
              </button>
            </div>
          )}
          <button
            onClick={() => onView(approval)}
            className="px-3 py-2 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title="View details"
          >
            <Eye className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ApprovalsPage() {
  const { workspaceId } = useWorkspace();
  const [approvals, setApprovals] = useState<ApprovalRequest[]>([]);
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedApproval, setSelectedApproval] = useState<ApprovalRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (workspaceId) {
      loadApprovals();
    }
  }, [workspaceId]);

  const loadApprovals = async () => {
    if (!workspaceId) return;
    try {
      setLoading(true);
      const { approvals: data } = await getApprovals(workspaceId);
      setApprovals(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load approvals');
    } finally {
      setLoading(false);
    }
  };

  const filteredApprovals = approvals.filter((a) => {
    if (filterStatus !== 'all' && a.status !== filterStatus) return false;
    if (searchQuery && !a.title.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !a.employeeName.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !a.reason.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  const pendingCount = approvals.filter(a => a.status === 'pending').length;
  const approvedCount = approvals.filter(a => a.status === 'approved').length;
  const rejectedCount = approvals.filter(a => a.status === 'rejected').length;

  const handleApprove = async (id: string) => {
    try {
      await decideApproval(id, 'approve');
      setApprovals(prev => prev.map(a => a.id === id ? { ...a, status: 'approved' as const, reviewedAt: new Date().toISOString(), reviewedBy: 'Owner' } : a));
    } catch (err: any) {
      alert(err.message || 'Failed to approve');
    }
  };

  const handleReject = async (id: string) => {
    try {
      await decideApproval(id, 'reject');
      setApprovals(prev => prev.map(a => a.id === id ? { ...a, status: 'rejected' as const, reviewedAt: new Date().toISOString(), reviewedBy: 'Owner' } : a));
    } catch (err: any) {
      alert(err.message || 'Failed to reject');
    }
  };

  const handleView = (approval: ApprovalRequest) => {
    setSelectedApproval(approval);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-4 lg:p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Approvals Queue</h1>
          <p className="text-slate-600 dark:text-slate-400 mt-1">Review and decide on sensitive actions requested by your AI workforce</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={loadApprovals}
            disabled={loading}
            className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <StatCard title="Pending" value={pendingCount} icon={Clock} color="amber" />
        <StatCard title="Approved" value={approvedCount} icon={CheckCircle} color="green" />
        <StatCard title="Rejected" value={rejectedCount} icon={XCircle} color="red" />
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search approvals..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:border-transparent"
          />
        </div>
        <div className="flex items-center gap-3">
          <Filter className="w-5 h-5 text-slate-400" />
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as typeof filterStatus)}
            className="px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:border-transparent"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </div>

      {/* Approvals List */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            {filteredApprovals.length} approval{filteredApprovals.length !== 1 ? 's' : ''} found
          </h2>
        </div>
        <div className="divide-y divide-slate-200 dark:divide-slate-800">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-brand-600" />
            </div>
          ) : filteredApprovals.length === 0 ? (
            <div className="p-12 text-center">
              <AlertTriangle className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-4" />
              <p className="text-slate-600 dark:text-slate-400">No approvals match your filters</p>
            </div>
          ) : (
            filteredApprovals.map((approval) => (
              <ApprovalRow
                key={approval.id}
                approval={approval}
                onApprove={handleApprove}
                onReject={handleReject}
                onView={handleView}
              />
            ))
          )}
        </div>
      </div>

      {/* Detail Modal */}
      {selectedApproval && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl max-w-3xl w-full max-h-[80vh] overflow-y-auto">
            <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-xl font-semibold text-slate-900 dark:text-white">Approval Details</h2>
              <button onClick={() => setSelectedApproval(null)} className="p-2 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800">
                <XCircle className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">{selectedApproval.title}</h3>
                <p className="text-slate-600 dark:text-slate-400">{selectedApproval.reason}</p>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <DetailField label="ID" value={selectedApproval.id} />
                <DetailField label="Status" value={selectedApproval.status.charAt(0).toUpperCase() + selectedApproval.status.slice(1)} />
                <DetailField label="Impact" value={selectedApproval.expectedImpact.charAt(0).toUpperCase() + selectedApproval.expectedImpact.slice(1)} />
                <DetailField label="Requested" value={new Date(selectedApproval.createdAt).toLocaleString()} />
                <DetailField label="Employee" value={selectedApproval.employeeName} />
                <DetailField label="Department" value={selectedApproval.department.replace('_', ' ')} />
                <DetailField label="Category" value={selectedApproval.category.replace('_', ' ')} />
                <DetailField label="Action" value={selectedApproval.action.replace('_', ' ')} />
              </div>
              {selectedApproval.metadata && (
                <div>
                  <h4 className="font-medium text-slate-900 dark:text-white mb-3">Metadata</h4>
                  <div className="grid grid-cols-2 gap-3">
                    {Object.entries(selectedApproval.metadata).map(([key, value]) => (
                      <div key={key} className="bg-slate-50 dark:bg-slate-800/50 rounded-lg p-3">
                        <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">{key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}</p>
                        <p className="font-medium text-slate-900 dark:text-white">{String(value)}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {selectedApproval.status === 'pending' && (
                <div className="flex gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                  <button
                    onClick={() => { handleApprove(selectedApproval.id); setSelectedApproval(null); }}
                    className="flex-1 px-4 py-3 rounded-lg bg-green-600 text-white font-semibold hover:bg-green-700 transition-colors flex items-center justify-center gap-2"
                  >
                    <CheckCircle className="w-5 h-5" />
                    Approve
                  </button>
                  <button
                    onClick={() => { handleReject(selectedApproval.id); setSelectedApproval(null); }}
                    className="flex-1 px-4 py-3 rounded-lg bg-red-600 text-white font-semibold hover:bg-red-700 transition-colors flex items-center justify-center gap-2"
                  >
                    <XCircle className="w-5 h-5" />
                    Reject
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ title, value, icon: Icon, color }: { title: string; value: number; icon: React.ComponentType<{ className?: string }>; color: string }) {
  const colors: Record<string, string> = {
    brand: 'bg-brand-100 text-brand-600 dark:bg-brand-900/30 dark:text-brand-400',
    green: 'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400',
    amber: 'bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400',
    red: 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400',
    purple: 'bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400',
  };

  return (
    <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-slate-600 dark:text-slate-400">{title}</p>
          <p className="text-3xl font-bold text-slate-900 dark:text-white mt-1">{value}</p>
        </div>
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${colors[color]}`}>
          <Icon className="w-6 h-6" />
        </div>
      </div>
    </div>
  );
}

function DetailField({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-slate-50 dark:bg-slate-800/50 rounded-lg p-3">
      <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">{label}</p>
      <p className="font-medium text-slate-900 dark:text-white">{value}</p>
    </div>
  );
}