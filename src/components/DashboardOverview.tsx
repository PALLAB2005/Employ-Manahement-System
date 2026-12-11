import { ArrowRight, Eye, Pencil } from 'lucide-react';
import { EmployeeTable } from './EmployeeTable.tsx';
import type { DashboardMetrics, Department, Employee } from '../types.ts';

interface DashboardOverviewProps {
  metrics: DashboardMetrics;
  employees: Employee[];
  departments: Department[];
  selectedDepartmentId: number | 'all';
  onChangeDepartmentId: (deptId: number | 'all') => void;
  onNavigateEmployees: () => void;
  onNavigateDepartments: () => void;
  onViewEmployee: (employee: Employee) => void;
  onEditEmployee: (employee: Employee) => void;
  onDeleteEmployee: (employee: Employee) => void;
  onAddNewEmployee: () => void;
  loading: boolean;
}

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

export function DashboardOverview({
  metrics,
  employees,
  departments,
  selectedDepartmentId,
  onChangeDepartmentId,
  onNavigateEmployees,
  onNavigateDepartments,
  onViewEmployee,
  onEditEmployee,
  onDeleteEmployee,
  onAddNewEmployee,
  loading,
}: DashboardOverviewProps) {
  const maxDeptCount = Math.max(1, ...metrics.departmentBreakdown.map((d) => d.count));

  return (
    <div className="space-y-6">
      {/* Summary KPI Strip */}
      <section aria-label="Workforce summary metrics" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-indigo-600 via-violet-600 to-purple-700 text-white rounded-2xl p-5">
          <p className="text-xs font-medium text-indigo-100">Total Employees</p>
          <p
            data-testid="metric-total-employees"
            className="mt-2 text-3xl font-bold font-mono tabular-nums"
          >
            {metrics.totalEmployees}
          </p>
          <p className="mt-2 text-xs text-indigo-100">Active records in directory</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <p className="text-xs font-medium text-slate-500">Total Departments</p>
          <p
            data-testid="metric-total-departments"
            className="mt-2 text-3xl font-bold font-mono tabular-nums text-slate-900"
          >
            {metrics.totalDepartments}
          </p>
          <button
            type="button"
            onClick={onNavigateDepartments}
            className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-800 cursor-pointer"
          >
            <span>Manage departments</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <p className="text-xs font-medium text-slate-500">Total Annual Payroll</p>
          <p className="mt-2 text-3xl font-bold font-mono tabular-nums text-slate-900">
            {currencyFormatter.format(metrics.totalPayroll)}
          </p>
          <p className="mt-2 text-xs text-slate-500">Combined annual base salary</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <p className="text-xs font-medium text-slate-500">Average Compensation</p>
          <p className="mt-2 text-3xl font-bold font-mono tabular-nums text-slate-900">
            {currencyFormatter.format(metrics.averageSalary)}
          </p>
          <p className="mt-2 text-xs text-slate-500">Per employee annual average</p>
        </div>
      </section>

      {/* Recently Added & Department Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section
          aria-label="Recently added employees"
          className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col"
        >
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-base font-bold text-slate-900">Recently Added Employees</h2>
              <p className="text-xs text-slate-500 mt-0.5">Latest employee records added to the organization</p>
            </div>
            <button
              type="button"
              onClick={onNavigateEmployees}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer whitespace-nowrap"
            >
              View Directory
            </button>
          </div>

          {metrics.recentlyAdded.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No employees added yet. Click &ldquo;Add Employee&rdquo; to create your first record.
            </div>
          ) : (
            <ul className="divide-y divide-slate-200">
              {metrics.recentlyAdded.map((emp) => (
                <li
                  key={emp.id}
                  className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/80 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900 truncate">{emp.fullName}</span>
                      <span className="text-xs font-mono text-indigo-700 tabular-nums shrink-0">
                        {emp.employeeId}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 truncate mt-0.5">
                      {emp.designation} · {emp.departmentName} · Joined {emp.joiningDate}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onViewEmployee(emp)}
                      aria-label={`View recent employee ${emp.fullName}`}
                      className="p-2 rounded-lg text-slate-500 hover:text-indigo-700 hover:bg-indigo-50 transition-colors cursor-pointer"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditEmployee(emp)}
                      aria-label={`Edit recent employee ${emp.fullName}`}
                      className="p-2 rounded-lg text-slate-500 hover:text-indigo-700 hover:bg-indigo-50 transition-colors cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section
          aria-label="Department headcount breakdown"
          className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col"
        >
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">Department Headcount</h2>
              <p className="text-xs text-slate-500 mt-0.5">Click a department to filter records below</p>
            </div>
            {selectedDepartmentId !== 'all' && (
              <button
                type="button"
                onClick={() => onChangeDepartmentId('all')}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer whitespace-nowrap"
              >
                Show All
              </button>
            )}
          </div>

          <div className="p-5 space-y-3.5">
            {metrics.departmentBreakdown.map((dept) => {
              const widthPct = Math.max(6, Math.round((dept.count / maxDeptCount) * 100));
              const isSelected = selectedDepartmentId === dept.id;
              return (
                <button
                  key={dept.id}
                  type="button"
                  onClick={() => onChangeDepartmentId(isSelected ? 'all' : dept.id)}
                  className={`w-full text-left rounded-xl p-2 -mx-2 transition-colors cursor-pointer ${
                    isSelected ? 'bg-indigo-50' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-semibold text-slate-800">
                      {dept.name} <span className="font-mono text-slate-400">· {dept.code}</span>
                    </span>
                    <span className="font-mono tabular-nums text-slate-600">
                      {dept.count} {dept.count === 1 ? 'employee' : 'employees'}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-purple-600 transition-all"
                      style={{ width: `${dept.count === 0 ? 0 : widthPct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Main Responsive Table */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">Employee Records</h2>
        </div>
        <EmployeeTable
          employees={employees}
          departments={departments}
          selectedDepartmentId={selectedDepartmentId}
          onChangeDepartmentId={onChangeDepartmentId}
          onView={onViewEmployee}
          onEdit={onEditEmployee}
          onDelete={onDeleteEmployee}
          onAddNew={onAddNewEmployee}
          loading={loading}
        />
      </div>
    </div>
  );
}
