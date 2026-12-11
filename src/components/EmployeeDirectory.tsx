import { EmployeeTable } from './EmployeeTable.tsx';
import type { Department, Employee } from '../types.ts';

interface EmployeeDirectoryProps {
  employees: Employee[];
  departments: Department[];
  selectedDepartmentId: number | 'all';
  onChangeDepartmentId: (deptId: number | 'all') => void;
  onViewEmployee: (employee: Employee) => void;
  onEditEmployee: (employee: Employee) => void;
  onDeleteEmployee: (employee: Employee) => void;
  onAddNewEmployee: () => void;
  loading: boolean;
}

export function EmployeeDirectory({
  employees,
  departments,
  selectedDepartmentId,
  onChangeDepartmentId,
  onViewEmployee,
  onEditEmployee,
  onDeleteEmployee,
  onAddNewEmployee,
  loading,
}: EmployeeDirectoryProps) {
  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Employee Directory</h2>
          <p className="text-sm text-slate-500">
            Search, filter, inspect, and update all employee profiles across departments.
          </p>
        </div>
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
  );
}
