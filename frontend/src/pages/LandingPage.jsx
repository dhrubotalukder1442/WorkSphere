import { useState } from 'react';
import {
  Building2, MapPin, ShieldCheck, ClipboardList, CalendarOff,
  FileCheck2, BarChart3, Users, ArrowRight, CheckCircle2, Lock, Database,
  Menu, X,
} from 'lucide-react';

const features = [
  {
    icon: MapPin,
    title: '50m GPS Attendance',
    desc: 'Employees check in and out only within the Head Office radius using server-side Haversine verification.',
    color: 'bg-sky-50 text-sky-600',
  },
  {
    icon: ShieldCheck,
    title: '4-Role RBAC Dashboard',
    desc: 'A single dynamic workspace tailored for Admin, HR Manager, Team Leader, and Employee roles.',
    color: 'bg-indigo-50 text-indigo-600',
  },
  {
    icon: ClipboardList,
    title: 'Team-Scoped Tasks',
    desc: 'Team Leaders assign and review tasks strictly for employees assigned under their hierarchy.',
    color: 'bg-violet-50 text-violet-600',
  },
  {
    icon: FileCheck2,
    title: 'Immutable Audit Trail',
    desc: 'Manual HR attendance corrections execute inside Prisma transactions with mandatory reason logs.',
    color: 'bg-amber-50 text-amber-600',
  },
  {
    icon: CalendarOff,
    title: 'Leave Approvals',
    desc: 'Streamlined Sick, Casual, and Annual leave applications with instant manager notifications.',
    color: 'bg-rose-50 text-rose-600',
  },
  {
    icon: BarChart3,
    title: 'Live Reports & CSV',
    desc: 'Real-time PostgreSQL analytics on worked hours, task completion, and one-click CSV export.',
    color: 'bg-emerald-50 text-emerald-600',
  },
];

const roles = [
  {
    name: 'Admin',
    dot: 'bg-slate-800',
    points: ['Manage employees & RBAC roles', 'Assign employees to Team Leaders', 'Configure Office GPS & 50m radius'],
  },
  {
    name: 'HR Manager',
    dot: 'bg-emerald-500',
    points: ['Review & approve leave requests', 'Perform audit-logged corrections', 'Track daily staff attendance & reports'],
  },
  {
    name: 'Team Leader',
    dot: 'bg-amber-500',
    points: ['Assign tasks to own team members', 'Approve work or request rework', 'Review team leave requests'],
  },
  {
    name: 'Employee',
    dot: 'bg-indigo-500',
    points: ['GPS-verified daily check-in/out', 'Track worked hours & task progress', 'Apply for leave & receive alerts'],
  },
];

const techStack = ['React + Vite', 'Tailwind CSS v4', 'Node.js & Express', 'Prisma ORM 6', 'PostgreSQL 18', 'JWT + bcrypt'];

