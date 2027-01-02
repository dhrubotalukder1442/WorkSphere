import { useState } from 'react';
import {
  Building2, MapPin, ShieldCheck, ClipboardList, CalendarOff,
  FileCheck2, FileText, Users, ArrowRight, CheckCircle2, Lock,
  Sparkles, Clock, ChevronDown, Menu, X, Check,
} from 'lucide-react';

const metrics = [
  { value: '50m', label: 'Fixed Office GPS Radius' },
  { value: '4 Roles', label: 'Dedicated Workspace Views' },
  { value: '37 Days', label: 'Annual Leave Quota Pool' },
  { value: 'PDF', label: 'Role-Scoped Reports' },
];

const features = [
  {
    icon: MapPin,
    title: '50m GPS Attendance',
    desc: 'Employees check in and out only within the verified Head Office radius, preventing remote or proxy punches automatically.',
    color: 'bg-sky-50 text-sky-600',
  },
  {
    icon: ShieldCheck,
    title: '4-Role Access Control',
    desc: 'A single unified portal that adapts automatically for Admin, HR Manager, Team Leader, and Employee responsibilities.',
    color: 'bg-indigo-50 text-indigo-600',
  },
  {
    icon: ClipboardList,
    title: 'Focused Task Assignment',
    desc: 'Team Leaders assign one active task at a time per member with optional AI-assisted task drafting for clear expectations.',
    color: 'bg-violet-50 text-violet-600',
  },
  {
    icon: FileCheck2,
    title: 'Evidence & Rework Review',
    desc: 'Employees submit mandatory completion notes before delivery, allowing Team Leaders to approve work or send structured rework.',
    color: 'bg-amber-50 text-amber-600',
  },
  {
    icon: CalendarOff,
    title: 'Leave Quotas & HR Approval',
    desc: 'Automated tracking for Sick, Casual, and Annual leave balances with a clear remaining-quota view and HR-exclusive decisions.',
    color: 'bg-rose-50 text-rose-600',
  },
  {
    icon: FileText,
    title: 'Custom Range PDF Reports',
    desc: 'Generate clean, printable attendance, leave, and task summaries filtered by custom dates and scoped strictly to your role.',
    color: 'bg-emerald-50 text-emerald-600',
  },
];

const steps = [
  {
    num: '01',
    icon: Lock,
    title: 'Sign In to Your Role',
    desc: 'Enter your work credentials to load the exact tools and team visibility assigned to your position.',
  },
  {
    num: '02',
    icon: MapPin,
    title: 'Verify Daily Presence',
    desc: 'Punch in and out within the 50-meter office zone with instant distance feedback on screen.',
  },
  {
    num: '03',
    icon: Sparkles,
    title: 'Manage Focused Work',
    desc: 'Keep one active task in progress at a time, draft descriptions quickly, and submit completion evidence.',
  },
  {
    num: '04',
    icon: FileText,
    title: 'Review & Export PDF',
    desc: 'Approve leaves through HR, review team progress, and download clean custom-range PDF summaries.',
  },
];

const roles = [
  {
    name: 'Admin',
    dot: 'bg-slate-800',
    desc: 'Governs departments, accounts, and office location setup.',
    points: [
      'Manage departments & active user status',
      'Assign each employee to a Team Leader',
      'Update Head Office GPS coordinates (50m fixed)',
    ],
  },
  {
    name: 'HR Manager',
    dot: 'bg-emerald-500',
    desc: 'Owns leave decisions and attendance oversight.',
    points: [
      'Exclusively approve or reject leave requests',
      'Monitor Sick, Casual & Annual quota balances',
      'Track daily staff attendance & export PDF reports',
    ],
  },
  {
    name: 'Team Leader',
    dot: 'bg-amber-500',
    desc: 'Coordinates focused task delivery for their team.',
    points: [
      'Assign tasks to direct team members only',
      'Draft clear task briefs with optional AI help',
      'Review evidence notes to approve or request rework',
    ],
  },
  {
    name: 'Employee',
    dot: 'bg-indigo-500',
    desc: 'Handles daily attendance, leave, and active task work.',
    points: [
      'GPS-verified daily check-in and check-out',
      'Submit leave & check remaining quota anytime',
      'Complete active tasks with evidence notes',
    ],
  },
];

