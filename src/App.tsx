import { useCallback, useEffect, useState } from 'react';
import { Menu, Plus } from 'lucide-react';
import { ApiError, api, setAuthToken, setOnUnauthorized } from './api/client.ts';
import { AuthView } from './components/AuthView.tsx';
import { DashboardOverview } from './components/DashboardOverview.tsx';
import { DeleteConfirmModal } from './components/DeleteConfirmModal.tsx';
import { DepartmentsView } from './components/DepartmentsView.tsx';
import { EmployeeDetailModal } from './components/EmployeeDetailModal.tsx';
import { EmployeeDirectory } from './components/EmployeeDirectory.tsx';
import { EmployeeFormModal } from './components/EmployeeFormModal.tsx';
import { Sidebar } from './components/Sidebar.tsx';
import type {
  ActiveSection,
  AdminUser,
  DashboardMetrics,
  Department,
  Employee,
  EmployeePayload,
} from './types.ts';

const EMPTY_METRICS: DashboardMetrics = {
  totalEmployees: 0,
  totalDepartments: 0,
  totalPayroll: 0,
  averageSalary: 0,
  recentlyAdded: [],
  departmentBreakdown: [],
};

const SECTION_LABELS: Record<ActiveSection, string> = {
  dashboard: 'Executive Overview',
  employees: 'Employee Directory',
  departments: 'Departments',
};

