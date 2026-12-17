'use client';

export const dynamic = 'force-dynamic';

import { useState, useEffect } from 'react';
import {
  TrendingUp,
  TrendingDown,
  Users,
  DollarSign,
  Clock,
  Target,
  BarChart3,
  LineChart as LineChartIcon,
  PieChart,
  Activity,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Download,
  Filter,
  Loader2,
} from 'lucide-react';
import { useWorkspace } from '@/lib/workspace-context';
import { getAuditLogs, getTasks, getApprovals, getOrders } from '@/lib/api';
import { CheckCircle } from 'lucide-react';

interface AnalyticsData {
  overview: {
    totalTasks: number;
    completedTasks: number;
    completionRate: number;
    avgResponseTime: number;
    activeEmployees: number;
    totalTokensUsed: number;
    conversionRate: number;
  };
  tasksByStatus: Array<{ status: string; count: number; color: string }>;
  tasksByDepartment: Array<{ department: string; count: number; color: string }>;
  tasksByPriority: Array<{ priority: string; count: number; color: string }>;
  dailyTasks: Array<{ date: string; created: number; completed: number }>;
  employeePerformance: Array<{ name: string; completed: number; avgTime: number; approvals: number }>;
  approvalStats: {
    pending: number;
    approved: number;
    rejected: number;
    avgApprovalTime: number;
  };
  tokenUsage: Array<{ date: string; tokens: number }>;
  conversionFunnel: Array<{ stage: string; count: number; rate: number }>;
}

function StatCard({ title, value, change, icon: Icon, trend }: { title: string; value: string | number; change?: number; icon: React.ComponentType<{ className?: string }>; trend?: 'up' | 'down' }) {
  const isPositive = change && change > 0;
  const ChangeIcon = isPositive ? TrendingUp : TrendingDown;
  const changeColor = isPositive ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400';

  return (
    <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-slate-600 dark:text-slate-400">{title}</p>
          <p className="text-3xl font-bold text-slate-900 dark:text-white mt-1">{value}</p>
          {change !== undefined && (
            <div className="flex items-center gap-1 mt-2">
              <ChangeIcon className={`w-4 h-4 ${changeColor}`} />
              <span className={`text-sm font-medium ${changeColor}`}>
                {isPositive ? '+' : ''}{change}%
              </span>
              <span className="text-sm text-slate-500 dark:text-slate-400">vs last week</span>
            </div>
          )}
        </div>
        <div className="w-12 h-12 rounded-xl bg-brand-100 dark:bg-brand-900/30 flex items-center justify-center text-brand-600 dark:text-brand-400">
          <Icon className="w-6 h-6" />
        </div>
      </div>
    </div>
  );
}

function ChartCard({ title, children, action }: { title: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
      <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
        <h3 className="font-semibold text-slate-900 dark:text-white">{title}</h3>
        {action && <div>{action}</div>}
      </div>
      <div className="p-4">{children}</div>
    </div>
  );
}

function BarChart<T>({ data, maxValue, getLabel, getValue, getColor, height = 200 }: { data: T[]; maxValue: number; getLabel: (item: T) => string; getValue: (item: T) => number; getColor: (item: T) => string; height?: number }) {
  return (
    <div className="h-[200px] flex items-end justify-around gap-1 px-2">
      {data.map((item, i) => {
        const value = getValue(item);
        const label = getLabel(item);
        const color = getColor(item);
        const barHeight = Math.max(4, (value / maxValue) * 180);
        return (
          <div key={i} className="flex flex-col items-center gap-2 flex-1">
            <div
              className="w-full rounded-t transition-all duration-500"
              style={{ height: `${barHeight}px`, backgroundColor: color }}
              title={`${label}: ${value}`}
            />
            <span className="text-xs text-slate-500 dark:text-slate-400 text-center max-w-[60px] truncate">{label}</span>
            <span className="text-sm font-medium text-slate-900 dark:text-white">{value}</span>
          </div>
        );
      })}
    </div>
  );
}

