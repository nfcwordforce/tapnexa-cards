'use client';

export const dynamic = 'force-dynamic';

import { useState, useEffect } from 'react';
import {
  Plus,
  Search,
  Filter,
  ChevronDown,
  MoreVertical,
  Users,
  Clock,
  AlertTriangle,
  CheckCircle,
  XCircle,
  ArrowRight,
  ArrowLeft,
  RefreshCw,
  Calendar,
  Flag,
  MessageSquare,
  Eye,
  Loader2,
} from 'lucide-react';
import { useWorkspace } from '@/lib/workspace-context';
import { getTasks, updateTaskStatus } from '@/lib/api';
import type { WorkforceTask, TaskStatus, TaskPriority, Department } from '@/types';

const statusColumns: { id: TaskStatus; label: string; color: string }[] = [
  { id: 'created', label: 'Created', color: 'bg-slate-100 dark:bg-slate-800' },
  { id: 'permission_checked', label: 'Permission Check', color: 'bg-blue-100 dark:bg-blue-900/30' },
  { id: 'routed', label: 'Routed', color: 'bg-purple-100 dark:bg-purple-900/30' },
  { id: 'assigned', label: 'Assigned', color: 'bg-cyan-100 dark:bg-cyan-900/30' },
  { id: 'accepted', label: 'Accepted', color: 'bg-indigo-100 dark:bg-indigo-900/30' },
  { id: 'in_progress', label: 'In Progress', color: 'bg-amber-100 dark:bg-amber-900/30' },
  { id: 'review', label: 'Review', color: 'bg-orange-100 dark:bg-orange-900/30' },
  { id: 'completed', label: 'Completed', color: 'bg-green-100 dark:bg-green-900/30' },
];

const priorityColors: Record<TaskPriority, string> = {
  P0: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  P1: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
  P2: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  P3: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
};

const deptIcons: Record<Department, React.ComponentType<{ className?: string }>> = {
  executive: Users,
  social_growth: MessageSquare,
  marketing: Flag,
  sales: Flag,
  customer_support: MessageSquare,
  orders: Calendar,
  analytics: Flag,
};