export default function App() {
  const [initializing, setInitializing] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [envAdminConfigured, setEnvAdminConfigured] = useState(false);
  const [admin, setAdmin] = useState<AdminUser | null>(null);

  const [activeSection, setActiveSection] = useState<ActiveSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [metrics, setMetrics] = useState<DashboardMetrics>(EMPTY_METRICS);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [selectedDepartmentId, setSelectedDepartmentId] = useState<number | 'all'>('all');

  const [formModalState, setFormModalState] = useState<{
    open: boolean;
    mode: 'create' | 'edit';
    employee: Employee | null;
  }>({ open: false, mode: 'create', employee: null });
  const [detailEmployee, setDetailEmployee] = useState<Employee | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Employee | null>(null);

  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showBanner = useCallback((type: 'success' | 'error', text: string) => {
    setBanner({ type, text });
  }, []);

  useEffect(() => {
    if (!banner) return;
    const timer = window.setTimeout(() => setBanner(null), 5000);
    return () => window.clearTimeout(timer);
  }, [banner]);

  const refreshAuthStatus = useCallback(async () => {
    try {
      const status = await api.getAuthStatus();
      setNeedsSetup(status.needsSetup);
      setEnvAdminConfigured(status.envAdminConfigured);
    } catch {
      // Keep current state on transient failure
    } finally {
      setInitializing(false);
    }
  }, []);

  useEffect(() => {
    setOnUnauthorized(() => {
      setAdmin(null);
      setBanner({ type: 'error', text: 'Your administrator session expired. Please sign in again.' });
    });
    refreshAuthStatus();
  }, [refreshAuthStatus]);

  const loadWorkspaceData = useCallback(async () => {
    setLoadingData(true);
    try {
      const [dashboardRes, departmentsRes, employeesRes] = await Promise.all([
        api.getDashboard(),
        api.getDepartments(),
        api.getEmployees(),
      ]);
      setMetrics(dashboardRes);
      setDepartments(departmentsRes.departments);
      setEmployees(employeesRes.employees);
    } catch (err) {
      if (err instanceof ApiError && err.status !== 401) {
        showBanner('error', err.message);
      }
    } finally {
      setLoadingData(false);
    }
  }, [showBanner]);

  useEffect(() => {
    if (admin) {
      loadWorkspaceData();
    }
  }, [admin, loadWorkspaceData]);

  function handleAuthenticated(token: string, loggedInAdmin: AdminUser) {
    setAuthToken(token);
    setAdmin(loggedInAdmin);
    setNeedsSetup(false);
    setActiveSection('dashboard');
    setBanner(null);
  }

  async function handleLogout() {
    try {
      await api.logout();
    } catch {
      // Ignore network error during logout
    } finally {
      setAuthToken(null);
      setAdmin(null);
      setEmployees([]);
      setDepartments([]);
      setMetrics(EMPTY_METRICS);
      setSelectedDepartmentId('all');
      refreshAuthStatus();
    }
  }

  async function handleSaveEmployee(payload: EmployeePayload, existingId?: number) {
    if (existingId) {
      const res = await api.updateEmployee(existingId, payload);
      showBanner('success', `Updated record for ${res.employee.fullName} (${res.employee.employeeId}).`);
    } else {
      const res = await api.createEmployee(payload);
      showBanner('success', `Added ${res.employee.fullName} (${res.employee.employeeId}) to the directory.`);
    }
    await loadWorkspaceData();
  }

  async function handleConfirmDeleteEmployee(employee: Employee) {
    try {
      await api.deleteEmployee(employee.id);
      setDeleteTarget(null);
      showBanner('success', `Deleted ${employee.fullName} (${employee.employeeId}).`);
      await loadWorkspaceData();
    } catch (err) {
      setDeleteTarget(null);
      showBanner('error', err instanceof ApiError ? err.message : 'Unable to delete employee record.');
    }
  }

  async function handleCreateDepartment(payload: { name: string; code: string; description: string }) {
    const res = await api.createDepartment(payload);
    showBanner('success', `Department "${res.department.name}" created.`);
    await loadWorkspaceData();
  }

  async function handleDeleteDepartment(id: number) {
    await api.deleteDepartment(id);
    if (selectedDepartmentId === id) {
      setSelectedDepartmentId('all');
    }
    showBanner('success', 'Department removed.');
    await loadWorkspaceData();
  }

  if (initializing) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <p className="text-sm font-medium text-slate-600">Loading VeloceHR...</p>
      </div>
    );
  }

  if (!admin) {
    return (
      <AuthView
        needsSetup={needsSetup}
        envAdminConfigured={envAdminConfigured}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        admin={admin}
        onLogout={handleLogout}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Workspace Header */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-xs text-slate-500 hidden sm:block">
                VeloceHR / {SECTION_LABELS[activeSection]}
              </p>
              <h1 className="text-sm sm:text-lg font-bold text-slate-900 truncate">
                {SECTION_LABELS[activeSection]}
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setFormModalState({ open: true, mode: 'create', employee: null })}
            className="inline-flex items-center gap-1.5 sm:gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 px-3 py-2 sm:px-4 text-xs sm:text-sm font-semibold text-white transition-all cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add Employee</span>
          </button>
        </header>

        {/* Main Content Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {banner && (
            <div
              role={banner.type === 'error' ? 'alert' : 'status'}
              className={`mb-6 rounded-xl border px-4 py-3 text-sm flex items-center justify-between gap-4 ${
                banner.type === 'error'
                  ? 'border-red-200 bg-red-50 text-red-800'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-800'
              }`}
            >
              <span>{banner.text}</span>
              <button
                type="button"
                onClick={() => setBanner(null)}
                className="text-xs font-semibold underline cursor-pointer shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}

          {activeSection === 'dashboard' && (
            <DashboardOverview
              metrics={metrics}
              employees={employees}
              departments={departments}
              selectedDepartmentId={selectedDepartmentId}
              onChangeDepartmentId={setSelectedDepartmentId}
              onNavigateEmployees={() => setActiveSection('employees')}
              onNavigateDepartments={() => setActiveSection('departments')}
              onViewEmployee={(emp) => setDetailEmployee(emp)}
              onEditEmployee={(emp) =>
                setFormModalState({ open: true, mode: 'edit', employee: emp })
              }
              onDeleteEmployee={(emp) => setDeleteTarget(emp)}
              onAddNewEmployee={() =>
                setFormModalState({ open: true, mode: 'create', employee: null })
              }
              loading={loadingData}
            />
          )}

          {activeSection === 'employees' && (
            <EmployeeDirectory
              employees={employees}
              departments={departments}
              selectedDepartmentId={selectedDepartmentId}
              onChangeDepartmentId={setSelectedDepartmentId}
              onViewEmployee={(emp) => setDetailEmployee(emp)}
              onEditEmployee={(emp) =>
                setFormModalState({ open: true, mode: 'edit', employee: emp })
              }
              onDeleteEmployee={(emp) => setDeleteTarget(emp)}
              onAddNewEmployee={() =>
                setFormModalState({ open: true, mode: 'create', employee: null })
              }
              loading={loadingData}
            />
          )}

          {activeSection === 'departments' && (
            <DepartmentsView
              departments={departments}
              onCreateDepartment={handleCreateDepartment}
              onDeleteDepartment={handleDeleteDepartment}
              onFilterEmployeesByDepartment={(deptId) => {
                setSelectedDepartmentId(deptId);
                setActiveSection('employees');
              }}
            />
          )}
        </main>
      </div>

      {/* Modals */}
      <EmployeeFormModal
        isOpen={formModalState.open}
        mode={formModalState.mode}
        initialEmployee={formModalState.employee}
        departments={departments}
        onClose={() => setFormModalState({ open: false, mode: 'create', employee: null })}
        onSave={handleSaveEmployee}
      />

      <EmployeeDetailModal
        employee={detailEmployee}
        onClose={() => setDetailEmployee(null)}
        onEdit={(emp) => setFormModalState({ open: true, mode: 'edit', employee: emp })}
        onDelete={(emp) => setDeleteTarget(emp)}
      />

      <DeleteConfirmModal
        employee={deleteTarget}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDeleteEmployee}
      />
    </div>
  );
}
