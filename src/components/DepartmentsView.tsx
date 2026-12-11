import { useState, type FormEvent } from 'react';
import { ArrowRight, Plus, Trash2 } from 'lucide-react';
import { ApiError } from '../api/client.ts';
import { validateDepartmentInput } from '../shared/validation.ts';
import type { Department, ValidationErrors } from '../types.ts';

interface DepartmentsViewProps {
  departments: Department[];
  onCreateDepartment: (payload: { name: string; code: string; description: string }) => Promise<void>;
  onDeleteDepartment: (id: number) => Promise<void>;
  onFilterEmployeesByDepartment: (deptId: number) => void;
}

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

export function DepartmentsView({
  departments,
  onCreateDepartment,
  onDeleteDepartment,
  onFilterEmployeesByDepartment,
}: DepartmentsViewProps) {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [actionError, setActionError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setActionError('');

    const validation = validateDepartmentInput({ name, code, description });
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      await onCreateDepartment(validation.data);
      setName('');
      setCode('');
      setDescription('');
    } catch (err) {
      if (err instanceof ApiError) {
        setActionError(err.message);
        if (err.errors) setErrors(err.errors);
      } else {
        setActionError('Unable to create department.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(dept: Department) {
    setActionError('');
    try {
      await onDeleteDepartment(dept.id);
    } catch (err) {
      if (err instanceof ApiError) {
        setActionError(err.message);
      } else {
        setActionError('Unable to delete department.');
      }
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Departments</h2>
        <p className="text-sm text-slate-500">
          Organize workforce teams, track department payroll allocation, and register new business units.
        </p>
      </div>

      {actionError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {actionError}
        </div>
      )}

      {/* Add Department Form */}
      <section aria-label="Create department" className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
        <h3 className="text-base font-bold text-slate-900 mb-4">Register New Department</h3>
        <form onSubmit={handleSubmit} noValidate className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
          <div className="md:col-span-4">
            <label htmlFor="dept-name" className="block text-xs font-medium text-slate-700 mb-1">
              Department Name
            </label>
            <input
              id="dept-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Data Science"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
            />
            {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name}</p>}
          </div>

          <div className="md:col-span-2">
            <label htmlFor="dept-code" className="block text-xs font-medium text-slate-700 mb-1">
              Code
            </label>
            <input
              id="dept-code"
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="DSC"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-mono text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
            />
            {errors.code && <p className="mt-1 text-xs text-red-600">{errors.code}</p>}
          </div>

          <div className="md:col-span-4">
            <label htmlFor="dept-desc" className="block text-xs font-medium text-slate-700 mb-1">
              Description
            </label>
            <input
              id="dept-desc"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Applied analytics and machine learning."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
            />
            {errors.description && <p className="mt-1 text-xs text-red-600">{errors.description}</p>}
          </div>

          <div className="md:col-span-2 md:pt-5">
            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 disabled:opacity-60 px-4 py-2 text-sm font-semibold text-white cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{submitting ? 'Adding...' : 'Add'}</span>
            </button>
          </div>
        </form>
      </section>

      {/* Department Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {departments.map((dept) => (
          <article
            key={dept.id}
            className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-mono font-semibold text-indigo-700">{dept.code}</p>
                  <h3 className="text-base font-bold text-slate-900 mt-0.5">{dept.name}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(dept)}
                  aria-label={`Delete ${dept.name} department`}
                  title={
                    dept.employeeCount > 0
                      ? 'Reassign employees before deleting'
                      : `Delete ${dept.name}`
                  }
                  className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                {dept.description || 'No description provided.'}
              </p>
            </div>

            <div className="mt-5 pt-4 border-t border-slate-200 flex items-center justify-between gap-3">
              <div className="text-xs text-slate-500 font-mono tabular-nums">
                <span className="font-semibold text-slate-900">{dept.employeeCount}</span>{' '}
                {dept.employeeCount === 1 ? 'staff' : 'staff'} ·{' '}
                <span className="font-semibold text-slate-900">
                  {currencyFormatter.format(dept.totalPayroll)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onFilterEmployeesByDepartment(dept.id)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer whitespace-nowrap"
              >
                <span>View Team</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
