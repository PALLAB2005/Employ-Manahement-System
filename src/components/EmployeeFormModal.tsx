import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { ApiError } from '../api/client.ts';
import { validateEmployeeInput } from '../shared/validation.ts';
import type { Department, Employee, EmployeePayload, ValidationErrors } from '../types.ts';

interface EmployeeFormModalProps {
  isOpen: boolean;
  mode: 'create' | 'edit';
  initialEmployee: Employee | null;
  departments: Department[];
  onClose: () => void;
  onSave: (payload: EmployeePayload, existingId?: number) => Promise<void>;
}

export function EmployeeFormModal({
  isOpen,
  mode,
  initialEmployee,
  departments,
  onClose,
  onSave,
}: EmployeeFormModalProps) {
  const [employeeId, setEmployeeId] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [departmentId, setDepartmentId] = useState<string>('');
  const [designation, setDesignation] = useState('');
  const [salary, setSalary] = useState('');
  const [joiningDate, setJoiningDate] = useState('');
  const [address, setAddress] = useState('');

  const [errors, setErrors] = useState<ValidationErrors>({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setErrors({});
    setFormError('');

    if (mode === 'edit' && initialEmployee) {
      setEmployeeId(initialEmployee.employeeId);
      setFullName(initialEmployee.fullName);
      setEmail(initialEmployee.email);
      setPhone(initialEmployee.phone);
      setDepartmentId(String(initialEmployee.departmentId));
      setDesignation(initialEmployee.designation);
      setSalary(String(initialEmployee.salary));
      setJoiningDate(initialEmployee.joiningDate);
      setAddress(initialEmployee.address);
    } else {
      setEmployeeId('');
      setFullName('');
      setEmail('');
      setPhone('');
      setDepartmentId(departments[0] ? String(departments[0].id) : '');
      setDesignation('');
      setSalary('');
      setJoiningDate(new Date().toISOString().slice(0, 10));
      setAddress('');
    }
  }, [isOpen, mode, initialEmployee, departments]);

  useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError('');

    const payload: EmployeePayload = {
      employeeId,
      fullName,
      email,
      phone,
      departmentId: Number(departmentId),
      designation,
      salary,
      joiningDate,
      address,
    };

    const validation = validateEmployeeInput(payload);
    if (!validation.valid) {
      setErrors(validation.errors);
      setFormError('Please review the highlighted fields below.');
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      await onSave(validation.data, mode === 'edit' ? initialEmployee?.id : undefined);
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        setFormError(err.message);
        if (err.errors) {
          setErrors(err.errors);
        }
      } else {
        setFormError('Failed to save employee record. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[1px] p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="employee-form-title"
    >
      <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-2xl overflow-hidden my-auto">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 id="employee-form-title" className="text-lg font-bold text-slate-900">
              {mode === 'edit' ? 'Edit Employee Record' : 'Add New Employee'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {mode === 'edit'
                ? 'Update personal and professional information for this employee.'
                : 'Enter complete personal and professional details to register an employee.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close employee form"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="p-6 space-y-4 max-h-[82vh] overflow-y-auto">
          {formError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="emp-id" className="block text-sm font-medium text-slate-700 mb-1">
                Employee ID <span className="text-red-600">*</span>
              </label>
              <input
                id="emp-id"
                type="text"
                value={employeeId}
                onChange={(e) => setEmployeeId(e.target.value)}
                placeholder="EMP-1009"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-mono text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
              />
              {errors.employeeId && <p className="mt-1 text-xs text-red-600">{errors.employeeId}</p>}
            </div>

            <div>
              <label htmlFor="emp-name" className="block text-sm font-medium text-slate-700 mb-1">
                Full Name <span className="text-red-600">*</span>
              </label>
              <input
                id="emp-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Elena Vance"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
              />
              {errors.fullName && <p className="mt-1 text-xs text-red-600">{errors.fullName}</p>}
            </div>

            <div>
              <label htmlFor="emp-email" className="block text-sm font-medium text-slate-700 mb-1">
                Work Email <span className="text-red-600">*</span>
              </label>
              <input
                id="emp-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="elena.vance@velocehr.io"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
              />
              {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}
            </div>

            <div>
              <label htmlFor="emp-phone" className="block text-sm font-medium text-slate-700 mb-1">
                Phone Number <span className="text-red-600">*</span>
              </label>
              <input
                id="emp-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 (415) 555-0194"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
              />
              {errors.phone && <p className="mt-1 text-xs text-red-600">{errors.phone}</p>}
            </div>

            <div>
              <label htmlFor="emp-dept" className="block text-sm font-medium text-slate-700 mb-1">
                Department <span className="text-red-600">*</span>
              </label>
              <select
                id="emp-dept"
                value={departmentId}
                onChange={(e) => setDepartmentId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
              >
                <option value="">Select department...</option>
                {departments.map((dept) => (
                  <option key={dept.id} value={dept.id}>
                    {dept.name} ({dept.code})
                  </option>
                ))}
              </select>
              {errors.departmentId && <p className="mt-1 text-xs text-red-600">{errors.departmentId}</p>}
            </div>

            <div>
              <label htmlFor="emp-designation" className="block text-sm font-medium text-slate-700 mb-1">
                Designation <span className="text-red-600">*</span>
              </label>
              <input
                id="emp-designation"
                type="text"
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                placeholder="Staff Product Manager"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
              />
              {errors.designation && <p className="mt-1 text-xs text-red-600">{errors.designation}</p>}
            </div>

            <div>
              <label htmlFor="emp-salary" className="block text-sm font-medium text-slate-700 mb-1">
                Annual Salary (USD) <span className="text-red-600">*</span>
              </label>
              <input
                id="emp-salary"
                type="number"
                min="1"
                step="100"
                value={salary}
                onChange={(e) => setSalary(e.target.value)}
                placeholder="135000"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-mono tabular-nums text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
              />
              {errors.salary && <p className="mt-1 text-xs text-red-600">{errors.salary}</p>}
            </div>

            <div>
              <label htmlFor="emp-joining-date" className="block text-sm font-medium text-slate-700 mb-1">
                Joining Date <span className="text-red-600">*</span>
              </label>
              <input
                id="emp-joining-date"
                type="date"
                value={joiningDate}
                onChange={(e) => setJoiningDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
              />
              {errors.joiningDate && <p className="mt-1 text-xs text-red-600">{errors.joiningDate}</p>}
            </div>
          </div>

          <div>
            <label htmlFor="emp-address" className="block text-sm font-medium text-slate-700 mb-1">
              Street Address <span className="text-red-600">*</span>
            </label>
            <textarea
              id="emp-address"
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="742 Evergreen Terrace, Suite 400, San Francisco, CA 94107"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
            />
            {errors.address && <p className="mt-1 text-xs text-red-600">{errors.address}</p>}
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-4 py-2 text-sm font-medium text-slate-700 transition-colors cursor-pointer whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 disabled:opacity-60 px-5 py-2 text-sm font-semibold text-white transition-all cursor-pointer whitespace-nowrap"
            >
              {submitting
                ? 'Saving...'
                : mode === 'edit'
                ? 'Save Changes'
                : 'Add Employee'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
