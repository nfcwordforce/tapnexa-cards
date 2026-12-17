'use client';

export const dynamic = 'force-dynamic';

import { useState, useEffect, useMemo } from 'react';
import {
  Search,
  Filter,
  ChevronDown,
  Download,
  RefreshCw,
  Shield,
  User,
  Bot,
  Activity,
  AlertTriangle,
  Eye,
  MoreVertical,
  Loader2,
  XCircle,
} from 'lucide-react';
import { useWorkspace } from '@/lib/workspace-context';
import { getAuditLogs } from '@/lib/api';
import type { AuditLogEntry } from '@/types';

const actorIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  owner: User,
  ai_director: Bot,
  employee: Bot,
  system: Activity,
};

const actorColors: Record<string, string> = {
  owner: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
  ai_director: 'bg-brand-100 text-brand-700 dark:bg-brand-900/30 dark:text-brand-400',
  employee: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  system: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
};

const statusColors: Record<string, string> = {
  allowed: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  blocked: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  approved: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  rejected: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  escalated: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
};

const categoryIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  customers: Shield,
  calls: Activity,
  sales_leads: Shield,
  orders: Shield,
  inventory: Shield,
  marketing: Shield,
  team_management: Shield,
  approvals: Shield,
  business_settings: Shield,
  financial_info: Shield,
  security: AlertTriangle,
  governance: Activity,
  delegation: Activity,
};

