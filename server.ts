import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import {
  SESSION_TTL_MS,
  generateSessionToken,
  hashPassword,
  hashSessionToken,
  verifyPassword,
} from './server/auth.ts';
import { db, initializeDatabase } from './server/db.ts';
import {
  computeDashboardMetrics,
  sanitizeText,
  validateAdminSetupInput,
  validateDepartmentInput,
  validateEmployeeInput,
} from './src/shared/validation.ts';
import type { AdminUser, Department, Employee } from './src/types.ts';

initializeDatabase();

interface AuthenticatedRequest extends Request {
  admin?: AdminUser;
  tokenHash?: string;
}

interface AdminRow {
  id: number;
  username: string;
  email: string;
  full_name: string;
  password_hash: string;
  created_at: string;
  updated_at: string;
}

interface EmployeeRow {
  id: number;
  employee_id: string;
  full_name: string;
  email: string;
  phone: string;
  department_id: number;
  department_name: string;
  department_code: string;
  designation: string;
  salary: number;
  joining_date: string;
  address: string;
  created_at: string;
  updated_at: string;
}

interface DepartmentRow {
  id: number;
  name: string;
  code: string;
  description: string;
  employee_count: number;
  total_payroll: number;
  created_at: string;
  updated_at: string;
}

function mapAdminRow(row: AdminRow): AdminUser {
  return {
    id: row.id,
    username: row.username,
    email: row.email,
    fullName: row.full_name,
    createdAt: row.created_at,
  };
}

function mapEmployeeRow(row: EmployeeRow): Employee {
  return {
    id: row.id,
    employeeId: row.employee_id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    departmentId: row.department_id,
    departmentName: row.department_name,
    departmentCode: row.department_code,
    designation: row.designation,
    salary: row.salary,
    joiningDate: row.joining_date,
    address: row.address,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapDepartmentRow(row: DepartmentRow): Department {
  return {
    id: row.id,
    name: row.name,
    code: row.code,
    description: row.description,
    employeeCount: row.employee_count,
    totalPayroll: row.total_payroll,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function createSessionForAdmin(adminId: number): string {
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_MS).toISOString();
  const token = generateSessionToken();
  const tokenHash = hashSessionToken(token);

  db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(now.toISOString());
  db.prepare(
    'INSERT INTO sessions (token_hash, admin_id, expires_at, created_at) VALUES (?, ?, ?, ?)'
  ).run(tokenHash, adminId, expiresAt, now.toISOString());

  return token;
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || typeof header !== 'string') return null;
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) return null;
  return token.trim();
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }

  const tokenHash = hashSessionToken(token);
  const nowIso = new Date().toISOString();

  const row = db
    .prepare(
      `SELECT a.id, a.username, a.email, a.full_name, a.password_hash, a.created_at, a.updated_at
       FROM sessions s
       JOIN admins a ON a.id = s.admin_id
       WHERE s.token_hash = ? AND s.expires_at > ?`
    )
    .get(tokenHash, nowIso) as AdminRow | undefined;

  if (!row) {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    return;
  }

  req.admin = mapAdminRow(row);
  req.tokenHash = tokenHash;
  next();
}

