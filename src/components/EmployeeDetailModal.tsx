import { useEffect } from 'react';
import { Pencil, Trash2, X } from 'lucide-react';
import type { Employee } from '../types.ts';

interface EmployeeDetailModalProps {
  employee: Employee | null;
  onClose: () => void;
  onEdit: (employee: Employee) => void;
  onDelete: (employee: Employee) => void;
}

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function EmployeeDetailModal({
  employee,
  onClose,
  onEdit,
  onDelete,
}: EmployeeDetailModalProps) {
  useEffect(() => {
    if (!employee) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [employee, onClose]);

  if (!employee) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[1px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="employee-detail-title"
    >
      <div className="w-full max-w-xl bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600 px-6 py-5 text-white flex items-start justify-between">
          <div>
            <p className="text-xs font-mono text-indigo-100 tabular-nums">{employee.employeeId}</p>
            <h2 id="employee-detail-title" className="text-xl font-bold mt-1">
              {employee.fullName}
            </h2>
            <p className="text-sm text-indigo-100 mt-0.5">
              {employee.designation} · {employee.departmentName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close employee details"
            className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/15 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <p className="text-xs font-medium text-slate-500">Work Email</p>
              <p className="mt-1 text-sm text-slate-900 break-all">{employee.email}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Phone Number</p>
              <p className="mt-1 text-sm font-mono tabular-nums text-slate-900">{employee.phone}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Department</p>
              <p className="mt-1 text-sm text-slate-900">
                {employee.departmentName} · <span className="font-mono text-slate-600">{employee.departmentCode}</span>
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Annual Salary</p>
              <p className="mt-1 text-sm font-semibold font-mono tabular-nums text-slate-900">
                {currencyFormatter.format(employee.salary)}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Joining Date</p>
              <p className="mt-1 text-sm font-mono tabular-nums text-slate-900">{employee.joiningDate}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Designation</p>
              <p className="mt-1 text-sm text-slate-900">{employee.designation}</p>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200">
            <p className="text-xs font-medium text-slate-500">Residential Address</p>
            <p className="mt-1 text-sm text-slate-900">{employee.address}</p>
          </div>

          <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span>Created {formatTimestamp(employee.createdAt)}</span>
            <span>Updated {formatTimestamp(employee.updatedAt)}</span>
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                onClose();
                onDelete(employee);
              }}
              className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 px-4 py-2 text-sm font-medium text-red-700 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              <span>Delete</span>
            </button>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-4 py-2 text-sm font-medium text-slate-700 transition-colors cursor-pointer whitespace-nowrap"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEdit(employee);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 px-4 py-2 text-sm font-semibold text-white transition-all cursor-pointer whitespace-nowrap"
              >
                <Pencil className="w-4 h-4" aria-hidden="true" />
                <span>Edit Record</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