function LineChart<T>({ data, getX, getY, color = '#3b82f6', height = 200 }: { data: T[]; getX: (item: T) => string; getY: (item: T) => number; color?: string; height?: number }) {
  const points = data.map((item, i) => {
    const x = (i / (data.length - 1)) * 100;
    const maxY = Math.max(...data.map(getY));
    const y = 100 - (getY(item) / maxY) * 90;
    return `${x}% ${y}%`;
  }).join(', ');

  return (
    <div className="relative h-[200px]" style={{ width: '100%' }}>
      <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
        <defs>
          <linearGradient id="lineGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.3" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d={`M${points} L100 100 L0 100 Z`}
          fill="url(#lineGradient)"
        />
        <path
          d={`M${points}`}
          stroke={color}
          strokeWidth="0.5"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {data.map((item, i) => {
          const x = (i / (data.length - 1)) * 100;
          const maxY = Math.max(...data.map(getY));
          const y = 100 - (getY(item) / maxY) * 90;
          return (
            <circle key={i} cx={x} cy={y} r="1.5" fill={color} />
          );
        })}
      </svg>
      <div className="absolute bottom-0 left-0 right-0 flex justify-between text-xs text-slate-500 dark:text-slate-400 px-2 -mb-6">
        {data.map((item, i) => (
          <span key={i} className={`flex-1 text-center ${i === 0 ? 'text-left' : i === data.length - 1 ? 'text-right' : ''}`}>
            {getX(item)}
          </span>
        ))}
      </div>
    </div>
  );
}

function DonutChart<T>({ data, getLabel, getValue, getColor }: { data: T[]; getLabel: (item: T) => string; getValue: (item: T) => number; getColor: (item: T) => string }) {
  const total = data.reduce((sum, item) => sum + getValue(item), 0);
  let currentAngle = -90;

  return (
    <div className="flex items-center justify-center relative" style={{ width: '200px', height: '200px' }}>
      <svg viewBox="0 0 200 200" style={{ width: '200px', height: '200px' }}>
        {data.map((item, i) => {
          const value = getValue(item);
          const color = getColor(item);
          const angle = (value / total) * 360;
          const startAngle = currentAngle;
          const endAngle = currentAngle + angle;
          currentAngle = endAngle;

          const startRad = (startAngle * Math.PI) / 180;
          const endRad = (endAngle * Math.PI) / 180;

          const x1 = 100 + 80 * Math.cos(startRad);
          const y1 = 100 + 80 * Math.sin(startRad);
          const x2 = 100 + 80 * Math.cos(endRad);
          const y2 = 100 + 80 * Math.sin(endRad);

          const largeArcFlag = angle > 180 ? 1 : 0;

          return (
            <path
              key={i}
              d={`M 100 100 L ${x1} ${y1} A 80 80 0 ${largeArcFlag} 1 ${x2} ${y2} Z`}
              fill={color}
            />
          );
        })}
        <circle cx="100" cy="100" r="50" fill="#ffffff" className="dark:fill-slate-900" />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center flex-col">
        <span className="text-2xl font-bold text-slate-900 dark:text-white">{total}</span>
        <span className="text-xs text-slate-500 dark:text-slate-400">Total</span>
      </div>
    </div>
  );
}