const faqs = [
  {
    q: 'What happens if an employee tries to check in outside the office?',
    a: 'WorkSphere checks distance against the fixed 50-meter Head Office radius at punch time. Any attempt outside that zone is blocked immediately with clear distance feedback.',
  },
  {
    q: 'Who is allowed to approve or reject leave requests?',
    a: 'Leave decisions are restricted exclusively to the HR Manager role. Employees and Team Leaders can apply and inspect remaining quotas (10 Sick, 12 Casual, and 15 Annual days per year).',
  },
  {
    q: 'Why can an employee only hold one unfinished task at a time?',
    a: 'The single-active-task rule prevents workload overload and keeps priorities crystal clear. A new task can be assigned once the current one is fully approved.',
  },
  {
    q: 'What report format does WorkSphere provide?',
    a: 'Authorized users can export clean, formatted PDF reports filtered by custom date ranges. Each report automatically respects the viewer’s role scope.',
  },
];

export default function LandingPage({ onSignIn }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <a href="#" className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-gradient-to-br from-indigo-600 to-violet-600 rounded-xl flex items-center justify-center text-white shadow-sm">
              <Building2 className="w-5 h-5" />
            </div>
            <span className="text-lg font-bold tracking-tight text-slate-900">WorkSphere</span>
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#features" className="hover:text-indigo-600 transition">Features</a>
            <a href="#workflow" className="hover:text-indigo-600 transition">How It Works</a>
            <a href="#roles" className="hover:text-indigo-600 transition">Roles</a>
            <a href="#faq" className="hover:text-indigo-600 transition">FAQ</a>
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
            <a href="#workflow" onClick={() => setMobileMenuOpen(false)} className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100">
              How It Works
            </a>
            <a href="#roles" onClick={() => setMobileMenuOpen(false)} className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100">
              Roles
            </a>
            <a href="#faq" onClick={() => setMobileMenuOpen(false)} className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100">
              FAQ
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
                  Verified & Organized
                </span>
              </h1>
              <p className="text-slate-300 text-sm sm:text-base lg:text-lg leading-relaxed max-w-xl">
                WorkSphere unifies 50-meter GPS attendance, role-based access, fair leave quotas, focused task delivery, and clean PDF reporting inside one calm internal workspace.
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

            {/* Operational Snapshot Card */}
            <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-3xl p-5 sm:p-6 shadow-2xl space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-indigo-200">
                  Workspace Highlights
                </span>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300 bg-emerald-500/15 px-2.5 py-1 rounded-full">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" /> Internal Portal
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:gap-3.5">
                <div className="bg-slate-900/70 border border-white/10 rounded-2xl p-3.5 sm:p-4">
                  <p className="text-[11px] sm:text-xs text-slate-400">GPS Geofence</p>
                  <p className="text-xl sm:text-2xl font-bold mt-1">50m</p>
                  <p className="text-[10px] sm:text-[11px] text-sky-300 mt-1">Fixed office zone</p>
                </div>
                <div className="bg-slate-900/70 border border-white/10 rounded-2xl p-3.5 sm:p-4">
                  <p className="text-[11px] sm:text-xs text-slate-400">Access Roles</p>
                  <p className="text-xl sm:text-2xl font-bold mt-1">4 Portals</p>
                  <p className="text-[10px] sm:text-[11px] text-indigo-300 mt-1">Single dashboard</p>
                </div>
                <div className="bg-slate-900/70 border border-white/10 rounded-2xl p-3.5 sm:p-4">
                  <p className="text-[11px] sm:text-xs text-slate-400">Active Task Rule</p>
                  <p className="text-xl sm:text-2xl font-bold mt-1">1 Max</p>
                  <p className="text-[10px] sm:text-[11px] text-emerald-300 mt-1">Zero overload</p>
                </div>
                <div className="bg-slate-900/70 border border-white/10 rounded-2xl p-3.5 sm:p-4">
                  <p className="text-[11px] sm:text-xs text-slate-400">Annual Quotas</p>
                  <p className="text-xl sm:text-2xl font-bold mt-1">10 / 12 / 15</p>
                  <p className="text-[10px] sm:text-[11px] text-amber-300 mt-1">Sick, Casual, Annual</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-[11px] text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-emerald-400" /> On-demand GPS check only
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-emerald-400" /> HR-exclusive leave decisions
                </span>
              </div>
            </div>
          </div>

          <div className="absolute -right-24 -top-24 w-96 h-96 bg-indigo-500/20 rounded-full blur-3xl" />
          <div className="absolute -left-24 -bottom-24 w-96 h-96 bg-violet-500/15 rounded-full blur-3xl" />
        </section>

        {/* Key Metrics Strip */}
        <section className="bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 grid grid-cols-2 lg:grid-cols-4 gap-6 text-center">
            {metrics.map((m) => (
              <div key={m.label} className="space-y-1">
                <p className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">{m.value}</p>
                <p className="text-xs font-medium text-slate-500">{m.label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
          <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-14">
            <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">Core Capabilities</p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-2">
              Everything needed to run daily operations
            </h2>
            <p className="text-slate-600 text-sm mt-2 leading-relaxed">
              Replace scattered spreadsheets, paper leave slips, and informal chat approvals with one consistent workflow platform.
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

        {/* How It Works */}
        <section id="workflow" className="bg-slate-900 text-white py-16 sm:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-14">
              <p className="text-xs font-bold uppercase tracking-wider text-indigo-300">How It Works</p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mt-2">
                Simple workflow from check-in to sign-off
              </h2>
              <p className="text-slate-400 text-sm mt-2">
                Four clear steps keep teams aligned without unnecessary administrative friction.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {steps.map((s) => {
                const Icon = s.icon;
                return (
                  <div
                    key={s.num}
                    className="bg-white/5 border border-white/10 rounded-2xl p-6 space-y-4 hover:bg-white/10 transition"
                  >
                    <div className="flex items-center justify-between">
                      <div className="w-10 h-10 rounded-xl bg-indigo-500/20 text-indigo-300 flex items-center justify-center">
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="text-xs font-bold tracking-widest text-slate-500">{s.num}</span>
                    </div>
                    <h3 className="font-semibold text-white">{s.title}</h3>
                    <p className="text-xs text-slate-300 leading-relaxed">{s.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Roles Section */}
        <section id="roles" className="bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
            <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-14">
              <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">Role-Based Access</p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-2">
                One dashboard, tailored to four roles
              </h2>
              <p className="text-slate-600 text-sm mt-2">
                Every account sees only the actions, records, and reports relevant to its responsibilities.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
              {roles.map((r) => (
                <div key={r.name} className="bg-slate-50 rounded-2xl border border-slate-200 p-6 flex flex-col gap-4">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className={`w-2.5 h-2.5 rounded-full ${r.dot}`} />
                      <h3 className="font-bold text-slate-900 flex items-center gap-1.5">
                        <Users className="w-4 h-4 text-slate-500" /> {r.name}
                      </h3>
                    </div>
                    <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">{r.desc}</p>
                  </div>
                  <ul className="space-y-2.5 pt-1">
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

        {/* FAQ Section */}
        <section id="faq" className="max-w-4xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
          <div className="text-center mb-10 sm:mb-12">
            <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">Common Questions</p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-2">
              Quick answers before you sign in
            </h2>
          </div>

          <div className="space-y-3">
            {faqs.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="w-full px-5 sm:px-6 py-4 flex items-center justify-between text-left gap-4 cursor-pointer"
                  >
                    <span className="text-sm font-semibold text-slate-900">{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 sm:px-6 pb-4 text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Pre-Footer Call to Action */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-16 sm:pb-20">
          <div className="bg-gradient-to-r from-indigo-600 to-violet-600 rounded-3xl px-6 py-10 sm:px-12 sm:py-12 flex flex-col md:flex-row items-center justify-between gap-6 text-white shadow-lg">
            <div className="space-y-2 text-center md:text-left max-w-xl">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-100">
                <Clock className="w-3.5 h-3.5" /> Ready for daily operations
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                Access your WorkSphere portal
              </h2>
              <p className="text-sm text-indigo-100 leading-relaxed">
                Log in with your assigned role to mark attendance, manage leave quotas, track active tasks, or export PDF reports.
              </p>
            </div>
            <button
              type="button"
              onClick={onSignIn}
              className="shrink-0 inline-flex items-center gap-2 bg-white text-indigo-700 hover:bg-indigo-50 text-sm font-bold px-6 py-3.5 rounded-xl shadow-sm transition cursor-pointer"
            >
              Sign In Now <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      </main>

      {/* Clean, Balanced Footer */}
      <footer className="bg-slate-950 text-slate-400 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10">
          {/* Brand Column */}
          <div className="space-y-4 lg:col-span-4">
            <a href="#" className="flex items-center gap-2.5 w-fit">
              <div className="w-9 h-9 bg-gradient-to-br from-indigo-600 to-violet-600 rounded-xl flex items-center justify-center text-white shadow-sm">
                <Building2 className="w-5 h-5" />
              </div>
              <span className="text-lg font-bold tracking-tight text-white">WorkSphere</span>
            </a>
            <p className="text-sm leading-relaxed text-slate-400 max-w-xs">
              An internal Employee & Workflow Management System designed for verified attendance, fair leave tracking, and focused task execution.
            </p>
            <p className="inline-flex items-center gap-2 text-xs font-medium text-emerald-400">
              <span className="w-2 h-2 rounded-full bg-emerald-400" /> Internal Operations Portal
            </p>
          </div>

          {/* Navigation */}
          <div className="space-y-3.5 lg:col-span-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">Navigation</h4>
            <ul className="space-y-2.5 text-sm">
              <li><a href="#features" className="hover:text-white transition">Features</a></li>
              <li><a href="#workflow" className="hover:text-white transition">How It Works</a></li>
              <li><a href="#roles" className="hover:text-white transition">User Roles</a></li>
              <li><a href="#faq" className="hover:text-white transition">FAQ</a></li>
            </ul>
          </div>

          {/* Core Modules */}
          <div className="space-y-3.5 lg:col-span-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">Core Modules</h4>
            <ul className="space-y-2.5 text-sm">
              <li><a href="#features" className="hover:text-white transition">50m GPS Attendance</a></li>
              <li><a href="#features" className="hover:text-white transition">Leave & Quota Control</a></li>
              <li><a href="#features" className="hover:text-white transition">Task & Evidence Review</a></li>
              <li><a href="#features" className="hover:text-white transition">Custom Range PDF Reports</a></li>
            </ul>
          </div>

          {/* Portal Access */}
          <div className="space-y-3.5 lg:col-span-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">Portal Access</h4>
            <p className="text-sm text-slate-400 leading-relaxed">
              Sign in with your assigned account to open your personalized workspace.
            </p>
            <button
              type="button"
              onClick={onSignIn}
              className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition cursor-pointer"
            >
              Sign In to Portal <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Bottom Legal Bar */}
        <div className="border-t border-slate-800/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
            <p>© {new Date().getFullYear()} WorkSphere. All rights reserved.</p>
            <p>Employee & Workflow Management System</p>
          </div>
        </div>
      </footer>
    </div>
  );
}