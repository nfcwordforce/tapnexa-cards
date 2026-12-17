'use client';

export const dynamic = 'force-dynamic';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Users,
  UserPlus,
  PauseCircle,
  PlayCircle,
  Shield,
  ClipboardList,
  AlertTriangle,
  Activity,
  MoreVertical,
  Settings,
  Trash2,
  Eye,
  ChevronDown,
  Search,
  Filter,
  Plus,
  X,
  CheckCircle,
  XCircle,
  Loader2,
  Bell,
  LogOut,
  Menu,
  Sun,
  Moon,
  Building2,
  Zap,
  Brain,
  Target,
  MessageSquare,
  BarChart3,
} from 'lucide-react';
import { useWorkspace } from '@/lib/workspace-context';
import { getEmployees, createEmployee as apiCreateEmployee, toggleEmployeeStatus as apiToggleStatus } from '@/lib/api';
import type { Employee, EmployeeRank, Department } from '@/types';

const rankLabels: Record<EmployeeRank, string> = {
  1: 'Junior Agent',
  2: 'Specialist',
  3: 'Senior Agent',
  4: 'Dept. Manager',
  5: 'AI Director',
};

const rankColors: Record<EmployeeRank, string> = {
  1: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  2: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  3: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
  4: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  5: 'bg-brand-100 text-brand-700 dark:bg-brand-900/30 dark:text-brand-400',
};

const deptIcons: Record<Department, React.ComponentType<{ className?: string }>> = {
  executive: Brain,
  social_growth: Target,
  marketing: BarChart3,
  sales: Zap,
  customer_support: MessageSquare,
  orders: ClipboardList,
  analytics: Activity,
};

const deptLabels: Record<Department, string> = {
  executive: 'Executive',
  social_growth: 'Social & Growth',
  marketing: 'Marketing',
  sales: 'Sales',
  customer_support: 'Support',
  orders: 'Orders',
  analytics: 'Analytics',
};

function EmployeeCard({
  employee,
  onToggleStatus,
  onEdit,
  onDelete,
}: {
  employee: Employee;
  onToggleStatus: (id: string, status: 'active' | 'paused') => void;
  onEdit: (employee: Employee) => void;
  onDelete: (employee: Employee) => void;
}) {
  const DeptIcon = deptIcons[employee.department];
  const isDirector = employee.isDirector;

  const grantedCount = Object.values(employee.permissions || {}).flatMap(Object.values).filter(Boolean).length;

  return (
    <div className="group relative bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 hover:border-brand-300 dark:hover:border-brand-700 transition-colors">
      {/* Status badge */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${isDirector ? 'bg-brand-100 dark:bg-brand-900/30' : 'bg-slate-100 dark:bg-slate-800'}`}>
            <DeptIcon className="w-6 h-6 text-brand-600 dark:text-brand-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-slate-900 dark:text-white text-lg">{employee.name}</h3>
              {isDirector && <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-brand-100 text-brand-700 dark:bg-brand-900/30 dark:text-brand-400">Director</span>}
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400">{employee.roleTitle}</p>
          </div>
        </div>
        <div className="relative">
          <button
            className="p-2 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            onClick={() => {}}
          >
            <MoreVertical className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Rank & Department */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <span className={`px-3 py-1 rounded-full text-xs font-medium ${rankColors[employee.rank]}`}>
          {rankLabels[employee.rank]}
        </span>
        <span className="px-3 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 flex items-center gap-1">
          <DeptIcon className="w-3.5 h-3.5" />
          {deptLabels[employee.department]}
        </span>
      </div>

      {/* Status & Stats */}
      <div className="flex items-center justify-between mb-4 pt-4 border-t border-slate-100 dark:border-slate-800">
        <button
          onClick={() => onToggleStatus(employee.id, employee.status === 'active' ? 'paused' : 'active')}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
            employee.status === 'active'
              ? 'bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-400 hover:bg-green-100 dark:hover:bg-green-900/50'
              : 'bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 hover:bg-amber-100 dark:hover:bg-amber-900/50'
          }`}
        >
          {employee.status === 'active' ? (
            <>
              <PauseCircle className="w-4 h-4" />
              Active
            </>
          ) : (
            <>
              <PlayCircle className="w-4 h-4" />
              Paused
            </>
          )}
        </button>
        <div className="text-right">
          <p className="text-xs text-slate-500 dark:text-slate-400">Tasks Completed</p>
          <p className="font-semibold text-slate-900 dark:text-white">{employee.tasksCompleted}</p>
        </div>
      </div>

      {/* Permissions preview */}
      <div className="mb-4">
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">Permissions: {grantedCount} / 80 granted</p>
        <div className="h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-brand-500 rounded-full transition-all duration-500"
            style={{ width: `${Math.round((grantedCount / 80) * 100)}%` }}
          />
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => onEdit(employee)}
          className="flex-1 px-3 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
        >
          Edit
        </button>
        <button
          onClick={() => onDelete(employee)}
          className="px-3 py-2 rounded-lg text-sm font-medium text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/30 hover:bg-red-100 dark:hover:bg-red-900/50 transition-colors"
        >
          Delete
        </button>
      </div>
    </div>
  );
}