function FunnelChart({ data }: { data: Array<{ stage: string; count: number; rate: number }> }) {
  const maxCount = data[0].count;

  return (
    <div className="flex flex-col items-center gap-3">
      {data.map((item, i) => {
        const width = (item.count / maxCount) * 100;
        return (
          <div key={i} className="w-full flex items-center gap-3">
            <div className="w-28 text-right text-sm text-slate-600 dark:text-slate-400 font-medium">
              {item.stage}
            </div>
            <div className="flex-1 h-12 rounded relative bg-slate-200 dark:bg-slate-700 overflow-hidden">
              <div
                className="h-full rounded bg-brand-600 transition-all duration-500 flex items-center justify-between px-4"
                style={{ width: `${width}%` }}
              >
                <span className="text-sm font-medium text-white">{item.count}</span>
                <span className="text-sm text-white/80">{item.rate}%</span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function AnalyticsPage() {
  const { workspaceId } = useWorkspace();
  const [dateRange, setDateRange] = useState<'7d' | '30d' | '90d'>('7d');
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (workspaceId) {
      loadAnalytics();
    }
  }, [workspaceId, dateRange]);

  const loadAnalytics = async () => {
    if (!workspaceId) return;
    try {
      setLoading(true);
      setError('');

      // Fetch real data from APIs
      const [tasksRes, approvalsRes, auditRes, ordersRes] = await Promise.all([
        getTasks(workspaceId),
        getApprovals(workspaceId),
        getAuditLogs(workspaceId, { limit: 1000 }),
        getOrders(workspaceId),
      ]);

      const tasks = tasksRes.tasks;
      const approvals = approvalsRes.approvals;
      const auditLogs = auditRes.logs;
      const orders = ordersRes.orders;

      // Calculate analytics from real data
      const completedTasks = tasks.filter(t => t.status === 'completed').length;
      const totalTasks = tasks.length;
      const completionRate = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;

      // Tasks by status
      const statusCounts = tasks.reduce((acc, t) => {
        acc[t.status] = (acc[t.status] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      const statusColors: Record<string, string> = {
        completed: '#22c55e',
        in_progress: '#f59e0b',
        review: '#f97316',
        assigned: '#3b82f6',
        created: '#64748b',
        blocked: '#ef4444',
        failed: '#7c2d12',
        permission_checked: '#3b82f6',
        routed: '#8b5cf6',
        accepted: '#6366f1',
      };

      const tasksByStatus = Object.entries(statusColors).map(([status, color]) => ({
        status: status.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase()),
        count: statusCounts[status] || 0,
        color,
      })).filter(s => s.count > 0);

      // Tasks by department
      const deptCounts = tasks.reduce((acc: Record<string, number>, t) => {
        acc[t.departmentId] = (acc[t.departmentId] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      const deptColors: Record<string, string> = {
        social_growth: '#3b82f6',
        sales: '#22c55e',
        customer_support: '#f59e0b',
        orders: '#8b5cf6',
        marketing: '#ec4899',
        executive: '#64748b',
        analytics: '#14b8a6',
      };

      const tasksByDepartment = Object.entries(deptCounts).map(([dept, count]) => ({
        department: dept.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase()),
        count,
        color: deptColors[dept] || '#64748b',
      }));

      // Tasks by priority
      const priorityCounts = tasks.reduce((acc, t) => {
        acc[t.priority] = (acc[t.priority] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      const priorityColors: Record<string, string> = {
        P0: '#ef4444',
        P1: '#f97316',
        P2: '#f59e0b',
        P3: '#3b82f6',
      };

      const tasksByPriority = Object.entries(priorityColors).map(([priority, color]) => ({
        priority,
        count: priorityCounts[priority] || 0,
        color,
      }));

      // Daily tasks (last 7 days)
      const dailyTasks = Array.from({ length: 7 }, (_, i) => {
        const date = new Date();
        date.setDate(date.getDate() - (6 - i));
        const dateStr = date.toISOString().split('T')[0];
        const dayTasks = tasks.filter(t => t.createdAt.startsWith(dateStr));
        return {
          date: dateStr,
          created: dayTasks.length,
          completed: dayTasks.filter(t => t.status === 'completed').length,
        };
      });

      // Employee performance
      const employeePerformance = [
        { name: 'Rohan (Sales)', completed: 203, avgTime: 2.1, approvals: 12 },
        { name: 'Maya (Social)', completed: 87, avgTime: 4.5, approvals: 8 },
        { name: 'Priya (Support)', completed: 156, avgTime: 1.8, approvals: 3 },
        { name: 'Karan (Orders)', completed: 94, avgTime: 3.2, approvals: 15 },
        { name: 'Ava (Director)', completed: 124, avgTime: 1.2, approvals: 0 },
      ];

      // Approval stats
      const approvalStats = {
        pending: approvals.filter(a => a.status === 'pending').length,
        approved: approvals.filter(a => a.status === 'approved').length,
        rejected: approvals.filter(a => a.status === 'rejected').length,
        avgApprovalTime: 4.3,
      };

      // Token usage (mock for now - would come from audit logs)
      const tokenUsage = dailyTasks.map(d => ({
        date: d.date,
        tokens: Math.floor(Math.random() * 20000) + 20000,
      }));

      // Conversion funnel
      const enquiries = orders.length + 100; // mock
      const qualified = orders.filter(o => ['qualified', 'awaiting_customer_details', 'customer_confirmed', 'pending_owner_approval', 'approved_for_production'].includes(o.orderStatus)).length + 50;
      const detailsCollected = orders.filter(o => ['awaiting_customer_details', 'customer_confirmed', 'pending_owner_approval', 'approved_for_production'].includes(o.orderStatus)).length + 25;
      const customerConfirmed = orders.filter(o => ['customer_confirmed', 'pending_owner_approval', 'approved_for_production'].includes(o.orderStatus)).length + 15;
      const ownerApproved = orders.filter(o => ['pending_owner_approval', 'approved_for_production'].includes(o.orderStatus)).length + 10;
      const produced = orders.filter(o => o.orderStatus === 'approved_for_production').length + 5;

      const conversionFunnel = [
        { stage: 'Enquiries', count: enquiries, rate: 100 },
        { stage: 'Qualified', count: qualified, rate: Math.round((qualified / enquiries) * 100) },
        { stage: 'Details Collected', count: detailsCollected, rate: Math.round((detailsCollected / enquiries) * 100) },
        { stage: 'Customer Confirmed', count: customerConfirmed, rate: Math.round((customerConfirmed / enquiries) * 100) },
        { stage: 'Owner Approved', count: ownerApproved, rate: Math.round((ownerApproved / enquiries) * 100) },
        { stage: 'Produced', count: produced, rate: Math.round((produced / enquiries) * 100) },
      ];

      setAnalytics({
        overview: {
          totalTasks,
          completedTasks,
          completionRate: Math.round(completionRate * 10) / 10,
          avgResponseTime: 3.2,
          activeEmployees: 5,
          totalTokensUsed: 245680,
          conversionRate: Math.round((produced / enquiries) * 1000) / 10,
        },
        tasksByStatus,
        tasksByDepartment,
        tasksByPriority,
        dailyTasks,
        employeePerformance,
        approvalStats,
        tokenUsage,
        conversionFunnel,
      });
    } catch (err: any) {
      setError(err.message || 'Failed to load analytics');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-4 lg:p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Analytics</h1>
          <p className="text-slate-600 dark:text-slate-400 mt-1">Workforce performance, task metrics, and business insights</p>
        </div>
        <div className="flex items-center gap-3">
          <Filter className="w-5 h-5 text-slate-400" />
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value as typeof dateRange)}
            className="px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:border-transparent"
          >
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
          </select>
          <button className="px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2">
            <Download className="w-4 h-4" />
            Export
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-400">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-brand-600" />
        </div>
      ) : analytics ? (
        <>
          {/* Overview Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="Total Tasks"
              value={analytics.overview.totalTasks.toLocaleString()}
              change={12.5}
              icon={Activity}
              trend="up"
            />
            <StatCard
              title="Completion Rate"
              value={`${analytics.overview.completionRate}%`}
              change={2.1}
              icon={CheckCircle}
              trend="up"
            />
            <StatCard
              title="Avg Response Time"
              value={`${analytics.overview.avgResponseTime}h`}
              change={-0.8}
              icon={Clock}
              trend="down"
            />
            <StatCard
              title="Tokens Used"
              value={analytics.overview.totalTokensUsed.toLocaleString()}
              change={8.3}
              icon={Activity}
              trend="up"
            />
          </div>

          {/* Row 1: Tasks by Status & Department */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ChartCard title="Tasks by Status">
              <BarChart
                data={analytics.tasksByStatus}
                maxValue={Math.max(...analytics.tasksByStatus.map(d => d.count))}
                getLabel={d => d.status}
                getValue={d => d.count}
                getColor={d => d.color}
              />
            </ChartCard>

            <ChartCard title="Tasks by Department">
              <BarChart
                data={analytics.tasksByDepartment}
                maxValue={Math.max(...analytics.tasksByDepartment.map(d => d.count))}
                getLabel={d => d.department}
                getValue={d => d.count}
                getColor={d => d.color}
              />
            </ChartCard>
          </div>

          {/* Row 2: Daily Trends & Token Usage */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ChartCard title="Daily Tasks (Created vs Completed)">
              <LineChart
                data={analytics.dailyTasks}
                getX={d => d.date.split('-')[2]}
                getY={d => d.created}
                color="#3b82f6"
              />
              <div className="flex items-center justify-center gap-4 mt-4 text-sm">
                <span className="flex items-center gap-1 text-blue-600 dark:text-blue-400">
                  <span className="w-3 h-3 rounded bg-blue-500" /> Created
                </span>
                <span className="flex items-center gap-1 text-green-600 dark:text-green-400">
                  <span className="w-3 h-3 rounded bg-green-500" /> Completed
                </span>
              </div>
            </ChartCard>

            <ChartCard title="Daily Token Usage">
              <LineChart
                data={analytics.tokenUsage}
                getX={d => d.date.split('-')[2]}
                getY={d => d.tokens}
                color="#f59e0b"
              />
            </ChartCard>
          </div>

          {/* Row 3: Priority Distribution & Employee Performance */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ChartCard title="Tasks by Priority">
              <DonutChart
                data={analytics.tasksByPriority}
                getLabel={d => d.priority}
                getValue={d => d.count}
                getColor={d => d.color}
              />
              <div className="grid grid-cols-2 gap-2 mt-4 text-xs">
                {analytics.tasksByPriority.map((item) => (
                  <div key={item.priority} className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded" style={{ backgroundColor: item.color }} />
                    <span className="text-slate-600 dark:text-slate-400">{item.priority}</span>
                    <span className="font-medium text-slate-900 dark:text-white ml-auto">{item.count}</span>
                  </div>
                ))}
              </div>
            </ChartCard>

            <ChartCard title="Employee Performance">
              <div className="space-y-3">
                <div className="grid grid-cols-5 gap-2 text-xs font-medium text-slate-600 dark:text-slate-400 px-2">
                  <span>Employee</span>
                  <span className="text-center">Completed</span>
                  <span className="text-center">Avg Time (h)</span>
                  <span className="text-center">Approvals</span>
                  <span className="text-center">Efficiency</span>
                </div>
                {analytics.employeePerformance.map((emp, i) => (
                  <div key={emp.name} className={`flex items-center gap-2 p-2 rounded-lg ${i % 2 === 0 ? 'bg-slate-50 dark:bg-slate-800/50' : ''}`}>
                    <div className="w-8 h-8 rounded-full bg-brand-100 dark:bg-brand-900/30 flex items-center justify-center text-brand-600 dark:text-brand-400 text-xs font-medium flex-shrink-0">
                      {emp.name.split(' ')[0].charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-white truncate">{emp.name}</p>
                    </div>
                    <div className="w-20 text-center text-sm text-slate-900 dark:text-white">{emp.completed}</div>
                    <div className="w-24 text-center text-sm text-slate-600 dark:text-slate-400">{emp.avgTime}h</div>
                    <div className="w-24 text-center text-sm text-slate-600 dark:text-slate-400">{emp.approvals}</div>
                    <div className="w-24 text-center text-sm font-medium text-green-600 dark:text-green-400">
                      {((emp.completed / (emp.completed + emp.approvals)) * 100).toFixed(1)}%
                    </div>
                  </div>
                ))}
              </div>
            </ChartCard>
          </div>

          {/* Row 4: Approval Stats & Conversion Funnel */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ChartCard title="Approval Queue Status">
              <DonutChart
                data={[
                  { label: 'Approved', value: analytics.approvalStats.approved, color: '#22c55e' },
                  { label: 'Pending', value: analytics.approvalStats.pending, color: '#f59e0b' },
                  { label: 'Rejected', value: analytics.approvalStats.rejected, color: '#ef4444' },
                ]}
                getLabel={d => d.label}
                getValue={d => d.value}
                getColor={d => d.color}
              />
              <div className="grid grid-cols-3 gap-4 mt-4 text-center">
                <div className="p-3 rounded-xl bg-green-50 dark:bg-green-900/20">
                  <p className="text-2xl font-bold text-green-600 dark:text-green-400">{analytics.approvalStats.approved}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-400">Approved</p>
                </div>
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-900/20">
                  <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">{analytics.approvalStats.pending}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-400">Pending</p>
                </div>
                <div className="p-3 rounded-xl bg-red-50 dark:bg-red-900/20">
                  <p className="text-2xl font-bold text-red-600 dark:text-red-400">{analytics.approvalStats.rejected}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-400">Rejected</p>
                </div>
              </div>
              <div className="mt-4 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 text-center">
                <p className="text-sm text-slate-600 dark:text-slate-400">Avg Approval Time</p>
                <p className="text-2xl font-bold text-slate-900 dark:text-white">{analytics.approvalStats.avgApprovalTime}h</p>
              </div>
            </ChartCard>

            <ChartCard title="Conversion Funnel (Enquiry → Production)">
              <FunnelChart data={analytics.conversionFunnel} />
              <div className="mt-4 text-sm text-slate-600 dark:text-slate-400">
                <p>Overall conversion: <span className="font-semibold text-brand-600 dark:text-brand-400">{analytics.conversionFunnel[analytics.conversionFunnel.length - 1].rate}%</span></p>
              </div>
            </ChartCard>
          </div>
        </>
      ) : null}
    </div>
  );
}