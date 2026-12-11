export interface AdminUser {
  id: number;
  username: string;
  email: string;
  fullName: string;
  createdAt: string;
}

export interface Department {
  id: number;
  name: string;
  code: string;
  description: string;
  employeeCount: number;
  totalPayroll: number;
  createdAt: string;
  updatedAt: string;
}

export interface Employee {
  id: number;
  employeeId: string;
  fullName: string;
  email: string;
  phone: string;
  departmentId: number;
  departmentName: string;
  departmentCode: string;
  designation: string;
  salary: number;
  joiningDate: string;
  address: string;
  createdAt: string;
  updatedAt: string;
}

export interface EmployeePayload {
  employeeId: string;
  fullName: string;
  email: string;
  phone: string;
  departmentId: number;
  designation: string;
  salary: number | string;
  joiningDate: string;
  address: string;
}

export interface DashboardMetrics {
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
}

export type ActiveSection = 'dashboard' | 'employees' | 'departments';

export interface ValidationErrors {
  [field: string]: string;
}