function safeTimingEqualStrings(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export function createApp() {
  const app = express();
  app.set('trust proxy', true);
  app.disable('x-powered-by');

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  // --- Authentication Routes ---

  app.get('/api/auth/status', (_req, res) => {
    const envPasswordConfigured = Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.trim().length > 0);
    const adminCount = (db.prepare('SELECT COUNT(*) as count FROM admins').get() as { count: number }).count;
    res.json({
      needsSetup: !envPasswordConfigured && adminCount === 0,
      envAdminConfigured: envPasswordConfigured,
    });
  });

  app.post('/api/auth/setup', (req, res) => {
    const envPasswordConfigured = Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.trim().length > 0);
    if (envPasswordConfigured) {
      res.status(409).json({ error: 'Administrator credentials are managed via server environment configuration.' });
      return;
    }

    const validation = validateAdminSetupInput(req.body ?? {});
    if (!validation.valid) {
      res.status(400).json({ error: 'Please correct the highlighted fields.', errors: validation.errors });
      return;
    }

    const { fullName, username, email, password } = validation.data;
    const now = new Date().toISOString();
    const passwordHash = hashPassword(password);

    try {
      const createdAdmin = db.transaction(() => {
        const countRow = db.prepare('SELECT COUNT(*) as count FROM admins').get() as { count: number };
        if (countRow.count > 0) {
          return null;
        }
        const result = db
          .prepare(
            `INSERT INTO admins (username, email, full_name, password_hash, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?)`
          )
          .run(username, email, fullName, passwordHash, now, now);

        return db.prepare('SELECT * FROM admins WHERE id = ?').get(Number(result.lastInsertRowid)) as AdminRow;
      })();

      if (!createdAdmin) {
        res.status(409).json({ error: 'An administrator account already exists. Please sign in.' });
        return;
      }

      const token = createSessionForAdmin(createdAdmin.id);
      res.status(201).json({
        token,
        admin: mapAdminRow(createdAdmin),
      });
    } catch (error) {
      console.error('Admin setup failed:', error);
      res.status(500).json({ error: 'Unable to complete administrator setup.' });
    }
  });

  app.post('/api/auth/login', (req, res) => {
    const identifier = sanitizeText(req.body?.identifier).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!identifier || !password) {
      res.status(400).json({ error: 'Username or email and password are required.' });
      return;
    }

    const envPassword = process.env.ADMIN_PASSWORD?.trim();
    if (envPassword && envPassword.length > 0) {
      const envEmail = (process.env.ADMIN_EMAIL?.trim() || 'admin@velocehr.io').toLowerCase();
      const matchesIdentifier =
        identifier === envEmail || identifier === 'admin';
      const matchesPassword = safeTimingEqualStrings(password, envPassword);

      if (!matchesIdentifier || !matchesPassword) {
        res.status(401).json({ error: 'Invalid administrator credentials.' });
        return;
      }

      const now = new Date().toISOString();
      let adminRow = db
        .prepare('SELECT * FROM admins WHERE LOWER(email) = ? OR LOWER(username) = ? LIMIT 1')
        .get(envEmail, 'admin') as AdminRow | undefined;

      if (!adminRow) {
        const result = db
          .prepare(
            `INSERT INTO admins (username, email, full_name, password_hash, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?)`
          )
          .run('admin', envEmail, 'System Administrator', hashPassword(envPassword), now, now);
        adminRow = db.prepare('SELECT * FROM admins WHERE id = ?').get(Number(result.lastInsertRowid)) as AdminRow;
      }

      const token = createSessionForAdmin(adminRow.id);
      res.json({ token, admin: mapAdminRow(adminRow) });
      return;
    }

    const adminRow = db
      .prepare('SELECT * FROM admins WHERE LOWER(email) = ? OR LOWER(username) = ? LIMIT 1')
      .get(identifier, identifier) as AdminRow | undefined;

    if (!adminRow || !verifyPassword(password, adminRow.password_hash)) {
      res.status(401).json({ error: 'Invalid email/username or password.' });
      return;
    }

    const token = createSessionForAdmin(adminRow.id);
    res.json({ token, admin: mapAdminRow(adminRow) });
  });

  app.post('/api/auth/logout', (req: AuthenticatedRequest, res) => {
    const token = extractBearerToken(req);
    if (token) {
      db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashSessionToken(token));
    }
    res.json({ success: true });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    res.json({ admin: req.admin });
  });

  // --- Protected Dashboard & Department Routes ---

  function queryAllDepartments(): Department[] {
    const rows = db
      .prepare(
        `SELECT d.id, d.name, d.code, d.description, d.created_at, d.updated_at,
                COUNT(e.id) as employee_count,
                COALESCE(SUM(e.salary), 0) as total_payroll
         FROM departments d
         LEFT JOIN employees e ON e.department_id = d.id
         GROUP BY d.id
         ORDER BY d.name ASC`
      )
      .all() as DepartmentRow[];

    return rows.map(mapDepartmentRow);
  }

  function queryAllEmployees(): Employee[] {
    const rows = db
      .prepare(
        `SELECT e.id, e.employee_id, e.full_name, e.email, e.phone, e.department_id,
                d.name as department_name, d.code as department_code,
                e.designation, e.salary, e.joining_date, e.address, e.created_at, e.updated_at
         FROM employees e
         JOIN departments d ON d.id = e.department_id
         ORDER BY e.created_at DESC, e.id DESC`
      )
      .all() as EmployeeRow[];

    return rows.map(mapEmployeeRow);
  }

  app.get('/api/dashboard', requireAuth, (_req, res) => {
    const departments = queryAllDepartments();
    const employees = queryAllEmployees();
    const metrics = computeDashboardMetrics(employees, departments);
    res.json(metrics);
  });

  app.get('/api/departments', requireAuth, (_req, res) => {
    res.json({ departments: queryAllDepartments() });
  });

  app.post('/api/departments', requireAuth, (req, res) => {
    const validation = validateDepartmentInput(req.body ?? {});
    if (!validation.valid) {
      res.status(400).json({ error: 'Please fix the department form errors.', errors: validation.errors });
      return;
    }

    const { name, code, description } = validation.data;
    const existing = db
      .prepare('SELECT id, name, code FROM departments WHERE LOWER(name) = LOWER(?) OR UPPER(code) = UPPER(?)')
      .get(name, code) as { id: number; name: string; code: string } | undefined;

    if (existing) {
      const errors: Record<string, string> = {};
      if (existing.name.toLowerCase() === name.toLowerCase()) {
        errors.name = 'A department with this name already exists.';
      }
      if (existing.code.toUpperCase() === code.toUpperCase()) {
        errors.code = 'A department with this code already exists.';
      }
      res.status(409).json({ error: 'Department already exists.', errors });
      return;
    }

    const now = new Date().toISOString();
    const result = db
      .prepare('INSERT INTO departments (name, code, description, created_at, updated_at) VALUES (?, ?, ?, ?, ?)')
      .run(name, code, description, now, now);

    const created = db
      .prepare(
        `SELECT d.id, d.name, d.code, d.description, d.created_at, d.updated_at,
                0 as employee_count, 0 as total_payroll
         FROM departments d WHERE d.id = ?`
      )
      .get(Number(result.lastInsertRowid)) as DepartmentRow;

    res.status(201).json({ department: mapDepartmentRow(created) });
  });

  app.delete('/api/departments/:id', requireAuth, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid department ID.' });
      return;
    }

    const dept = db.prepare('SELECT id, name FROM departments WHERE id = ?').get(id) as
      | { id: number; name: string }
      | undefined;

    if (!dept) {
      res.status(404).json({ error: 'Department not found.' });
      return;
    }

    const empCount = (
      db.prepare('SELECT COUNT(*) as count FROM employees WHERE department_id = ?').get(id) as { count: number }
    ).count;

    if (empCount > 0) {
      res.status(409).json({
        error: `Cannot delete ${dept.name} while ${empCount} employee${empCount === 1 ? ' is' : 's are'} assigned to it.`,
      });
      return;
    }

    db.prepare('DELETE FROM departments WHERE id = ?').run(id);
    res.json({ success: true });
  });

  // --- Protected Employee CRUD Routes ---

  app.get('/api/employees', requireAuth, (req, res) => {
    const search = sanitizeText(req.query.search).toLowerCase();
    const deptParam = sanitizeText(req.query.departmentId);
    const designation = sanitizeText(req.query.designation).toLowerCase();

    const conditions: string[] = [];
    const params: Array<string | number> = [];

    if (deptParam && deptParam !== 'all') {
      const deptId = Number(deptParam);
      if (Number.isInteger(deptId) && deptId > 0) {
        conditions.push('e.department_id = ?');
        params.push(deptId);
      }
    }

    if (designation && designation !== 'all') {
      conditions.push('LOWER(e.designation) = ?');
      params.push(designation);
    }

    if (search) {
      const likeTerm = `%${search}%`;
      conditions.push(
        '(LOWER(e.full_name) LIKE ? OR LOWER(e.employee_id) LIKE ? OR LOWER(e.email) LIKE ? OR LOWER(e.designation) LIKE ? OR LOWER(d.name) LIKE ?)'
      );
      params.push(likeTerm, likeTerm, likeTerm, likeTerm, likeTerm);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const rows = db
      .prepare(
        `SELECT e.id, e.employee_id, e.full_name, e.email, e.phone, e.department_id,
                d.name as department_name, d.code as department_code,
                e.designation, e.salary, e.joining_date, e.address, e.created_at, e.updated_at
         FROM employees e
         JOIN departments d ON d.id = e.department_id
         ${whereClause}
         ORDER BY e.created_at DESC, e.id DESC`
      )
      .all(...params) as EmployeeRow[];

    res.json({ employees: rows.map(mapEmployeeRow) });
  });

  app.get('/api/employees/:id', requireAuth, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid employee record ID.' });
      return;
    }

    const row = db
      .prepare(
        `SELECT e.id, e.employee_id, e.full_name, e.email, e.phone, e.department_id,
                d.name as department_name, d.code as department_code,
                e.designation, e.salary, e.joining_date, e.address, e.created_at, e.updated_at
         FROM employees e
         JOIN departments d ON d.id = e.department_id
         WHERE e.id = ?`
      )
      .get(id) as EmployeeRow | undefined;

    if (!row) {
      res.status(404).json({ error: 'Employee not found.' });
      return;
    }

    res.json({ employee: mapEmployeeRow(row) });
  });

  app.post('/api/employees', requireAuth, (req, res) => {
    const validation = validateEmployeeInput(req.body ?? {});
    if (!validation.valid) {
      res.status(400).json({ error: 'Please correct the highlighted employee fields.', errors: validation.errors });
      return;
    }

    const data = validation.data;

    const deptExists = db.prepare('SELECT id FROM departments WHERE id = ?').get(data.departmentId);
    if (!deptExists) {
      res.status(400).json({
        error: 'Selected department does not exist.',
        errors: { departmentId: 'Select a valid department.' },
      });
      return;
    }

    const duplicateId = db
      .prepare('SELECT id FROM employees WHERE UPPER(employee_id) = UPPER(?)')
      .get(data.employeeId);
    const duplicateEmail = db
      .prepare('SELECT id FROM employees WHERE LOWER(email) = LOWER(?)')
      .get(data.email);

    if (duplicateId || duplicateEmail) {
      const errors: Record<string, string> = {};
      if (duplicateId) {
        errors.employeeId = `Employee ID "${data.employeeId}" is already assigned to another employee.`;
      }
      if (duplicateEmail) {
        errors.email = `Email "${data.email}" is already registered to another employee.`;
      }
      res.status(409).json({ error: 'Duplicate employee record detected.', errors });
      return;
    }

    const now = new Date().toISOString();
    const result = db
      .prepare(
        `INSERT INTO employees (
          employee_id, full_name, email, phone, department_id, designation,
          salary, joining_date, address, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        data.employeeId,
        data.fullName,
        data.email,
        data.phone,
        data.departmentId,
        data.designation,
        data.salary,
        data.joiningDate,
        data.address,
        now,
        now
      );

    const created = db
      .prepare(
        `SELECT e.id, e.employee_id, e.full_name, e.email, e.phone, e.department_id,
                d.name as department_name, d.code as department_code,
                e.designation, e.salary, e.joining_date, e.address, e.created_at, e.updated_at
         FROM employees e
         JOIN departments d ON d.id = e.department_id
         WHERE e.id = ?`
      )
      .get(Number(result.lastInsertRowid)) as EmployeeRow;

    res.status(201).json({ employee: mapEmployeeRow(created) });
  });

  app.put('/api/employees/:id', requireAuth, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid employee record ID.' });
      return;
    }

    const existing = db.prepare('SELECT id FROM employees WHERE id = ?').get(id);
    if (!existing) {
      res.status(404).json({ error: 'Employee record not found.' });
      return;
    }

    const validation = validateEmployeeInput(req.body ?? {});
    if (!validation.valid) {
      res.status(400).json({ error: 'Please correct the highlighted employee fields.', errors: validation.errors });
      return;
    }

    const data = validation.data;

    const deptExists = db.prepare('SELECT id FROM departments WHERE id = ?').get(data.departmentId);
    if (!deptExists) {
      res.status(400).json({
        error: 'Selected department does not exist.',
        errors: { departmentId: 'Select a valid department.' },
      });
      return;
    }

    const duplicateId = db
      .prepare('SELECT id FROM employees WHERE UPPER(employee_id) = UPPER(?) AND id != ?')
      .get(data.employeeId, id);
    const duplicateEmail = db
      .prepare('SELECT id FROM employees WHERE LOWER(email) = LOWER(?) AND id != ?')
      .get(data.email, id);

    if (duplicateId || duplicateEmail) {
      const errors: Record<string, string> = {};
      if (duplicateId) {
        errors.employeeId = `Employee ID "${data.employeeId}" is already assigned to another employee.`;
      }
      if (duplicateEmail) {
        errors.email = `Email "${data.email}" is already registered to another employee.`;
      }
      res.status(409).json({ error: 'Duplicate employee record detected.', errors });
      return;
    }

    const now = new Date().toISOString();
    db.prepare(
      `UPDATE employees
       SET employee_id = ?, full_name = ?, email = ?, phone = ?, department_id = ?,
           designation = ?, salary = ?, joining_date = ?, address = ?, updated_at = ?
       WHERE id = ?`
    ).run(
      data.employeeId,
      data.fullName,
      data.email,
      data.phone,
      data.departmentId,
      data.designation,
      data.salary,
      data.joiningDate,
      data.address,
      now,
      id
    );

    const updated = db
      .prepare(
        `SELECT e.id, e.employee_id, e.full_name, e.email, e.phone, e.department_id,
                d.name as department_name, d.code as department_code,
                e.designation, e.salary, e.joining_date, e.address, e.created_at, e.updated_at
         FROM employees e
         JOIN departments d ON d.id = e.department_id
         WHERE e.id = ?`
      )
      .get(id) as EmployeeRow;

    res.json({ employee: mapEmployeeRow(updated) });
  });

  app.delete('/api/employees/:id', requireAuth, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid employee record ID.' });
      return;
    }

    const result = db.prepare('DELETE FROM employees WHERE id = ?').run(id);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Employee record not found.' });
      return;
    }

    res.json({ success: true });
  });

  return app;
}

async function startServer() {
  const app = createApp();
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`VeloceHR server listening on http://localhost:${port}`);
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}
