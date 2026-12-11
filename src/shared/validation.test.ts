import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeDashboardMetrics,
  filterEmployees,
  sanitizeText,
  validateAdminSetupInput,
  validateDepartmentInput,
  validateEmployeeInput,
} from './validation.ts';
import type { Department, Employee } from '../types.ts';

test('sanitizeText removes angle brackets and control characters', () => {
  assert.equal(sanitizeText('  <script>alert(1)</script> Jane Doe  '), 'scriptalert(1)/script Jane Doe');
  assert.equal(sanitizeText('Hello\u0000World'), 'HelloWorld');
});

test('validateEmployeeInput accepts valid employee payload and normalizes fields', () => {
  const result = validateEmployeeInput({
    employeeId: 'emp-204',
    fullName: 'Maya Lin',
    email: 'MAYA.LIN@COMPANY.COM',
    phone: '+1 (415) 555-0142',
    departmentId: 1,
    designation: 'Staff Engineer',
    salary: '145000',
    joiningDate: '2025-03-15',
    address: '410 Townsend St, San Francisco, CA',
  });

  assert.equal(result.valid, true);
  assert.deepEqual(result.errors, {});
  assert.equal(result.data.employeeId, 'EMP-204');
  assert.equal(result.data.email, 'maya.lin@company.com');
  assert.equal(result.data.salary, 145000);
});

test('validateEmployeeInput rejects empty fields, invalid email, invalid phone, and non-positive salary', () => {
  const result = validateEmployeeInput({
    employeeId: '',
    fullName: 'A',
    email: 'not-an-email',
    phone: '123',
    departmentId: 0,
    designation: '',
    salary: -500,
    joiningDate: '2025-02-30',
    address: '12',
  });

  assert.equal(result.valid, false);
  assert.ok(result.errors.employeeId);
  assert.ok(result.errors.fullName);
  assert.ok(result.errors.email);
  assert.ok(result.errors.phone);
  assert.ok(result.errors.departmentId);
  assert.ok(result.errors.designation);
  assert.ok(result.errors.salary);
  assert.ok(result.errors.joiningDate);
  assert.ok(result.errors.address);
});

test('validateAdminSetupInput enforces password length and matching confirmation', () => {
  const mismatch = validateAdminSetupInput({
    fullName: 'Alex Admin',
    username: 'alex.admin',
    email: 'alex@velocehr.io',
    password: 'StrongPassword1',
    confirmPassword: 'DifferentPassword1',
  });
  assert.equal(mismatch.valid, false);
  assert.ok(mismatch.errors.confirmPassword);

  const valid = validateAdminSetupInput({
    fullName: 'Alex Admin',
    username: 'alex.admin',
    email: 'alex@velocehr.io',
    password: 'StrongPassword1',
    confirmPassword: 'StrongPassword1',
  });
  assert.equal(valid.valid, true);
});

test('validateDepartmentInput validates department name and code', () => {
  const bad = validateDepartmentInput({ name: 'X', code: '!', description: '' });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.name);
  assert.ok(bad.errors.code);

  const good = validateDepartmentInput({ name: 'Engineering', code: 'eng', description: 'Core platform' });
  assert.equal(good.valid, true);
  assert.equal(good.data.code, 'ENG');
});

test('filterEmployees and computeDashboardMetrics calculate accurate results', () => {
  const departments: Department[] = [
    {
      id: 1,
      name: 'Engineering',
      code: 'ENG',
      description: 'Software',
      employeeCount: 2,
      totalPayroll: 260000,
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
    },
    {
      id: 2,
      name: 'Design',
      code: 'DES',
      description: 'UX',
      employeeCount: 1,
      totalPayroll: 110000,
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
    },
  ];

  const employees: Employee[] = [
    {
      id: 1,
      employeeId: 'EMP-1001',
      fullName: 'Liam Chen',
      email: 'liam@acme.com',
      phone: '555-0101',
      departmentId: 1,
      departmentName: 'Engineering',
      departmentCode: 'ENG',
      designation: 'Senior Engineer',
      salary: 140000,
      joiningDate: '2024-01-10',
      address: '123 Main St',
      createdAt: '2026-01-01T10:00:00Z',
      updatedAt: '2026-01-01T10:00:00Z',
    },
    {
      id: 2,
      employeeId: 'EMP-1002',
      fullName: 'Sara Ortiz',
      email: 'sara@acme.com',
      phone: '555-0102',
      departmentId: 2,
      departmentName: 'Design',
      departmentCode: 'DES',
      designation: 'Product Designer',
      salary: 110000,
      joiningDate: '2024-05-12',
      address: '456 Oak Ave',
      createdAt: '2026-01-03T10:00:00Z',
      updatedAt: '2026-01-03T10:00:00Z',
    },
    {
      id: 3,
      employeeId: 'EMP-1003',
      fullName: 'Noah Patel',
      email: 'noah@acme.com',
      phone: '555-0103',
      departmentId: 1,
      departmentName: 'Engineering',
      departmentCode: 'ENG',
      designation: 'Staff Engineer',
      salary: 120000,
      joiningDate: '2024-08-20',
      address: '789 Pine Rd',
      createdAt: '2026-01-02T10:00:00Z',
      updatedAt: '2026-01-02T10:00:00Z',
    },
  ];

  assert.equal(filterEmployees(employees, { search: 'EMP-1002' }).length, 1);
  assert.equal(filterEmployees(employees, { departmentId: 1 }).length, 2);
  assert.equal(filterEmployees(employees, { designation: 'Product Designer' }).length, 1);

  const metrics = computeDashboardMetrics(employees, departments);
  assert.equal(metrics.totalEmployees, 3);
  assert.equal(metrics.totalDepartments, 2);
  assert.equal(metrics.totalPayroll, 370000);
  assert.equal(metrics.averageSalary, 123333);
  assert.equal(metrics.recentlyAdded[0].employeeId, 'EMP-1002');
});
