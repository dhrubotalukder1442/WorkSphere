import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import AdminPanel from '../components/AdminPanel';
import AttendanceCard from '../components/AttendanceCard';
import HRPanel from '../components/HRPanel';
import LeaveModule from '../components/LeaveModule';
import TaskModule from '../components/TaskModule';
import ReportsPanel from '../components/ReportsPanel';
import {
  Building2, LayoutDashboard, Users, MapPin, CalendarOff,
  ClipboardList, Bell, LogOut, UserCheck, UserX, Clock,
  CheckCircle2, FileCheck2, Sliders, BarChart3, Trash2, Power, X,
  Search, ChevronRight, Sparkles, Menu,
} from 'lucide-react';

// Helper: extract up to 2 uppercase initials from full name
function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase() || '')
    .join('') || 'U';
}

// Role visual badge & dot themes
const roleTheme = {
  Admin: { badge: 'bg-slate-100 text-slate-800 border-slate-200', dot: 'bg-slate-700', avatar: 'bg-slate-800 text-white' },
  'HR Manager': { badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500', avatar: 'bg-emerald-600 text-white' },
  'Team Leader': { badge: 'bg-amber-50 text-amber-700 border-amber-200', dot: 'bg-amber-500', avatar: 'bg-amber-500 text-white' },
  Employee: { badge: 'bg-indigo-50 text-indigo-700 border-indigo-200', dot: 'bg-indigo-500', avatar: 'bg-indigo-600 text-white' },
};

export default function Dashboard() {
  const { user, logout } = useAuth();
  const role = user?.roleName || 'Employee';

  const roleNavConfig = {
    Admin: [
      { id: 'overview', label: 'Admin Dashboard', icon: LayoutDashboard },
      { id: 'employees', label: 'Employees & Roles', icon: Users },
      { id: 'gps_settings', label: 'Office GPS (50m)', icon: Sliders },
      { id: 'reports', label: 'System Reports', icon: BarChart3 },
    ],
    'HR Manager': [
      { id: 'overview', label: 'HR Dashboard', icon: LayoutDashboard },
      { id: 'attendance', label: 'GPS Check-In / Out', icon: MapPin },
      { id: 'employees', label: 'Employee Profiles', icon: Users },
      { id: 'leave', label: 'Leave Approvals', icon: CalendarOff },
      { id: 'exceptions', label: 'Attendance Exceptions', icon: FileCheck2 },
      { id: 'reports', label: 'HR Reports', icon: BarChart3 },
    ],
    'Team Leader': [
      { id: 'overview', label: 'Team Leader Panel', icon: LayoutDashboard },
      { id: 'tasks', label: 'Tasks & Workflow', icon: ClipboardList },
      { id: 'leave', label: 'My Leave Requests', icon: CalendarOff },
      { id: 'attendance', label: 'My GPS Attendance', icon: MapPin },
      { id: 'reports', label: 'Team Reports', icon: BarChart3 },
    ],
    Employee: [
      { id: 'overview', label: 'Employee Portal', icon: LayoutDashboard },
      { id: 'attendance', label: 'GPS Check-In / Out', icon: MapPin },
      { id: 'tasks', label: 'My Assigned Tasks', icon: ClipboardList },
      { id: 'leave', label: 'Apply for Leave', icon: CalendarOff },
    ],
  };

  const navItems = roleNavConfig[role] || roleNavConfig.Employee;
  const [activeTab, setActiveTab] = useState(() => {
  const params = new URLSearchParams(window.location.search);
  return params.get('tab') || 'overview';
});
  const [statsData, setStatsData] = useState(null);
  const [adminOverview, setAdminOverview] = useState(null);
  const [adminFilter, setAdminFilter] = useState('all'); // 'all' | 'present' | 'absent' | roleName | null
  const [searchQuery, setSearchQuery] = useState('');
  const [adminMessage, setAdminMessage] = useState('');
  const [notifications, setNotifications] = useState([]);
  const [showNotif, setShowNotif] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const loadDashboardData = async () => {
    try {
      const requests = [
        api.get('/employees/stats'),
        api.get('/reports/notifications'),
      ];
      if (role === 'Admin') {
        requests.push(api.get('/employees/admin-overview'));
      }
      const [statsRes, notifRes, overviewRes] = await Promise.all(requests);
      setStatsData(statsRes.data);
      setNotifications(notifRes.data);
      if (overviewRes) setAdminOverview(overviewRes.data);
    } catch {
      // Fail silently if token expired
    }
  };

 useEffect(() => {
    const url = new URL(window.location.href);
    if (activeTab === 'overview') {
      url.searchParams.delete('tab');
    } else {
      url.searchParams.set('tab', activeTab);
    }
    window.history.replaceState(null, '', url.toString());
    loadDashboardData();
  }, [activeTab]);

  // Mark notification as read (if unread), navigate to related tab, and close dropdown
  const handleNotificationClick = async (n) => {
    if (!n.isRead) {
      try {
        await api.put(`/reports/notifications/${n.notificationId}/read`);
      } catch {
        // Continue navigation even if marking read fails
      }
    }

    const text = `${n.title || ''} ${n.message || ''}`.toLowerCase();
    const availableTabs = navItems.map((item) => item.id);

    let targetTab = 'overview';
    if (text.includes('leave')) {
      targetTab = availableTabs.includes('leave')
        ? 'leave'
        : availableTabs.includes('reports')
        ? 'reports'
        : 'overview';
    } else if (text.includes('task')) {
      targetTab = availableTabs.includes('tasks')
        ? 'tasks'
        : availableTabs.includes('reports')
        ? 'reports'
        : 'overview';
    } else if (text.includes('attendance')) {
      targetTab = availableTabs.includes('exceptions')
        ? 'exceptions'
        : availableTabs.includes('attendance')
        ? 'attendance'
        : 'overview';
    }

    setShowNotif(false);
    setActiveTab(targetTab);
    loadDashboardData();
  };

  // Admin quick actions inside Overview table(assign team leader, toggle status, delete employee)
  const handleAdminAssignTeamLeader = async (employeeId, newTeamLeaderId) => {
    try {
      await api.put(`/employees/${employeeId}`, {
        teamLeaderId: newTeamLeaderId === '' ? null : Number(newTeamLeaderId),
      });
      setAdminMessage('Team Leader assignment updated.');
      loadDashboardData();
    } catch (err) {
      setAdminMessage(err.response?.data?.error || 'Failed to update Team Leader.');
    }
  };

  const handleAdminToggleStatus = async (emp) => {
    const nextStatus = emp.status === 'Active' ? 'Inactive' : 'Active';
    try {
      await api.put(`/employees/${emp.employeeId}`, { status: nextStatus });
      setAdminMessage(`${emp.fullName} is now ${nextStatus}.`);
      loadDashboardData();
    } catch (err) {
      setAdminMessage(err.response?.data?.error || 'Failed to update status.');
    }
  };

  const handleAdminDelete = async (emp) => {
    if (!window.confirm(`Delete ${emp.fullName}?`)) return;
    try {
      await api.delete(`/employees/${emp.employeeId}`);
      setAdminMessage(`${emp.fullName} deleted.`);
      loadDashboardData();
    } catch (err) {
      setAdminMessage(err.response?.data?.error || 'Failed to delete employee.');
    }
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const formattedDate = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const roleStatsConfig = {
    Admin: [
      { label: 'Total Employees', value: statsData?.totalEmployees ?? 0, icon: Users, color: 'bg-indigo-600 text-white shadow-indigo-200', ring: 'border-indigo-200', filterKey: 'all' },
      { label: 'Present Today', value: statsData?.presentToday ?? 0, icon: UserCheck, color: 'bg-emerald-600 text-white shadow-emerald-200', ring: 'border-emerald-200', filterKey: 'present' },
      { label: 'Absent / Leave', value: statsData?.absentToday ?? 0, icon: UserX, color: 'bg-rose-600 text-white shadow-rose-200', ring: 'border-rose-200', filterKey: 'absent' },
      { label: 'Office Radius', value: `${statsData?.radiusMeters ?? 50}m`, icon: MapPin, color: 'bg-sky-600 text-white shadow-sky-200', ring: 'border-sky-200', goTab: 'gps_settings' },
    ],
    'HR Manager': [
      { label: 'Present Today', value: statsData?.presentToday ?? 0, icon: UserCheck, color: 'bg-emerald-600 text-white shadow-emerald-200', goTab: 'exceptions' },
      { label: 'Pending Leaves', value: statsData?.pendingLeaves ?? 0, icon: CalendarOff, color: 'bg-amber-500 text-white shadow-amber-200', goTab: 'leave' },
      { label: 'Total Staff', value: statsData?.totalEmployees ?? 0, icon: Users, color: 'bg-indigo-600 text-white shadow-indigo-200', goTab: 'employees' },
      { label: 'Absent Today', value: statsData?.absentToday ?? 0, icon: UserX, color: 'bg-rose-600 text-white shadow-rose-200', goTab: 'exceptions' },
    ],
    'Team Leader': [
      { label: 'Active Tasks', value: statsData?.pendingTasks ?? 0, icon: ClipboardList, color: 'bg-indigo-600 text-white shadow-indigo-200', goTab: 'tasks' },
      { label: 'Completed Tasks', value: statsData?.completedTasks ?? 0, icon: CheckCircle2, color: 'bg-emerald-600 text-white shadow-emerald-200', goTab: 'tasks' },
      { label: 'Pending Leaves', value: statsData?.pendingLeaves ?? 0, icon: CalendarOff, color: 'bg-amber-500 text-white shadow-amber-200', goTab: 'leave' },
      { label: 'Present Today', value: statsData?.presentToday ?? 0, icon: UserCheck, color: 'bg-sky-600 text-white shadow-sky-200', goTab: 'reports' },
    ],
    Employee: [
      { label: 'Today Status', value: statsData?.myTodayStatus ?? 'Not Checked In', icon: Clock, color: 'bg-amber-500 text-white shadow-amber-200', goTab: 'attendance' },
      { label: 'My Pending Tasks', value: statsData?.myPendingTasks ?? 0, icon: ClipboardList, color: 'bg-indigo-600 text-white shadow-indigo-200', goTab: 'tasks' },
      { label: 'Completed Tasks', value: statsData?.myCompletedTasks ?? 0, icon: CheckCircle2, color: 'bg-emerald-600 text-white shadow-emerald-200', goTab: 'tasks' },
      { label: 'Unread Alerts', value: unreadCount, icon: Bell, color: 'bg-sky-600 text-white shadow-sky-200' },
    ],
  };

  const stats = roleStatsConfig[role] || roleStatsConfig.Employee;

  // Filtered list for Admin Overview table
  const allEmployees = adminOverview?.allEmployees || [];
  const teamLeaders = allEmployees.filter((e) => e.role?.roleName === 'Team Leader');
  const roleNamesOrder = ['Admin', 'HR Manager', 'Team Leader', 'Employee'];

  const getFilteredAdminEmployees = () => {
    if (!adminOverview || !adminFilter) return [];
    let list = adminOverview.allEmployees;
    if (adminFilter === 'present') list = adminOverview.presentEmployees;
    else if (adminFilter === 'absent') list = adminOverview.absentEmployees;
    else if (adminFilter !== 'all') {
      list = adminOverview.allEmployees.filter((e) => e.role?.roleName === adminFilter);
    }
    const q = searchQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (e) =>
        e.fullName.toLowerCase().includes(q) ||
        e.email.toLowerCase().includes(q) ||
        (e.department || '').toLowerCase().includes(q)
    );
  };

  const filteredList = getFilteredAdminEmployees();

  return (
    <div className="h-screen overflow-hidden bg-slate-50 text-slate-900 flex">
      {/* Lock outer layout to viewport height so sidebar never scrolls */}
      {/* Sidebar */}
      <aside className="w-64 h-full shrink-0 bg-slate-950 text-slate-200 flex-col justify-between hidden md:flex border-r border-slate-800/80 overflow-y-auto">
        <div>
          <div className="h-16 px-5 flex items-center gap-3 border-b border-slate-800/80">
            <div className="w-9 h-9 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-xl flex items-center justify-center text-white shadow-md shadow-indigo-900/40">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-bold text-white tracking-tight leading-none">WorkSphere</h1>
              <span className="text-[11px] text-slate-400">{role} Workspace</span>
            </div>
          </div>

          <div className="px-4 pt-5 pb-2">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 px-3 mb-2">
              Navigation
            </p>
            <nav className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer ${
                      active
                        ? 'bg-indigo-600 text-white shadow-md shadow-indigo-950/50'
                        : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="w-4 h-4" />
                      {item.label}
                    </span>
                    {active && <ChevronRight className="w-3.5 h-3.5 opacity-80" />}
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        <div className="p-4 m-3 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-bold flex items-center justify-center shrink-0">
              {getInitials(user?.fullName)}
            </div>
            <div className="truncate">
              <p className="text-xs font-semibold text-white truncate">{user?.fullName}</p>
              <p className="text-[11px] text-indigo-400 truncate">{role}</p>
            </div>
          </div>
          <button
            onClick={logout}
            title="Logout"
            className="p-2 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition cursor-pointer shrink-0"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Mobile Slide-Over Navigation Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div className="fixed inset-0 bg-slate-950/60" onClick={() => setMobileNavOpen(false)} />
          <aside className="relative w-64 max-w-[80vw] bg-slate-950 text-slate-200 flex flex-col justify-between z-10 shadow-2xl">
            <div>
              <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800/80">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-xl flex items-center justify-center text-white">
                    <Building2 className="w-4 h-4" />
                  </div>
                  <span className="font-bold text-white">WorkSphere</span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-white cursor-pointer"
                  aria-label="Close Navigation"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="p-4 space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(item.id);
                        setMobileNavOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium cursor-pointer ${
                        active ? 'bg-indigo-600 text-white' : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      {item.label}
                    </button>
                  );
                })}
              </nav>
            </div>
            <div className="p-4 border-t border-slate-800 flex items-center justify-between">
              <div className="truncate">
                <p className="text-xs font-semibold text-white truncate">{user?.fullName}</p>
                <p className="text-[11px] text-indigo-400">{role}</p>
              </div>
              <button type="button" onClick={logout} className="p-2 text-slate-400 hover:text-rose-400 cursor-pointer" title="Logout">
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 h-full overflow-y-auto flex flex-col min-w-0">
        <header className="h-16 bg-white/90 backdrop-blur border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="md:hidden p-2 -ml-2 text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
              aria-label="Open Navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h2 className="text-base sm:text-lg font-semibold text-slate-900 tracking-tight truncate">
              {navItems.find((n) => n.id === activeTab)?.label || 'Dashboard'}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-flex text-xs font-medium text-slate-500">
              {formattedDate}
            </span>
            <span className={`text-xs font-semibold px-3 py-1 rounded-full border ${roleTheme[role]?.badge || roleTheme.Employee.badge}`}>
              {role}
            </span>
            <button
              onClick={() => setShowNotif(!showNotif)}
              className="relative p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition cursor-pointer"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="min-w-[18px] h-[18px] px-1 bg-rose-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center absolute -top-0.5 -right-0.5">
                  {unreadCount}
                </span>
              )}
            </button>
          </div>

          {showNotif && (
            <div className="absolute right-3 sm:right-6 top-16 w-[calc(100vw-1.5rem)] sm:w-80 bg-white border border-slate-200 rounded-2xl shadow-xl p-4 z-50 space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-slate-800">Notifications</p>
                <span className="text-[11px] font-medium text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full">
                  {unreadCount} unread
                </span>
              </div>
              <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
                {notifications.map((n) => (
                  <div
                    key={n.notificationId}
                    onClick={() => handleNotificationClick(n)}
                    className={`p-3 rounded-xl text-xs cursor-pointer border transition ${
                      n.isRead
                        ? 'bg-slate-50 border-slate-100 text-slate-500 hover:bg-slate-100'
                        : 'bg-indigo-50/70 border-indigo-100 text-slate-800 hover:bg-indigo-50'
                    }`}
                  >
                    <p className="font-semibold text-slate-900">{n.title}</p>
                    <p className="mt-0.5 leading-relaxed">{n.message}</p>
                  </div>
                ))}
                {notifications.length === 0 && (
                  <p className="text-xs text-slate-500 py-4 text-center">No notifications yet.</p>
                )}
              </div>
            </div>
          )}
        </header>

        <main className="p-4 sm:p-6 max-w-7xl w-full mx-auto space-y-6">
          {activeTab === 'overview' && role === 'HR Manager' ? (
            <HRPanel />
          ) : activeTab === 'overview' ? (
            <>
              {/* Hero Greeting Banner */}
              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 shadow-md">
                <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-indigo-300 mb-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      {role} Command Center
                    </div>
                    <h3 className="text-2xl font-bold tracking-tight">
                      Welcome back, {user?.fullName}
                    </h3>
                    {(role === 'HR Manager' || role === 'Team Leader') && (
                      <button
                        type="button"
                        onClick={() => setActiveTab('attendance')}
                        className="mt-3 inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 border border-white/15 px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer"
                      >
                        <span
                          className={`w-2 h-2 rounded-full ${
                            statsData?.myTodayStatus === 'Not Checked In' || !statsData?.myTodayStatus
                              ? 'bg-rose-400'
                              : 'bg-emerald-400'
                          }`}
                        />
                        My Attendance Today: {statsData?.myTodayStatus ?? 'Not Checked In'} →
                      </button>
                    )}
                  </div>
                  {role === 'Admin' && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('employees')}
                      className="self-start sm:self-center bg-white text-slate-900 hover:bg-indigo-50 text-xs font-semibold px-4 py-2.5 rounded-xl shadow-sm transition cursor-pointer"
                    >
                      + Add New Employee
                    </button>
                  )}
                </div>
                <div className="absolute -right-10 -top-10 w-44 h-44 bg-indigo-500/20 rounded-full blur-2xl" />
                <div className="absolute -left-10 -bottom-12 w-44 h-44 bg-violet-500/15 rounded-full blur-2xl" />
              </div>

              {/* Elevated KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {stats.map((stat) => {
                  const Icon = stat.icon;
                  const isClickable = Boolean(stat.filterKey || stat.goTab);
                  const isActiveCard = stat.filterKey && adminFilter === stat.filterKey;

                  return (
                    <button
                      key={stat.label}
                      type="button"
                      disabled={!isClickable}
                      onClick={() => {
                        if (stat.goTab) setActiveTab(stat.goTab);
                        else if (stat.filterKey) setAdminFilter(stat.filterKey);
                      }}
                      className={`group text-left bg-white rounded-2xl border p-5 flex items-start justify-between transition-all duration-200 ${
                        isClickable ? 'cursor-pointer hover:-translate-y-0.5 hover:shadow-md' : 'cursor-default'
                      } ${
                        isActiveCard
                          ? 'border-indigo-500 ring-2 ring-indigo-100 shadow-sm'
                          : 'border-slate-200/90 shadow-xs'
                      }`}
                    >
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                          {stat.label}
                        </p>
                        <p className="text-3xl font-bold text-slate-900 mt-2 tabular-nums">
                          {stat.value}
                        </p>
                        {isClickable && (
                          <p className="text-xs text-indigo-600 mt-2 font-medium inline-flex items-center gap-0.5 group-hover:gap-1.5 transition-all">
                            {stat.goTab === 'gps_settings' ? 'Configure GPS' : 'View details'}
                            <ChevronRight className="w-3.5 h-3.5" />
                          </p>
                        )}
                      </div>
                      <div className={`w-11 h-11 rounded-xl flex items-center justify-center shadow-sm ${stat.color}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Admin Role Breakdown + Clickable Employee Directory */}
              {role === 'Admin' && adminOverview && (
                <div className="space-y-4">
                  {/* Role-wise count pills */}
                  <div className="bg-white rounded-2xl border border-slate-200/90 p-3 flex flex-wrap items-center justify-between gap-3 shadow-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setAdminFilter('all')}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                          adminFilter === 'all'
                            ? 'bg-slate-900 text-white shadow-sm'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        All Staff ({adminOverview.allEmployees.length})
                      </button>
                      {roleNamesOrder.map((rName) => {
                        const isSelected = adminFilter === rName;
                        const theme = roleTheme[rName] || roleTheme.Employee;
                        return (
                          <button
                            key={rName}
                            type="button"
                            onClick={() => setAdminFilter(rName)}
                            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-2 border transition cursor-pointer ${
                              isSelected
                                ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                                : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300'
                            }`}
                          >
                            <span className={`w-2 h-2 rounded-full ${isSelected ? 'bg-white' : theme.dot}`} />
                            {rName}
                            <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'}`}>
                              {adminOverview.roleCounts?.[rName] ?? 0}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="relative w-full sm:w-64">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="Search name, email, dept..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                      />
                    </div>
                  </div>

                  {adminMessage && (
                    <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2.5 rounded-xl text-sm flex items-center justify-between">
                      <span>{adminMessage}</span>
                      <button onClick={() => setAdminMessage('')} className="cursor-pointer"><X className="w-4 h-4" /></button>
                    </div>
                  )}

                  {adminFilter && (
                    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
                      <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
                        <div>
                          <h3 className="font-semibold text-slate-900 text-sm">
                            {adminFilter === 'all'
                              ? 'All Employees'
                              : adminFilter === 'present'
                              ? 'Present Today'
                              : adminFilter === 'absent'
                              ? 'Absent / Not Checked In Today'
                              : `${adminFilter} Members`}
                          </h3>
                          <p className="text-xs text-slate-500">
                            Showing {filteredList.length} record{filteredList.length !== 1 ? 's' : ''}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setAdminFilter(null)}
                          className="text-xs font-medium text-slate-500 hover:text-slate-800 bg-white border border-slate-200 px-2.5 py-1 rounded-lg cursor-pointer flex items-center gap-1"
                        >
                          <X className="w-3.5 h-3.5" /> Close
                        </button>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                          <thead className="bg-slate-50/80 text-slate-500 text-xs uppercase tracking-wider border-b border-slate-100">
                            <tr>
                              <th className="px-6 py-3 font-semibold">Employee</th>
                              <th className="px-5 py-3 font-semibold">Department</th>
                              <th className="px-5 py-3 font-semibold">Role</th>
                              <th className="px-5 py-3 font-semibold">Today</th>
                              <th className="px-5 py-3 font-semibold">Team Leader</th>
                              <th className="px-6 py-3 font-semibold text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {filteredList.map((emp) => {
                              const rName = emp.role?.roleName || 'Employee';
                              const theme = roleTheme[rName] || roleTheme.Employee;
                              const isAbsent = emp.todayStatus === 'Absent';
                              const isSelf = emp.employeeId === user?.employeeId;
                              return (
                                <tr key={emp.employeeId} className="hover:bg-indigo-50/30 transition-colors">
                                  <td className="px-6 py-3.5">
                                    <div className="flex items-center gap-3">
                                      <div className={`w-9 h-9 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${theme.avatar}`}>
                                        {getInitials(emp.fullName)}
                                      </div>
                                      <div>
                                        <p className="font-semibold text-slate-900 leading-tight">{emp.fullName}</p>
                                        <p className="text-xs text-slate-500 mt-0.5">{emp.email}</p>
                                      </div>
                                    </div>
                                  </td>
                                  <td className="px-5 py-3.5">
                                    <p className="text-xs font-medium text-slate-800">{emp.department}</p>
                                    <p className="text-[11px] text-slate-500">{emp.designation}</p>
                                  </td>
                                  <td className="px-5 py-3.5">
                                    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border ${theme.badge}`}>
                                      <span className={`w-1.5 h-1.5 rounded-full ${theme.dot}`} />
                                      {rName}
                                    </span>
                                  </td>
                                  <td className="px-5 py-3.5">
                                    <span
                                      className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full ${
                                        isAbsent
                                          ? 'bg-rose-50 text-rose-700'
                                          : 'bg-emerald-50 text-emerald-700'
                                      }`}
                                    >
                                      <span className={`w-1.5 h-1.5 rounded-full ${isAbsent ? 'bg-rose-500' : 'bg-emerald-500'}`} />
                                      {emp.todayStatus || 'Absent'}
                                    </span>
                                  </td>
                                  <td className="px-5 py-3.5">
                                    {rName === 'Employee' ? (
                                      <select
                                        value={emp.teamLeaderId ?? ''}
                                        onChange={(e) => handleAdminAssignTeamLeader(emp.employeeId, e.target.value)}
                                        className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                                      >
                                        <option value="">Unassigned</option>
                                        {teamLeaders.map((tl) => (
                                          <option key={tl.employeeId} value={tl.employeeId}>
                                            {tl.fullName}
                                          </option>
                                        ))}
                                      </select>
                                    ) : (
                                      <span className="text-xs text-slate-400">—</span>
                                    )}
                                  </td>
                                  <td className="px-6 py-3.5 text-right">
                                    {isSelf ? (
                                      <span className="inline-flex text-[11px] font-semibold bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-full">
                                        You
                                      </span>
                                    ) : (
                                      <div className="inline-flex items-center gap-1.5">
                                        <button
                                          type="button"
                                          onClick={() => handleAdminToggleStatus(emp)}
                                          title={emp.status === 'Active' ? 'Deactivate' : 'Activate'} //Acctive or Deactive button color
                                          className={`p-1.5 rounded-lg text-white shadow-sm transition cursor-pointer ${
                                            emp.status === 'Active'
                                              ? 'bg-emerald-600 hover:bg-emerald-700'
                                              : 'bg-rose-600 hover:bg-rose-700'
                                          }`}
                                        >
                                          <Power className="w-3.5 h-3.5" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleAdminDelete(emp)}
                                          title="Delete"
                                          className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                            {filteredList.length === 0 && (
                              <tr>
                                <td colSpan={6} className="px-6 py-8 text-center text-sm text-slate-500">
                                  No employees match this filter.
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          ) : null}

          {activeTab === 'employees' && <AdminPanel showGpsOnly={false} />}
          {activeTab === 'gps_settings' && <AdminPanel showGpsOnly={true} />}
          {activeTab === 'attendance' && <AttendanceCard />}
          {activeTab === 'exceptions' && <HRPanel />}
          {activeTab === 'leave' && <LeaveModule />}
          {activeTab === 'tasks' && <TaskModule />}
          {activeTab === 'reports' && <ReportsPanel />}
        </main>
      </div>
    </div>
  );
}