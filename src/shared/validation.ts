import type { Department, Employee, EmployeePayload, ValidationErrors } from '../types.ts';

/**
 * Strips dangerous control characters and angle brackets to mitigate XSS
 * when rendering user-supplied strings across clients or exports.
 */
export function sanitizeText(value: unknown): string {
  if (typeof value !== 'string') {
    return '';
  }
  return value
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/[<>]/g, '')
    .trim();
}

export function isValidEmail(email: string): boolean {
  if (!email || email.length > 254) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

export function isValidPhone(phone: string): boolean {
  if (!phone) return false;
  const cleaned = phone.trim();
  if (!/^[+\d()\s-]{7,20}$/.test(cleaned)) return false;
  const digits = cleaned.replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15;
}

export function isValidEmployeeId(employeeId: string): boolean {
  return /^[A-Za-z0-9][A-Za-z0-9_-]{1,23}$/.test(employeeId);
}

export function isValidDateString(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [year, month, day] = dateStr.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

export interface SanitizedEmployeeInput {
  employeeId: string;
  fullName: string;
  email: string;
  phone: string;
  departmentId: number;
  designation: string;
  salary: number;
  joiningDate: string;
  address: string;
}

export function validateEmployeeInput(raw: Partial<EmployeePayload>): {
  valid: boolean;
  errors: ValidationErrors;
  data: SanitizedEmployeeInput;
} {
  const errors: ValidationErrors = {};

  const employeeId = sanitizeText(raw.employeeId).toUpperCase();
  const fullName = sanitizeText(raw.fullName);
  const email = sanitizeText(raw.email).toLowerCase();
  const phone = sanitizeText(raw.phone);
  const designation = sanitizeText(raw.designation);
  const joiningDate = sanitizeText(raw.joiningDate);
  const address = sanitizeText(raw.address);
  const departmentId = Number(raw.departmentId);

  const rawSalary =
    typeof raw.salary === 'string' ? raw.salary.replace(/,/g, '').trim() : raw.salary;
  const salary = rawSalary === '' || rawSalary === null || rawSalary === undefined ? NaN : Number(rawSalary);

  if (!employeeId) {
    errors.employeeId = 'Employee ID is required.';
  } else if (!isValidEmployeeId(employeeId)) {
    errors.employeeId = 'Use 2–24 letters, numbers, hyphens, or underscores (e.g., EMP-1042).';
  }

  if (!fullName) {
    errors.fullName = 'Full name is required.';
  } else if (fullName.length < 2 || fullName.length > 100) {
    errors.fullName = 'Full name must be between 2 and 100 characters.';
  }

  if (!email) {
    errors.email = 'Email address is required.';
  } else if (!isValidEmail(email)) {
    errors.email = 'Enter a valid work email address.';
  }

  if (!phone) {
    errors.phone = 'Phone number is required.';
  } else if (!isValidPhone(phone)) {
    errors.phone = 'Enter a valid phone number (7–15 digits).';
  }

  if (!Number.isInteger(departmentId) || departmentId <= 0) {
    errors.departmentId = 'Select a valid department.';
  }

  if (!designation) {
    errors.designation = 'Designation is required.';
  } else if (designation.length < 2 || designation.length > 80) {
    errors.designation = 'Designation must be between 2 and 80 characters.';
  }

  if (!Number.isFinite(salary) || salary <= 0) {
    errors.salary = 'Enter a valid annual salary greater than 0.';
  } else if (salary > 10000000) {
    errors.salary = 'Salary cannot exceed 10,000,000.';
  }

  if (!joiningDate) {
    errors.joiningDate = 'Joining date is required.';
  } else if (!isValidDateString(joiningDate)) {
    errors.joiningDate = 'Enter a valid date in YYYY-MM-DD format.';
  }

  if (!address) {
    errors.address = 'Address is required.';
  } else if (address.length < 5 || address.length > 240) {
    errors.address = 'Address must be between 5 and 240 characters.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data: {
      employeeId,
      fullName,
      email,
      phone,
      departmentId,
      designation,
      salary: Number.isFinite(salary) ? Math.round(salary * 100) / 100 : 0,
      joiningDate,
      address,
    },
  };
}

export function validateAdminSetupInput(raw: {
  fullName?: string;
  username?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}): {
  valid: boolean;
  errors: ValidationErrors;
  data: {
    fullName: string;
    username: string;
    email: string;
    password: string;
  };
} {
  const errors: ValidationErrors = {};
  const fullName = sanitizeText(raw.fullName);
  const username = sanitizeText(raw.username).toLowerCase();
  const email = sanitizeText(raw.email).toLowerCase();
  const password = typeof raw.password === 'string' ? raw.password : '';
  const confirmPassword = typeof raw.confirmPassword === 'string' ? raw.confirmPassword : '';

  if (!fullName || fullName.length < 2) {
    errors.fullName = 'Administrator full name is required (min 2 characters).';
  }

  if (!username || !/^[a-z0-9._-]{3,32}$/.test(username)) {
    errors.username = 'Username must be 3–32 characters (letters, numbers, dot, underscore, hyphen).';
  }

  if (!email || !isValidEmail(email)) {
    errors.email = 'Enter a valid administrator email address.';
  }

  if (!password || password.length < 8) {
    errors.password = 'Password must be at least 8 characters long.';
  }

  if (raw.confirmPassword !== undefined && password !== confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data: { fullName, username, email, password },
  };
}

export function validateDepartmentInput(raw: {
  name?: string;
  code?: string;
  description?: string;
}): {
  valid: boolean;
  errors: ValidationErrors;
  data: { name: string; code: string; description: string };
} {
  const errors: ValidationErrors = {};
  const name = sanitizeText(raw.name);
  const code = sanitizeText(raw.code).toUpperCase();
  const description = sanitizeText(raw.description);

  if (!name || name.length < 2 || name.length > 60) {
    errors.name = 'Department name must be between 2 and 60 characters.';
  }

  if (!code || !/^[A-Z0-9-]{2,10}$/.test(code)) {
    errors.code = 'Department code must be 2–10 uppercase letters or numbers (e.g., ENG).';
  }

  if (description.length > 180) {
    errors.description = 'Description cannot exceed 180 characters.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data: { name, code, description },
  };
}

export function filterEmployees(
  employees: Employee[],
  options: {
    search?: string;
    departmentId?: number | 'all';
    designation?: string;
  }
): Employee[] {
  const query = (options.search ?? '').trim().toLowerCase();
  const deptFilter = options.departmentId ?? 'all';
  const desigFilter = (options.designation ?? '').trim().toLowerCase();

  return employees.filter((emp) => {
    if (deptFilter !== 'all' && emp.departmentId !== deptFilter) {
      return false;
    }
    if (desigFilter && desigFilter !== 'all' && emp.designation.toLowerCase() !== desigFilter) {
      return false;
    }
    if (!query) return true;
    return (
      emp.fullName.toLowerCase().includes(query) ||
      emp.employeeId.toLowerCase().includes(query) ||
      emp.email.toLowerCase().includes(query) ||
      emp.departmentName.toLowerCase().includes(query) ||
      emp.designation.toLowerCase().includes(query)
    );
  });
}

export function computeDashboardMetrics(
  employees: Employee[],
  departments: Department[]
): {
  totalEmployees: number;
  totalDepartments: number;
  totalPayroll: number;
  averageSalary: number;
  recentlyAdded: Employee[];
  departmentBreakdown: Array<{
    id: number;
    name: string;
    code: string;
    count: number;
    payroll: number;
  }>;
} {
  const totalEmployees = employees.length;
  const totalDepartments = departments.length;
  const totalPayroll = employees.reduce((sum, emp) => sum + emp.salary, 0);
  const averageSalary = totalEmployees > 0 ? Math.round(totalPayroll / totalEmployees) : 0;

  const recentlyAdded = [...employees]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id - a.id)
    .slice(0, 5);

  const countByDept = new Map<number, { count: number; payroll: number }>();
  for (const emp of employees) {
    const entry = countByDept.get(emp.departmentId) ?? { count: 0, payroll: 0 };
    entry.count += 1;
    entry.payroll += emp.salary;
    countByDept.set(emp.departmentId, entry);
  }

  const departmentBreakdown = departments
    .map((dept) => {
      const stats = countByDept.get(dept.id) ?? { count: 0, payroll: 0 };
      return {
        id: dept.id,
        name: dept.name,
        code: dept.code,
        count: stats.count,
        payroll: stats.payroll,
      };
    })
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  return {
    totalEmployees,
    totalDepartments,
    totalPayroll,
    averageSalary,
    recentlyAdded,
    departmentBreakdown,
  };
}
