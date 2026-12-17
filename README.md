<<<<<<< HEAD
# VeloceHR — Employee Management System:

A full-stack, responsive Employee Management System built with React, TypeScript, Tailwind CSS, Express, and SQLite.

## Features:

- **Administrator Authentication**: First-run administrator account setup (or optional `ADMIN_EMAIL` / `ADMIN_PASSWORD` environment configuration), `scrypt` password hashing with timing-safe verification, and server-validated session tokens.
- **Employee CRUD**: Create, view, update, and delete employee records with confirmation dialogs and created/updated timestamps.
- **Search & Filtering**: Search by employee name, Employee ID, email, department, or designation, plus department, designation, and sort controls.
- **Validation & Security**: Shared client and server input validation, unique Employee ID and email enforcement, parameterized SQL queries, and input sanitization.
- **Responsive Dashboard**: Executive overview with total employees, total departments, total annual payroll, average compensation, recently added employees, and department headcount breakdown.

## Project Structure:

```text
├── server.ts                  # Express API server, auth middleware, Vite/static serving
├── server/
│   ├── auth.ts                # Password hashing (scrypt) and session token helpers
│   ├── auth.test.ts           # Unit tests for authentication helpers
│   └── db.ts                  # SQLite schema, constraints, foreign keys, seed data
├── src/
│   ├── App.tsx                # Root workspace layout, auth state, modal coordination
│   ├── types.ts               # Shared TypeScript interfaces
│   ├── api/
│   │   └── client.ts          # Typed API client with in-memory Bearer token handling
│   ├── shared/
│   │   ├── validation.ts      # Shared validation, sanitization, filtering, metrics
│   │   └── validation.test.ts # Unit tests for validation and dashboard metrics
│   └── components/
│       ├── AuthView.tsx       # First-run setup and administrator login screen
│       ├── Sidebar.tsx        # Desktop sidebar rail and mobile navigation drawer
│       ├── DashboardOverview.tsx
│       ├── EmployeeDirectory.tsx
│       ├── EmployeeTable.tsx
│       ├── DepartmentsView.tsx
│       ├── EmployeeFormModal.tsx
│       ├── EmployeeDetailModal.tsx
│       └── DeleteConfirmModal.tsx
├── index.html
├── package.json
└── vite.config.ts
```

## Installation & Execution:

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment (optional)**

   Copy `.env.example` to `.env` if you want to specify static administrator credentials (`ADMIN_EMAIL` and `ADMIN_PASSWORD`). If left unset, the application presents a one-time administrator account setup form on first launch.

3. **Run in development**

   ```bash
   npm run dev
   ```

4. **Run unit tests**

   ```bash
   npx --yes tsx --test src/shared/validation.test.ts server/auth.test.ts
   ```

5. **Build and run in production**

   ```bash
   npm run build
   npm start
   ```
=======
# Employ-Manahement-System:
>>>>>>> 1b80885ffd8558c3bebd371bbf96f127a49a1deb