function TaskCard({
  task,
  onMove,
  onView,
}: {
  task: WorkforceTask;
  onMove: (taskId: string, newStatus: TaskStatus) => void;
  onView: (task: WorkforceTask) => void;
}) {
  const DeptIcon = deptIcons[task.departmentId];
  const canMoveForward = task.status !== 'completed' && task.status !== 'review' && task.status !== 'approved';
  const canMoveBack = task.status !== 'created';

  const nextStatuses: Record<TaskStatus, TaskStatus | null> = {
    created: 'permission_checked',
    permission_checked: 'routed',
    routed: 'assigned',
    assigned: 'accepted',
    accepted: 'in_progress',
    in_progress: 'review',
    review: 'completed',
    completed: null,
    blocked: null,
    rejected: null,
    cancelled: null,
    escalated: null,
    failed: null,
    approved: null,
    needs_clarification: null,
  };

  const prevStatuses: Record<TaskStatus, TaskStatus | null> = {
    created: null,
    permission_checked: 'created',
    routed: 'permission_checked',
    assigned: 'routed',
    accepted: 'assigned',
    in_progress: 'accepted',
    review: 'in_progress',
    completed: 'review',
    blocked: null,
    rejected: null,
    cancelled: null,
    escalated: null,
    failed: null,
    approved: null,
    needs_clarification: null,
  };

  return (
    <div
      className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 hover:border-brand-300 dark:hover:border-brand-700 transition-colors cursor-pointer group"
      onClick={() => onView(task)}
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${priorityColors[task.priority]}`}>
          {task.priority}
        </span>
        {task.approvalRequired && (
          <span className="px-2 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400 flex items-center gap-1">
            <AlertTriangle className="w-3 h-3" />
            Approval
          </span>
        )}
      </div>

      <h3 className="font-semibold text-slate-900 dark:text-white text-sm mb-1 line-clamp-2">{task.title}</h3>
      <p className="text-xs text-slate-500 dark:text-slate-400 mb-3 line-clamp-2">{task.description}</p>

      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-3">
        <span className="flex items-center gap-1">
          <DeptIcon className="w-3.5 h-3.5" />
          {task.departmentId.replace('_', ' ')}
        </span>
        <span>·</span>
        <span className="flex items-center gap-1">
          <Clock className="w-3 h-3" />
          {new Date(task.createdAt).toLocaleDateString()}
        </span>
      </div>

      <div className="flex items-center justify-between text-xs">
        <span className="text-slate-500 dark:text-slate-400 truncate max-w-[120px]">
          {task.assigneeName}
        </span>
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          {prevStatuses[task.status] && (
            <button
              onClick={(e) => { e.stopPropagation(); onMove(task.id, prevStatuses[task.status]!); }}
              className="p-1 rounded text-slate-400 hover:text-brand-600 dark:hover:text-brand-400"
              title="Move back"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          {nextStatuses[task.status] && (
            <button
              onClick={(e) => { e.stopPropagation(); onMove(task.id, nextStatuses[task.status]!); }}
              className="p-1 rounded text-slate-400 hover:text-brand-600 dark:hover:text-brand-400"
              title="Move forward"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {task.result && (
        <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
          <p className="font-medium text-slate-900 dark:text-white mb-1">Result:</p>
          <p className="line-clamp-2">{task.result}</p>
        </div>
      )}
    </div>
  );
}

export default function TasksPage() {
  const { workspaceId } = useWorkspace();
  const [tasks, setTasks] = useState<WorkforceTask[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterDept, setFilterDept] = useState<'all' | Department>('all');
  const [filterPriority, setFilterPriority] = useState<'all' | TaskPriority>('all');
  const [selectedTask, setSelectedTask] = useState<WorkforceTask | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (workspaceId) {
      loadTasks();
    }
  }, [workspaceId]);

  const loadTasks = async () => {
    if (!workspaceId) return;
    try {
      setLoading(true);
      const { tasks: data } = await getTasks(workspaceId);
      setTasks(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load tasks');
    } finally {
      setLoading(false);
    }
  };

  const filteredTasks = tasks.filter((t) => {
    if (searchQuery && !t.title.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !t.description.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !t.assigneeName.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    if (filterDept !== 'all' && t.departmentId !== filterDept) return false;
    if (filterPriority !== 'all' && t.priority !== filterPriority) return false;
    return true;
  });

  const tasksByStatus = statusColumns.reduce((acc, col) => {
    acc[col.id] = filteredTasks.filter(t => t.status === col.id);
    return acc;
  }, {} as Record<TaskStatus, WorkforceTask[]>);

  const handleMove = async (taskId: string, newStatus: TaskStatus) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;

    try {
      await updateTaskStatus(taskId, task.assigneeId, newStatus);
      setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: newStatus, updatedAt: new Date().toISOString() } : t));
    } catch (err: any) {
      alert(err.message || 'Failed to update task');
    }
  };

  const handleView = (task: WorkforceTask) => {
    setSelectedTask(task);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-4 lg:p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Task Board</h1>
          <p className="text-slate-600 dark:text-slate-400 mt-1">Kanban view of all workforce tasks — drag via arrows or click to view</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={loadTasks}
            disabled={loading}
            className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh
          </button>
          <button className="px-4 py-2.5 rounded-lg bg-brand-600 text-white font-semibold hover:bg-brand-700 flex items-center gap-2">
            <Plus className="w-4 h-4" />
            New Task
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search tasks..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:border-transparent"
          />
        </div>
        <div className="flex items-center gap-3">
          <Filter className="w-5 h-5 text-slate-400" />
          <select
            value={filterDept}
            onChange={(e) => setFilterDept(e.target.value as typeof filterDept)}
            className="px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:border-transparent min-w-[180px]"
          >
            <option value="all">All Departments</option>
            <option value="executive">Executive</option>
            <option value="social_growth">Social & Growth</option>
            <option value="marketing">Marketing</option>
            <option value="sales">Sales</option>
            <option value="customer_support">Support</option>
            <option value="orders">Orders</option>
            <option value="analytics">Analytics</option>
          </select>
          <select
            value={filterPriority}
            onChange={(e) => setFilterPriority(e.target.value as typeof filterPriority)}
            className="px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:border-transparent min-w-[140px]"
          >
            <option value="all">All Priorities</option>
            <option value="P0">P0 Critical</option>
            <option value="P1">P1 Urgent</option>
            <option value="P2">P2 Normal</option>
            <option value="P3">P3 Low</option>
          </select>
        </div>
      </div>

      {/* Kanban Board */}
      <div className="flex gap-4 overflow-x-auto pb-4">
        {statusColumns.map((column) => {
          const columnTasks = tasksByStatus[column.id] || [];
          return (
            <div key={column.id} className="min-w-[340px] max-w-[340px] flex-shrink-0">
              <div className={`rounded-xl ${column.color} px-4 py-3 flex items-center justify-between border border-slate-200 dark:border-slate-700 mb-3`}>
                <h3 className="font-semibold text-slate-900 dark:text-white text-sm">{column.label}</h3>
                <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-white/50 dark:bg-slate-800/50">
                  {columnTasks.length}
                </span>
              </div>
              <div className="space-y-3 min-h-[400px]">
                {columnTasks.length === 0 ? (
                  <div className="text-center py-8 text-slate-400 dark:text-slate-500 text-sm">
                    No tasks
                  </div>
                ) : (
                  columnTasks.map((task) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      onMove={handleMove}
                      onView={handleView}
                    />
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Task Detail Modal */}
      {selectedTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl max-w-3xl w-full max-h-[80vh] overflow-y-auto">
            <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-xl font-semibold text-slate-900 dark:text-white">Task Details</h2>
              <button onClick={() => setSelectedTask(null)} className="p-2 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800">
                <XCircle className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-6">
              <div>
                <div className="flex items-center gap-3 flex-wrap mb-3">
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${priorityColors[selectedTask.priority]}`}>
                    {selectedTask.priority}
                  </span>
                  <span className="px-3 py-1 rounded-full text-sm font-medium bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    {selectedTask.status.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                  </span>
                  {selectedTask.approvalRequired && (
                    <span className="px-3 py-1 rounded-full text-sm font-medium bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400">
                      Approval Required
                    </span>
                  )}
                </div>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{selectedTask.title}</h3>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <DetailField label="Task ID" value={selectedTask.id} />
                <DetailField label="Department" value={selectedTask.departmentId.replace('_', ' ')} />
                <DetailField label="Assignee" value={selectedTask.assigneeName} />
                <DetailField label="Created By" value={selectedTask.creatorName} />
                <DetailField label="Allowed Action" value={selectedTask.allowedAction.replace('_', ' ')} />
                <DetailField label="Delegation Depth" value={`${selectedTask.delegationDepth} / ${selectedTask.maxDelegationDepth}`} />
                <DetailField label="Created" value={new Date(selectedTask.createdAt).toLocaleString()} />
                <DetailField label="Updated" value={new Date(selectedTask.updatedAt).toLocaleString()} />
              </div>

              <div>
                <h4 className="font-medium text-slate-900 dark:text-white mb-3">Description</h4>
                <p className="text-slate-600 dark:text-slate-400">{selectedTask.description}</p>
              </div>

              {selectedTask.parentTaskId && (
                <div className="bg-slate-50 dark:bg-slate-800/50 rounded-lg p-4">
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    Sub-task of: <span className="font-medium text-slate-900 dark:text-white">{selectedTask.parentTaskId}</span>
                  </p>
                </div>
              )}

              {selectedTask.approvalId && (
                <div className="bg-purple-50 dark:bg-purple-900/20 rounded-lg p-4 border border-purple-200 dark:border-purple-800">
                  <p className="text-sm text-purple-700 dark:text-purple-400">
                    Linked Approval: <span className="font-medium">{selectedTask.approvalId}</span>
                  </p>
                </div>
              )}

              {selectedTask.result && (
                <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-4 border border-green-200 dark:border-green-800">
                  <h4 className="font-medium text-green-700 dark:text-green-400 mb-2">Result</h4>
                  <p className="text-green-600 dark:text-green-400">{selectedTask.result}</p>
                </div>
              )}

              {selectedTask.error && (
                <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-4 border border-red-200 dark:border-red-800">
                  <h4 className="font-medium text-red-700 dark:text-red-400 mb-2">Error</h4>
                  <p className="text-red-600 dark:text-red-400">{selectedTask.error}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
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