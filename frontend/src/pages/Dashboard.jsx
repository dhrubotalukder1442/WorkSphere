import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  Building2,
  LayoutDashboard,
  Users,
  MapPin,
  CalendarOff,
  ClipboardList,
  Bell,
  LogOut,
  UserCheck,
  UserX,
  Clock,
  CheckCircle2,
} from 'lucide-react';

export default function Dashboard() {
  // Active tab state for sidebar navigation
  const [activeTab, setActiveTab] = useState('overview');

  // Get authenticated user details and logout function from AuthContext
  const { user, logout } = useAuth();

  // Sample summary metrics (will be replaced by live PostgreSQL API data)
  const stats = [
    { label: 'Total Employees', value: '48', icon: Users, color: 'bg-indigo-50 text-indigo-600' },
    { label: 'Present Today', value: '42', icon: UserCheck, color: 'bg-emerald-50 text-emerald-600' },
    { label: 'Absent / On Leave', value: '6', icon: UserX, color: 'bg-rose-50 text-rose-600' },
    { label: 'Pending Tasks', value: '14', icon: ClipboardList, color: 'bg-amber-50 text-amber-600' },
  ];

  const navItems = [
    { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'attendance', label: 'GPS Attendance (50m)', icon: MapPin },
    { id: 'tasks', label: 'Tasks & Workflow', icon: ClipboardList },
    { id: 'leave', label: 'Leave Requests', icon: CalendarOff },
    { id: 'employees', label: 'Employees & Roles', icon: Users },
  ];

  return (
    <div className="min-h-screen bg-slate-100 flex">
      {/* Left Sidebar */}
      <aside className="w-64 bg-slate-900 text-slate-200 flex flex-col justify-between hidden md:flex">
        <div>
          {/* Brand Logo */}
          <div className="h-16 px-6 flex items-center gap-3 border-b border-slate-800">
            <div className="w-9 h-9 bg-indigo-600 rounded-lg flex items-center justify-center text-white">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-bold text-white leading-none">WorkSphere</h1>
              <span className="text-xs text-slate-400">Workflow & HR Portal</span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="p-4 space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom User Profile & Logout */}
        <div className="p-4 border-t border-slate-800">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-white">{user?.fullName || 'User'}</p>
              <p className="text-xs text-indigo-400">{user?.roleName || 'Role'}</p>
            </div>
            <button
              onClick={logout}
              title="Logout"
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col">
        {/* Top Header */}
        <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-800 capitalize">
            {navItems.find((n) => n.id === activeTab)?.label}
          </h2>
          <div className="flex items-center gap-4">
            <span className="text-xs font-medium bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full">
              Office Radius: 50m Active
            </span>
            <button className="relative p-2 text-slate-500 hover:bg-slate-100 rounded-full cursor-pointer">
              <Bell className="w-5 h-5" />
              <span className="w-2 h-2 bg-rose-500 rounded-full absolute top-1.5 right-1.5"></span>
            </button>
          </div>
        </header>

        {/* Dashboard Body */}
        <main className="p-6 space-y-6">
          {/* KPI Summary Cards (FR-06) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {stats.map((stat) => {
              const Icon = stat.icon;
              return (
                <div
                  key={stat.label}
                  className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex items-center justify-between"
                >
                  <div>
                    <p className="text-sm text-slate-500">{stat.label}</p>
                    <p className="text-2xl font-bold text-slate-800 mt-1">{stat.value}</p>
                  </div>
                  <div className={`w-11 h-11 rounded-lg flex items-center justify-center ${stat.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Two-Column Quick Preview Panels */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* GPS Check-In Preview Card (FR-02) */}
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-slate-800 flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-indigo-600" />
                  Daily GPS Attendance
                </h3>
                <span className="text-xs text-slate-500 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> 09:00 AM - 05:00 PM
                </span>
              </div>
              <p className="text-sm text-slate-600 mb-5">
                Verify your GPS coordinates within the 50-meter office zone to record daily check-in or check-out.
              </p>
              <div className="flex gap-3">
                <button className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium py-2.5 rounded-lg transition-colors cursor-pointer">
                  GPS Check-In
                </button>
                <button className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium py-2.5 rounded-lg transition-colors cursor-pointer">
                  GPS Check-Out
                </button>
              </div>
            </div>

            {/* Active Workflow Tasks Preview Card (FR-04) */}
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-slate-800 flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  Recent Workflow Tasks
                </h3>
                <span className="text-xs font-medium text-indigo-600">3 Active</span>
              </div>
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-100">
                  <div>
                    <p className="text-sm font-medium text-slate-800">Prepare Monthly Attendance Report</p>
                    <p className="text-xs text-slate-500">Priority: High • Due: Dec 18</p>
                  </div>
                  <span className="text-xs font-medium bg-amber-100 text-amber-700 px-2.5 py-1 rounded-full">
                    In Progress
                  </span>
                </div>
                <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-100">
                  <div>
                    <p className="text-sm font-medium text-slate-800">Verify Office GPS Radius Calibration</p>
                    <p className="text-xs text-slate-500">Priority: Medium • Due: Dec 20</p>
                  </div>
                  <span className="text-xs font-medium bg-emerald-100 text-emerald-700 px-2.5 py-1 rounded-full">
                    Completed
                  </span>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}