export default function LandingPage({ onSignIn }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-gradient-to-br from-indigo-600 to-violet-600 rounded-xl flex items-center justify-center text-white shadow-sm">
              <Building2 className="w-5 h-5" />
            </div>
            <span className="text-lg font-bold tracking-tight text-slate-900">WorkSphere</span>
          </div>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#features" className="hover:text-indigo-600 transition">Features</a>
            <a href="#roles" className="hover:text-indigo-600 transition">Roles</a>
            <a href="#stack" className="hover:text-indigo-600 transition">Tech Stack</a>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onSignIn}
              className="hidden sm:inline-flex items-center gap-1.5 bg-slate-900 hover:bg-indigo-600 text-white text-sm font-semibold px-4 py-2 rounded-xl transition cursor-pointer"
            >
              Sign In <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded-xl text-slate-700 hover:bg-slate-100 cursor-pointer"
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Nav */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2 shadow-lg">
            <a href="#features" onClick={() => setMobileMenuOpen(false)} className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100">
              Features
            </a>
            <a href="#roles" onClick={() => setMobileMenuOpen(false)} className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100">
              Roles
            </a>
            <a href="#stack" onClick={() => setMobileMenuOpen(false)} className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100">
              Tech Stack
            </a>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onSignIn();
              }}
              className="w-full mt-2 inline-flex items-center justify-center gap-1.5 bg-indigo-600 text-white text-sm font-semibold px-4 py-2.5 rounded-xl cursor-pointer"
            >
              Sign In <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 text-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20 lg:py-28 grid lg:grid-cols-2 gap-10 lg:gap-12 items-center relative z-10">
            <div className="space-y-5 sm:space-y-6">
              <div className="inline-flex items-center gap-2 bg-white/10 border border-white/15 text-indigo-200 text-[11px] sm:text-xs font-semibold px-3.5 py-1.5 rounded-full">
                <Lock className="w-3.5 h-3.5 shrink-0" /> Employee & Workflow Management System
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight">
                Smart Workforce Control,{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-300 to-sky-300">
                  GPS-Verified & Audited
                </span>
              </h1>
              <p className="text-slate-300 text-sm sm:text-base lg:text-lg leading-relaxed max-w-xl">
                WorkSphere brings 50-meter geofenced attendance, role-based access control, team-scoped task workflows, and real-time PostgreSQL reporting into one unified workspace.
              </p>
              <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 pt-2">
                <button
                  type="button"
                  onClick={onSignIn}
                  className="inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold px-6 py-3.5 rounded-xl shadow-lg shadow-indigo-950/50 transition cursor-pointer"
                >
                  Open Workspace <ArrowRight className="w-4 h-4" />
                </button>
                <a
                  href="#features"
                  className="inline-flex items-center justify-center gap-2 bg-white/10 hover:bg-white/15 border border-white/15 text-white text-sm font-semibold px-6 py-3.5 rounded-xl transition"
                >
                  Explore Features
                </a>
              </div>
            </div>

            {/* Live Architecture Preview Card */}
            <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-3xl p-5 sm:p-6 shadow-2xl space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-indigo-200">
                  System Highlights
                </span>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300 bg-emerald-500/15 px-2.5 py-1 rounded-full">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" /> Full-Stack Live
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:gap-3.5">
                <div className="bg-slate-900/70 border border-white/10 rounded-2xl p-3.5 sm:p-4">
                  <p className="text-[11px] sm:text-xs text-slate-400">GPS Geofence</p>
                  <p className="text-xl sm:text-2xl font-bold mt-1">50m</p>
                  <p className="text-[10px] sm:text-[11px] text-sky-300 mt-1">Haversine verified</p>
                </div>
                <div className="bg-slate-900/70 border border-white/10 rounded-2xl p-3.5 sm:p-4">
                  <p className="text-[11px] sm:text-xs text-slate-400">Access Roles</p>
                  <p className="text-xl sm:text-2xl font-bold mt-1">4 RBAC</p>
                  <p className="text-[10px] sm:text-[11px] text-indigo-300 mt-1">Single dashboard</p>
                </div>
                <div className="bg-slate-900/70 border border-white/10 rounded-2xl p-3.5 sm:p-4">
                  <p className="text-[11px] sm:text-xs text-slate-400">Data Tables</p>
                  <p className="text-xl sm:text-2xl font-bold mt-1">8 Models</p>
                  <p className="text-[10px] sm:text-[11px] text-emerald-300 mt-1">PostgreSQL + Prisma</p>
                </div>
                <div className="bg-slate-900/70 border border-white/10 rounded-2xl p-3.5 sm:p-4">
                  <p className="text-[11px] sm:text-xs text-slate-400">Audit Safety</p>
                  <p className="text-xl sm:text-2xl font-bold mt-1">ACID</p>
                  <p className="text-[10px] sm:text-[11px] text-amber-300 mt-1">Prisma $transaction</p>
                </div>
              </div>
            </div>
          </div>

          <div className="absolute -right-24 -top-24 w-96 h-96 bg-indigo-500/20 rounded-full blur-3xl" />
          <div className="absolute -left-24 -bottom-24 w-96 h-96 bg-violet-500/15 rounded-full blur-3xl" />
        </section>

        {/* Features Section */}
        <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
          <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-14">
            <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">Core Capabilities</p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-2">
              Everything needed to run your organization
            </h2>
            <p className="text-slate-600 text-sm mt-2">
              Built end-to-end with verified GPS check-ins, strict role guards, and live reporting.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {features.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all"
                >
                  <div className={`w-11 h-11 rounded-xl flex items-center justify-center mb-4 ${f.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-semibold text-slate-900">{f.title}</h3>
                  <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Roles Section */}
        <section id="roles" className="bg-white border-y border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
            <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-14">
              <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">Role-Based Access</p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-2">
                One dashboard, tailored to four roles
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
              {roles.map((r) => (
                <div key={r.name} className="bg-slate-50 rounded-2xl border border-slate-200 p-6 space-y-4">
                  <div className="flex items-center gap-2.5">
                    <span className={`w-2.5 h-2.5 rounded-full ${r.dot}`} />
                    <h3 className="font-bold text-slate-900 flex items-center gap-1.5">
                      <Users className="w-4 h-4 text-slate-500" /> {r.name}
                    </h3>
                  </div>
                  <ul className="space-y-2.5">
                    {r.points.map((pt) => (
                      <li key={pt} className="flex items-start gap-2 text-xs text-slate-600 leading-relaxed">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Tech Stack Section */}
        <section id="stack" className="max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-16">
          <div className="flex flex-col items-center text-center gap-5">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
              <Database className="w-4 h-4 text-indigo-600" /> Built With Modern Stack
            </div>
            <div className="flex flex-wrap justify-center gap-2.5 sm:gap-3">
              {techStack.map((tech) => (
                <span
                  key={tech}
                  className="px-3.5 sm:px-4 py-2 rounded-full bg-white border border-slate-200 text-xs font-semibold text-slate-700 shadow-xs"
                >
                  {tech}
                </span>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Complete Multi-Column Footer */}
      <footer className="bg-slate-950 text-slate-400 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Brand Column */}
          <div className="space-y-3 sm:col-span-2 lg:col-span-1">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 bg-gradient-to-br from-indigo-600 to-violet-600 rounded-xl flex items-center justify-center text-white">
                <Building2 className="w-5 h-5" />
              </div>
              <span className="text-base font-bold text-white">WorkSphere</span>
            </div>
            <p className="text-xs leading-relaxed text-slate-400 max-w-xs">
              A full-stack Employee & Workflow Management System featuring 50m GPS attendance, role-based access control, and immutable audit logging.
            </p>
          </div>

          {/* Quick Links */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">Navigation</h4>
            <ul className="space-y-2 text-xs">
              <li><a href="#features" className="hover:text-white transition">Features</a></li>
              <li><a href="#roles" className="hover:text-white transition">User Roles</a></li>
              <li><a href="#stack" className="hover:text-white transition">Tech Stack</a></li>
              <li>
                <button type="button" onClick={onSignIn} className="hover:text-white transition cursor-pointer">
                  Workspace Login
                </button>
              </li>
            </ul>
          </div>

          {/* Modules */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">Modules</h4>
            <ul className="space-y-2 text-xs">
              <li>50m GPS Attendance</li>
              <li>Team-Scoped Tasks</li>
              <li>Leave Requests & Approvals</li>
              <li>Exception Audit Logs</li>
            </ul>
          </div>

          {/* CTA */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">Get Started</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Sign in with your assigned role to access your personalized WorkSphere portal.
            </p>
            <button
              type="button"
              onClick={onSignIn}
              className="inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition cursor-pointer"
            >
              Sign In to Portal <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="border-t border-slate-800/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-500">
            <p>© {new Date().getFullYear()} WorkSphere. All rights reserved.</p>
            <p>Built with React, Express, Prisma & PostgreSQL</p>
          </div>
        </div>
      </footer>
    </div>
  );
}