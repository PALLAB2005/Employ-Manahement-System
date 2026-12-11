import { useMemo, useState } from 'react';
import { Eye, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { filterEmployees } from '../shared/validation.ts';
import type { Department, Employee } from '../types.ts';

interface EmployeeTableProps {
  employees: Employee[];
  departments: Department[];
  selectedDepartmentId: number | 'all';
  onChangeDepartmentId: (deptId: number | 'all') => void;
  onView: (employee: Employee) => void;
  onEdit: (employee: Employee) => void;
  onDelete: (employee: Employee) => void;
  onAddNew: () => void;
  loading?: boolean;
}

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

type SortOption = 'newest' | 'name-asc' | 'salary-desc' | 'joining-desc';

export function EmployeeTable({
  employees,
  departments,
  selectedDepartmentId,
  onChangeDepartmentId,
  onView,
  onEdit,
  onDelete,
  onAddNew,
  loading = false,
}: EmployeeTableProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDesignation, setSelectedDesignation] = useState('all');
  const [sortBy, setSortBy] = useState<SortOption>('newest');

  const designations = useMemo(() => {
    const unique = new Set<string>();
    for (const emp of employees) {
      if (emp.designation) unique.add(emp.designation);
    }
    return Array.from(unique).sort((a, b) => a.localeCompare(b));
  }, [employees]);

  const filteredAndSorted = useMemo(() => {
    const filtered = filterEmployees(employees, {
      search: searchQuery,
      departmentId: selectedDepartmentId,
      designation: selectedDesignation,
    });

    return [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'name-asc':
          return a.fullName.localeCompare(b.fullName);
        case 'salary-desc':
          return b.salary - a.salary;
        case 'joining-desc':
          return b.joiningDate.localeCompare(a.joiningDate);
        case 'newest':
        default:
          return b.createdAt.localeCompare(a.createdAt) || b.id - a.id;
      }
    });
  }, [employees, searchQuery, selectedDepartmentId, selectedDesignation, sortBy]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 || selectedDepartmentId !== 'all' || selectedDesignation !== 'all';

  function resetFilters() {
    setSearchQuery('');
    onChangeDepartmentId('all');
    setSelectedDesignation('all');
  }

  return (
    <section
      aria-label="Employee records"
      className="bg-white border border-slate-200 rounded-2xl overflow-hidden"
    >
      {/* Search & Filter Toolbar */}
      <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center gap-3 justify-between">
        <div className="flex-1 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 min-w-0">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <label htmlFor="employee-search" className="sr-only">
              Search employees by name, ID, email, department, or designation
            </label>
            <input
              id="employee-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, ID, department, or designation..."
              className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
            />
          </div>

          <div className="flex flex-wrap sm:flex-nowrap gap-3">
            <div>
              <label htmlFor="filter-department" className="sr-only">
                Filter by department
              </label>
              <select
                id="filter-department"
                value={selectedDepartmentId === 'all' ? 'all' : String(selectedDepartmentId)}
                onChange={(e) => {
                  const val = e.target.value;
                  onChangeDepartmentId(val === 'all' ? 'all' : Number(val));
                }}
                className="w-full sm:w-44 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
              >
                <option value="all">All Departments</option>
                {departments.map((dept) => (
                  <option key={dept.id} value={dept.id}>
                    {dept.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filter-designation" className="sr-only">
                Filter by designation
              </label>
              <select
                id="filter-designation"
                value={selectedDesignation}
                onChange={(e) => setSelectedDesignation(e.target.value)}
                className="w-full sm:w-48 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
              >
                <option value="all">All Designations</option>
                {designations.map((desig) => (
                  <option key={desig} value={desig}>
                    {desig}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="sort-employees" className="sr-only">
                Sort employees
              </label>
              <select
                id="sort-employees"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="w-full sm:w-40 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
              >
                <option value="newest">Newest Added</option>
                <option value="name-asc">Name A–Z</option>
                <option value="salary-desc">Highest Salary</option>
                <option value="joining-desc">Latest Joining</option>
              </select>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between lg:justify-end gap-3 shrink-0">
          <span className="text-xs font-medium text-slate-500 tabular-nums whitespace-nowrap">
            {filteredAndSorted.length} of {employees.length} records
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-800 cursor-pointer whitespace-nowrap"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Clear filters</span>
            </button>
          )}
        </div>
      </div>

      {/* Loading Skeleton */}
      {loading ? (
        <div className="p-6 space-y-3" aria-busy="true" aria-label="Loading employee records">
          {[1, 2, 3, 4].map((row) => (
            <div key={row} className="h-11 rounded-lg bg-slate-100 animate-pulse" />
          ))}
        </div>
      ) : filteredAndSorted.length === 0 ? (
        <div className="p-10 text-center">
          <p className="text-base font-semibold text-slate-900">
            {employees.length === 0 ? 'No employees registered yet' : 'No matching employees found'}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {employees.length === 0
              ? 'Add your first employee record to populate the workforce directory.'
              : 'Try clearing your search terms or adjusting the department and designation filters.'}
          </p>
          <div className="mt-5 flex items-center justify-center gap-3">
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-4 py-2 text-sm font-medium text-slate-700 cursor-pointer"
              >
                Reset Filters
              </button>
            ) : (
              <button
                type="button"
                onClick={onAddNew}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 px-4 py-2 text-sm font-semibold text-white cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Add First Employee</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4 whitespace-nowrap">Employee ID</th>
                  <th className="py-3 px-4 whitespace-nowrap">Employee</th>
                  <th className="py-3 px-4 whitespace-nowrap">Department</th>
                  <th className="py-3 px-4 whitespace-nowrap">Designation</th>
                  <th className="py-3 px-4 whitespace-nowrap text-right">Salary</th>
                  <th className="py-3 px-4 whitespace-nowrap">Joined</th>
                  <th className="py-3 px-4 whitespace-nowrap text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filteredAndSorted.map((emp) => (
                  <tr key={emp.id} className="hover:bg-slate-50/90 transition-colors">
                    <td className="py-3 px-4 font-mono text-xs font-medium text-indigo-700 tabular-nums whitespace-nowrap">
                      {emp.employeeId}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{emp.fullName}</div>
                      <div className="text-xs text-slate-500">{emp.email}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                      {emp.departmentName}
                    </td>
                    <td className="py-3 px-4 text-slate-700">{emp.designation}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-slate-900 whitespace-nowrap">
                      {currencyFormatter.format(emp.salary)}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs tabular-nums text-slate-600 whitespace-nowrap">
                      {emp.joiningDate}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => onView(emp)}
                          aria-label={`View ${emp.fullName}`}
                          title={`View ${emp.fullName}`}
                          className="p-2 rounded-lg text-slate-500 hover:text-indigo-700 hover:bg-indigo-50 transition-colors cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onEdit(emp)}
                          aria-label={`Edit ${emp.fullName}`}
                          title={`Edit ${emp.fullName}`}
                          className="p-2 rounded-lg text-slate-500 hover:text-indigo-700 hover:bg-indigo-50 transition-colors cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(emp)}
                          aria-label={`Delete ${emp.fullName}`}
                          title={`Delete ${emp.fullName}`}
                          className="p-2 rounded-lg text-slate-500 hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List */}
          <div className="md:hidden divide-y divide-slate-200">
            {filteredAndSorted.map((emp) => (
              <div key={emp.id} className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-mono font-medium text-indigo-700 tabular-nums">
                      {emp.employeeId}
                    </p>
                    <h3 className="text-sm font-semibold text-slate-900 truncate">{emp.fullName}</h3>
                    <p className="text-xs text-slate-500 truncate">{emp.email}</p>
                  </div>
                  <p className="text-sm font-mono font-semibold tabular-nums text-slate-900 shrink-0">
                    {currencyFormatter.format(emp.salary)}
                  </p>
                </div>

                <p className="text-xs text-slate-600">
                  {emp.designation} · {emp.departmentName} · Joined {emp.joiningDate}
                </p>

                <div className="pt-1 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onView(emp)}
                    aria-label={`View ${emp.fullName}`}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 py-2 text-xs font-medium text-slate-700 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>View</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onEdit(emp)}
                    aria-label={`Edit ${emp.fullName}`}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 py-2 text-xs font-medium text-slate-700 cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(emp)}
                    aria-label={`Delete ${emp.fullName}`}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 py-2 text-xs font-medium text-red-700 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