export default function AuditLogPage() {
  const { workspaceId } = useWorkspace();
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterActor, setFilterActor] = useState<'all' | 'owner' | 'ai_director' | 'employee' | 'system'>('all');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'allowed' | 'blocked' | 'approved' | 'rejected' | 'escalated'>('all');
  const [dateRange, setDateRange] = useState<'all' | 'today' | 'week' | 'month'>('all');
  const [selectedLog, setSelectedLog] = useState<AuditLogEntry | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [totalCount, setTotalCount] = useState(0);
  const [offset, setOffset] = useState(0);
  const limit = 50;

  const categories = useMemo(() => {
    const cats = [...new Set(logs.map(l => l.category))];
    return cats.sort();
  }, [logs]);

  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      if (searchQuery && !log.action.toLowerCase().includes(searchQuery.toLowerCase()) &&
          !log.actorName.toLowerCase().includes(searchQuery.toLowerCase()) &&
          !log.details.toLowerCase().includes(searchQuery.toLowerCase()) &&
          !log.target.toLowerCase().includes(searchQuery.toLowerCase())) return false;
      if (filterActor !== 'all' && log.actorType !== filterActor) return false;
      if (filterCategory !== 'all' && log.category !== filterCategory) return false;
      if (filterStatus !== 'all' && log.status !== filterStatus) return false;
      if (dateRange !== 'all') {
        const logDate = new Date(log.timestamp);
        const now = new Date();
        if (dateRange === 'today' && logDate.toDateString() !== now.toDateString()) return false;
        if (dateRange === 'week' && (now.getTime() - logDate.getTime()) > 7 * 24 * 60 * 60 * 1000) return false;
        if (dateRange === 'month' && (now.getTime() - logDate.getTime()) > 30 * 24 * 60 * 60 * 1000) return false;
      }
      return true;
    });
  }, [logs, searchQuery, filterActor, filterCategory, filterStatus, dateRange]);

  const stats = useMemo(() => ({
    total: logs.length,
    allowed: logs.filter(l => l.status === 'allowed').length,
    blocked: logs.filter(l => l.status === 'blocked').length,
    approvals: logs.filter(l => l.status === 'approved' || l.status === 'rejected').length,
  }), [logs]);

  useEffect(() => {
    if (workspaceId) {
      loadLogs();
    }
  }, [workspaceId, offset]);

  const loadLogs = async () => {
    if (!workspaceId) return;
    try {
      setLoading(true);
      const { logs: data, total } = await getAuditLogs(workspaceId, {
        actorType: filterActor === 'all' ? undefined : filterActor,
        category: filterCategory === 'all' ? undefined : filterCategory,
        status: filterStatus === 'all' ? undefined : filterStatus,
        dateRange: dateRange === 'all' ? undefined : dateRange,
        limit,
        offset,
      });
      setLogs(data);
      setTotalCount(total);
    } catch (err: any) {
      setError(err.message || 'Failed to load audit logs');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-4 lg:p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Audit Log</h1>
          <p className="text-slate-600 dark:text-slate-400 mt-1">Complete record of all workforce actions, permission checks, and owner decisions</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={loadLogs}
            disabled={loading}
            className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh
          </button>
          <button className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2">
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard title="Total Events" value={stats.total} icon={Activity} color="brand" />
        <StatCard title="Allowed" value={stats.allowed} icon={Shield} color="green" />
        <StatCard title="Blocked" value={stats.blocked} icon={AlertTriangle} color="red" />
        <StatCard title="Approvals" value={stats.approvals} icon={Shield} color="purple" />
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search audit logs..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:border-transparent"
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Filter className="w-5 h-5 text-slate-400" />
          <select
            value={filterActor}
            onChange={(e) => { setFilterActor(e.target.value as typeof filterActor); setOffset(0); }}
            className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:border-transparent"
          >
            <option value="all">All Actors</option>
            <option value="owner">Owner</option>
            <option value="ai_director">AI Director</option>
            <option value="employee">Employee</option>
            <option value="system">System</option>
          </select>
          <select
            value={filterCategory}
            onChange={(e) => { setFilterCategory(e.target.value); setOffset(0); }}
            className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:border-transparent min-w-[180px]"
          >
            <option value="all">All Categories</option>
            {categories.map(cat => (
              <option key={cat} value={cat}>{cat.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}</option>
            ))}
          </select>
          <select
            value={filterStatus}
            onChange={(e) => { setFilterStatus(e.target.value as typeof filterStatus); setOffset(0); }}
            className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:border-transparent"
          >
            <option value="all">All Statuses</option>
            <option value="allowed">Allowed</option>
            <option value="blocked">Blocked</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="escalated">Escalated</option>
          </select>
          <select
            value={dateRange}
            onChange={(e) => { setDateRange(e.target.value as typeof dateRange); setOffset(0); }}
            className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:border-transparent"
          >
            <option value="all">All Time</option>
            <option value="today">Today</option>
            <option value="week">This Week</option>
            <option value="month">This Month</option>
          </select>
        </div>
      </div>

      {/* Log Table */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1200px]">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50">
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider w-36">Timestamp</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider w-28">Actor</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider w-24">Action</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider w-28">Category</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider w-32">Target</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider w-20">Status</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">Details</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider w-16"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center">
                    <Loader2 className="w-8 h-8 animate-spin text-brand-600 mx-auto" />
                  </td>
                </tr>
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-slate-500 dark:text-slate-400">
                    No audit logs match your filters
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => {
                  const ActorIcon = actorIcons[log.actorType];
                  const CategoryIcon = categoryIcons[log.category] || Shield;
                  return (
                    <tr key={log.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50 cursor-pointer" onClick={() => setSelectedLog(log)}>
                      <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400 font-mono whitespace-nowrap">
                        {new Date(log.timestamp).toLocaleString()}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${actorColors[log.actorType]}`}>
                            <ActorIcon className="w-3 h-3 inline mr-1" />
                            {log.actorType.charAt(0).toUpperCase() + log.actorType.slice(1).replace('_', ' ')}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm font-medium text-slate-900 dark:text-white">
                        {log.action.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <CategoryIcon className="w-3.5 h-3.5 text-slate-400" />
                          <span className="text-xs text-slate-600 dark:text-slate-400 capitalize">
                            {log.category.replace('_', ' ')}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm font-mono text-slate-700 dark:text-slate-300 truncate max-w-[120px]">
                        {log.target}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[log.status]}`}>
                          {log.status.charAt(0).toUpperCase() + log.status.slice(1)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400 truncate max-w-[300px]">
                        {log.details}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={(e) => { e.stopPropagation(); setSelectedLog(log); }}
                          className="p-1 rounded text-slate-400 hover:text-brand-600 dark:hover:text-brand-400"
                          title="View details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Showing {filteredLogs.length} of {totalCount} events
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setOffset(Math.max(0, offset - limit))}
              disabled={offset === 0}
              className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50"
            >
              Previous
            </button>
            <button
              onClick={() => setOffset(offset + limit)}
              disabled={offset + limit >= totalCount}
              className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Detail Modal */}
      {selectedLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl max-w-3xl w-full max-h-[80vh] overflow-y-auto">
            <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-xl font-semibold text-slate-900 dark:text-white">Audit Log Details</h2>
              <button onClick={() => setSelectedLog(null)} className="p-2 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800">
                <XCircle className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <DetailField label="Log ID" value={selectedLog.id} />
                <DetailField label="Timestamp" value={new Date(selectedLog.timestamp).toLocaleString()} />
                <DetailField label="Actor Type" value={selectedLog.actorType.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())} />
                <DetailField label="Actor" value={selectedLog.actorName} />
                <DetailField label="Action" value={selectedLog.action.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())} />
                <DetailField label="Category" value={selectedLog.category.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())} />
                <DetailField label="Target" value={selectedLog.target} />
                <DetailField label="Status" value={selectedLog.status.charAt(0).toUpperCase() + selectedLog.status.slice(1)} />
              </div>

              <div>
                <h4 className="font-medium text-slate-900 dark:text-white mb-3">Details</h4>
                <p className="text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/50 p-4 rounded-lg">{selectedLog.details}</p>
              </div>

              {selectedLog.ipAddress && (
                <div>
                  <h4 className="font-medium text-slate-900 dark:text-white mb-3">Network</h4>
                  <p className="text-slate-600 dark:text-slate-400 font-mono bg-slate-50 dark:bg-slate-800/50 p-4 rounded-lg">{selectedLog.ipAddress}</p>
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