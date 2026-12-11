import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';

const dataDir = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'ems.db');
export const db = new Database(dbPath);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function initializeDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS admins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL UNIQUE,
      full_name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      token_hash TEXT NOT NULL UNIQUE,
      admin_id INTEGER NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS departments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      code TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS employees (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      employee_id TEXT NOT NULL UNIQUE,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT NOT NULL,
      department_id INTEGER NOT NULL,
      designation TEXT NOT NULL,
      salary REAL NOT NULL CHECK (salary > 0),
      joining_date TEXT NOT NULL,
      address TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE RESTRICT
    );

    CREATE INDEX IF NOT EXISTS idx_employees_department ON employees(department_id);
    CREATE INDEX IF NOT EXISTS idx_employees_created_at ON employees(created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);
  `);

  const deptCountRow = db.prepare('SELECT COUNT(*) as count FROM departments').get() as { count: number };
  if (deptCountRow.count === 0) {
    seedInitialData();
  }
}

function seedInitialData(): void {
  const now = new Date().toISOString();

  const departments = [
    { name: 'Engineering', code: 'ENG', description: 'Core platform architecture, backend systems, and infrastructure.' },
    { name: 'Product Design', code: 'DES', description: 'User experience, interface systems, and product research.' },
    { name: 'People Operations', code: 'PPL', description: 'Talent acquisition, employee relations, and workplace culture.' },
    { name: 'Finance & Legal', code: 'FIN', description: 'Financial planning, payroll compliance, and corporate governance.' },
    { name: 'Revenue & Growth', code: 'REV', description: 'Enterprise partnerships, sales engineering, and market expansion.' },
    { name: 'Customer Success', code: 'CSM', description: 'Client onboarding, technical support, and account retention.' },
  ];

  const insertDept = db.prepare(`
    INSERT INTO departments (name, code, description, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?)
  `);

  const insertEmp = db.prepare(`
    INSERT INTO employees (
      employee_id, full_name, email, phone, department_id, designation,
      salary, joining_date, address, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const seedTx = db.transaction(() => {
    const deptIdByCode = new Map<string, number>();
    for (const dept of departments) {
      const info = insertDept.run(dept.name, dept.code, dept.description, now, now);
      deptIdByCode.set(dept.code, Number(info.lastInsertRowid));
    }

    const employees = [
      {
        employeeId: 'EMP-1001',
        fullName: 'Aarav Mehta',
        email: 'aarav.mehta@velocehr.io',
        phone: '+1 (415) 890-2140',
        deptCode: 'ENG',
        designation: 'Principal Systems Architect',
        salary: 168000,
        joiningDate: '2023-04-12',
        address: '540 Howard St, Apt 14B, San Francisco, CA 94105',
        createdAt: '2026-11-12T09:00:00.000Z',
      },
      {
        employeeId: 'EMP-1002',
        fullName: 'Clara Lindqvist',
        email: 'clara.lindqvist@velocehr.io',
        phone: '+1 (415) 890-3318',
        deptCode: 'DES',
        designation: 'Lead Product Designer',
        salary: 142000,
        joiningDate: '2023-08-01',
        address: '218 Valencia St, San Francisco, CA 94103',
        createdAt: '2026-11-18T11:30:00.000Z',
      },
      {
        employeeId: 'EMP-1003',
        fullName: 'Marcus Holloway',
        email: 'marcus.holloway@velocehr.io',
        phone: '+1 (312) 442-8910',
        deptCode: 'ENG',
        designation: 'Senior Backend Engineer',
        salary: 149000,
        joiningDate: '2024-01-15',
        address: '320 N Sangamon St, Chicago, IL 60607',
        createdAt: '2026-11-24T14:15:00.000Z',
      },
      {
        employeeId: 'EMP-1004',
        fullName: 'Priya Nair',
        email: 'priya.nair@velocehr.io',
        phone: '+1 (206) 712-4509',
        deptCode: 'PPL',
        designation: 'HR Operations Manager',
        salary: 118000,
        joiningDate: '2024-03-04',
        address: '1420 Terry Ave, Seattle, WA 98101',
        createdAt: '2026-11-28T10:00:00.000Z',
      },
      {
        employeeId: 'EMP-1005',
        fullName: 'Daniel Okafor',
        email: 'daniel.okafor@velocehr.io',
        phone: '+1 (646) 530-9124',
        deptCode: 'FIN',
        designation: 'Corporate Controller',
        salary: 154000,
        joiningDate: '2024-05-20',
        address: '88 Greenwich St, New York, NY 10006',
        createdAt: '2026-12-01T16:45:00.000Z',
      },
      {
        employeeId: 'EMP-1006',
        fullName: 'Sofia Alvarez',
        email: 'sofia.alvarez@velocehr.io',
        phone: '+1 (512) 649-1823',
        deptCode: 'REV',
        designation: 'Enterprise Account Executive',
        salary: 132000,
        joiningDate: '2024-09-09',
        address: '701 Brazos St, Austin, TX 78701',
        createdAt: '2026-12-04T08:20:00.000Z',
      },
      {
        employeeId: 'EMP-1007',
        fullName: 'Hannah Brooks',
        email: 'hannah.brooks@velocehr.io',
        phone: '+1 (617) 391-7745',
        deptCode: 'CSM',
        designation: 'Solutions Onboarding Lead',
        salary: 112000,
        joiningDate: '2025-02-10',
        address: '125 High St, Boston, MA 02110',
        createdAt: '2026-12-06T13:10:00.000Z',
      },
      {
        employeeId: 'EMP-1008',
        fullName: 'Kenji Takahashi',
        email: 'kenji.takahashi@velocehr.io',
        phone: '+1 (415) 704-6621',
        deptCode: 'ENG',
        designation: 'Security Infrastructure Engineer',
        salary: 158000,
        joiningDate: '2025-06-02',
        address: '950 Harrison St, San Francisco, CA 94107',
        createdAt: '2026-12-08T17:05:00.000Z',
      },
    ];

    for (const emp of employees) {
      const deptId = deptIdByCode.get(emp.deptCode);
      if (deptId) {
        insertEmp.run(
          emp.employeeId,
          emp.fullName,
          emp.email,
          emp.phone,
          deptId,
          emp.designation,
          emp.salary,
          emp.joiningDate,
          emp.address,
          emp.createdAt,
          emp.createdAt
        );
      }
    }
  });

  seedTx();
}