function AddEmployeeModal({
  isOpen,
  onClose,
  onSubmit,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: { name: string; rank: EmployeeRank; department: Department; roleTitle: string }) => void;
}) {
  const [name, setName] = useState('');
  const [rank, setRank] = useState<EmployeeRank>(2);
  const [department, setDepartment] = useState<Department>('sales');
  const [roleTitle, setRoleTitle] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await onSubmit({ name, rank, department, roleTitle });
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to create employee');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl max-w-md w-full p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-slate-900 dark:text-white">Add AI Employee</h2>
          <button onClick={onClose} className="p-2 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && <div className="p-3 rounded-lg bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-400 text-sm">{error}</div>}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:border-transparent"
              placeholder="e.g., Alex"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Rank</label>
            <select
              value={rank}
              onChange={(e) => setRank(Number(e.target.value) as EmployeeRank)}
              className="w-full px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:border-transparent"
            >
              {Object.entries(rankLabels).map(([value, label]) => (
                <option key={value} value={value}>{label} (Rank {value})</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Department</label>
            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value as Department)}
              className="w-full px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:border-transparent"
            >
              {Object.entries(deptLabels).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Role Title</label>
            <input
              type="text"
              value={roleTitle}
              onChange={(e) => setRoleTitle(e.target.value)}
              className="w-full px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:border-transparent"
              placeholder="e.g., Sales Specialist"
              required
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="flex-1 px-4 py-2.5 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !name.trim() || !roleTitle.trim()}
              className="flex-1 px-4 py-2.5 rounded-lg text-sm font-medium text-white bg-brand-600 hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Creating...' : 'Create Employee'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function DeleteConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  employeeName,
}: {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  employeeName: string;
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl max-w-md w-full p-6 text-center">
        <div className="w-16 h-16 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center mx-auto mb-4">
          <AlertTriangle className="w-8 h-8 text-red-600 dark:text-red-400" />
        </div>
        <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">Delete Employee</h3>
        <p className="text-slate-600 dark:text-slate-400 mb-6">
          Are you sure you want to delete <strong>{employeeName}</strong>? This action cannot be undone.
        </p>
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2.5 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 px-4 py-2.5 rounded-lg text-sm font-medium text-white bg-red-600 hover:bg-red-700"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { workspaceId } = useWorkspace();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Employee | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (workspaceId) {
      loadEmployees();
    }
  }, [workspaceId]);

  const loadEmployees = async () => {
    if (!workspaceId) return;
    try {
      setLoading(true);
      const { employees: data } = await getEmployees(workspaceId);
      setEmployees(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load employees');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleStatus = async (id: string, status: 'active' | 'paused') => {
    try {
      await apiToggleStatus(id, status);
      setEmployees(prev => prev.map(emp => emp.id === id ? { ...emp, status } : emp));
    } catch (err: any) {
      alert(err.message || 'Failed to update status');
    }
  };

  const handleEdit = (employee: Employee) => {
    console.log('Edit employee:', employee);
  };

  const handleDelete = (employee: Employee) => {
    setDeleteTarget(employee);
  };

  const confirmDelete = async () => {
    if (deleteTarget) {
      // In production: call delete API
      setEmployees(prev => prev.filter(emp => emp.id !== deleteTarget.id));
      setDeleteTarget(null);
    }
  };

  const handleAddEmployee = async (data: { name: string; rank: EmployeeRank; department: Department; roleTitle: string }) => {
    if (!workspaceId) return;
    const { employee } = await apiCreateEmployee({
      workspaceId,
      name: data.name,
      rank: String(data.rank),
      department: data.department,
      roleTitle: data.roleTitle,
      systemPrompt: `You are a ${data.roleTitle} for TapNexa Cards.`,
      allowedTools: [],
    });
    setEmployees(prev => [...prev, employee]);
    setShowAddModal(false);
  };

  return (
    <div className={`min-h-screen bg-slate-50 dark:bg-slate-950 transition-colors duration-300 ${darkMode ? 'dark' : ''}`}>
      {/* Mobile sidebar backdrop */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 transform transition-transform duration-300 lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="p-5 border-b border-slate-200 dark:border-slate-800">
            <Link href="/dashboard" className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-brand-600 flex items-center justify-center">
                <Building2 className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="font-bold text-lg text-slate-900 dark:text-white">TapNexa Cards</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Owner Dashboard</p>
              </div>
            </Link>
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
            <NavItem icon={Activity} label="Overview" href="/dashboard" active />
            <NavItem icon={Users} label="Employees" href="/dashboard" />
            <NavItem icon={Shield} label="Permissions" href="/dashboard/permissions" />
            <NavItem icon={ClipboardList} label="Approvals" href="/dashboard/approvals" />
            <NavItem icon={AlertTriangle} label="Audit Log" href="/dashboard/audit" />
            <NavItem icon={Target} label="Tasks" href="/dashboard/tasks" />
            <NavItem icon={BarChart3} label="Analytics" href="/dashboard/analytics" />
            <NavItem icon={MessageSquare} label="Conversations" href="/dashboard/conversations" />
            <NavItem icon={Settings} label="Settings" href="/dashboard/settings" />
          </nav>

          {/* Workspace info */}
          <div className="p-4 border-t border-slate-200 dark:border-slate-800">
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Workspace</p>
            <p className="font-medium text-slate-900 dark:text-white">TapNexa Cards</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">Smart NFC Cards for Modern Business</p>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className="lg:pl-64">
        {/* Top bar */}
        <header className="sticky top-0 z-30 bg-white/80 dark:bg-slate-950/80 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between h-16 px-4 lg:px-6">
            <div className="flex items-center gap-4">
              <button
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 rounded-lg text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Menu className="w-6 h-6" />
              </button>
              <h1 className="text-xl font-semibold text-slate-900 dark:text-white hidden sm:block">Employees</h1>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => setDarkMode(!darkMode)}
                className="p-2 rounded-lg text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </button>
              <button className="relative p-2 rounded-lg text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800">
                <Bell className="w-5 h-5" />
                <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
              </button>
              <button className="p-2 rounded-lg text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800">
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="p-4 lg:p-6 space-y-6">
          {/* Workspace header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Employee Management</h2>
              <p className="text-slate-600 dark:text-slate-400 mt-1">
                Configure your AI workforce — set roles, permissions, and monitor activity
              </p>
            </div>
            <button
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 text-white font-semibold hover:bg-brand-700 transition-colors shadow-lg shadow-brand-500/25"
            >
              <Plus className="w-5 h-5" />
              Add Employee
            </button>
          </div>

          {/* Stats row */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard title="Total Employees" value={employees.length} icon={Users} color="brand" />
            <StatCard title="Active" value={employees.filter(e => e.status === 'active').length} icon={Activity} color="green" />
            <StatCard title="Paused" value={employees.filter(e => e.status === 'paused').length} icon={PauseCircle} color="amber" />
            <StatCard title="Tasks Today" value={employees.reduce((sum, e) => sum + e.tasksCompleted, 0)} icon={ClipboardList} color="purple" />
          </div>

          {error && (
            <div className="p-4 rounded-lg bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-400">
              {error}
            </div>
          )}

          {/* Employees grid */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">All Employees</h3>
              <div className="flex items-center gap-3">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search employees..."
                    className="pl-10 pr-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:border-transparent w-64"
                  />
                </div>
                <Filter className="w-5 h-5 text-slate-400" />
              </div>
            </div>

            <div className="p-5">
              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-8 h-8 animate-spin text-brand-600" />
                </div>
              ) : employees.length === 0 ? (
                <div className="text-center py-12">
                  <Users className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-4" />
                  <p className="text-slate-600 dark:text-slate-400">No employees yet</p>
                  <p className="text-sm text-slate-500 dark:text-slate-500 mt-1">Click "Add Employee" to create your first AI team member</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {employees.map((employee) => (
                    <EmployeeCard
                      key={employee.id}
                      employee={employee}
                      onToggleStatus={handleToggleStatus}
                      onEdit={handleEdit}
                      onDelete={handleDelete}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </main>
      </div>

      {/* Modals */}
      <AddEmployeeModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSubmit={handleAddEmployee}
      />
      <DeleteConfirmModal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        employeeName={deleteTarget?.name || ''}
      />
    </div>
  );
}

function NavItem({ icon: Icon, label, href, active = false }: { icon: React.ComponentType<{ className?: string }>; label: string; href?: string; active?: boolean }) {
  if (href) {
    return (
      <Link href={href} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
        active
          ? 'bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-400'
          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
      }`}>
        <Icon className="w-5 h-5" />
        {label}
      </Link>
    );
  }
  return (
    <button className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
      active
        ? 'bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-400'
        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
    }`}>
      <Icon className="w-5 h-5" />
      {label}
    </button>
  );
}

function StatCard({ title, value, icon: Icon, color }: { title: string; value: number; icon: React.ComponentType<{ className?: string }>; color: string }) {
  const colors: Record<string, string> = {
    brand: 'bg-brand-100 text-brand-600 dark:bg-brand-900/30 dark:text-brand-400',
    green: 'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400',
    amber: 'bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400',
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