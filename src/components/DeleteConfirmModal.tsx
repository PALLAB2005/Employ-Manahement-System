import { useEffect, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import type { Employee } from '../types.ts';

interface DeleteConfirmModalProps {
  employee: Employee | null;
  onCancel: () => void;
  onConfirm: (employee: Employee) => Promise<void>;
}

export function DeleteConfirmModal({
  employee,
  onCancel,
  onConfirm,
}: DeleteConfirmModalProps) {
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!employee) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && !deleting) onCancel();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [employee, deleting, onCancel]);

  if (!employee) return null;

  async function handleConfirm() {
    if (!employee) return;
    setDeleting(true);
    try {
      await onConfirm(employee);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[1px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-confirm-title"
    >
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-red-50 border border-red-200 text-red-600 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 id="delete-confirm-title" className="text-lg font-bold text-slate-900">
              Delete Employee Record
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Are you sure you want to remove{' '}
              <span className="font-semibold text-slate-900">{employee.fullName}</span> (
              <span className="font-mono text-slate-700">{employee.employeeId}</span>)? This action permanently deletes the record from the database.
            </p>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            disabled={deleting}
            onClick={onCancel}
            className="rounded-xl border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-60 px-4 py-2 text-sm font-medium text-slate-700 transition-colors cursor-pointer whitespace-nowrap"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={handleConfirm}
            className="rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 px-4 py-2 text-sm font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            {deleting ? 'Deleting...' : 'Confirm Delete'}
          </button>
        </div>
      </div>
    </div>
  );
}
