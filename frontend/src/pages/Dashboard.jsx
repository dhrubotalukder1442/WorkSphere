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
  CheckCircle2, FileCheck2, Sliders, BarChart3,
} from 'lucide-react';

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
      { id: 'exceptions', label: 'Attendance Exceptions', icon: FileCheck2 },
      { id: 'leave', label: 'Leave Approvals', icon: CalendarOff },
      { id: 'reports', label: 'HR Reports', icon: BarChart3 },
    ],
    'Team Leader': [
      { id: 'overview', label: 'Team Leader Panel', icon: LayoutDashboard },
      { id: 'tasks', label: 'Tasks & Workflow', icon: ClipboardList },
      { id: 'leave', label: 'Team Leave Requests', icon: CalendarOff },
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
  const [activeTab, setActiveTab] = useState('overview');
  const [statsData, setStatsData] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [showNotif, setShowNotif] = useState(false);

  const loadDashboardData = async () => {
    try {
      const [statsRes, notifRes] = await Promise.all([
        api.get('/employees/stats'),
        api.get('/reports/notifications'),
      ]);
      setStatsData(statsRes.data);
      setNotifications(notifRes.data);
    } catch {
      // Fail silently if token expired
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, [activeTab]);

  const markRead = async (id) => {
    await api.put(`/reports/notifications/${id}/read`);
    loadDashboardData();
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const roleStatsConfig = {
    Admin: [
      { label: 'Total Employees', value: statsData?.totalEmployees ?? 0, icon: Users, color: 'bg-indigo-50 text-indigo-600' },
      { label: 'Present Today', value: statsData?.presentToday ?? 0, icon: UserCheck, color: 'bg-emerald-50 text-emerald-600' },
      { label: 'Absent / Leave', value: statsData?.absentToday ?? 0, icon: UserX, color: 'bg-rose-50 text-rose-600' },
      { label: 'Office Radius', value: `${statsData?.radiusMeters ?? 50}m`, icon: MapPin, color: 'bg-sky-50 text-sky-600' },
    ],
    'HR Manager': [
      { label: 'Present Today', value: statsData?.presentToday ?? 0, icon: UserCheck, color: 'bg-emerald-50 text-emerald-600' },
      { label: 'Pending Leaves', value: statsData?.pendingLeaves ?? 0, icon: CalendarOff, color: 'bg-amber-50 text-amber-600' },
      { label: 'Total Staff', value: statsData?.totalEmployees ?? 0, icon: Users, color: 'bg-indigo-50 text-indigo-600' },
      { label: 'Absent Today', value: statsData?.absentToday ?? 0, icon: UserX, color: 'bg-rose-50 text-rose-600' },
    ],
    'Team Leader': [
      { label: 'Active Tasks', value: statsData?.pendingTasks ?? 0, icon: ClipboardList, color: 'bg-indigo-50 text-indigo-600' },
      { label: 'Completed Tasks', value: statsData?.completedTasks ?? 0, icon: CheckCircle2, color: 'bg-emerald-50 text-emerald-600' },
      { label: 'Pending Leaves', value: statsData?.pendingLeaves ?? 0, icon: CalendarOff, color: 'bg-amber-50 text-amber-600' },
      { label: 'Present Today', value: statsData?.presentToday ?? 0, icon: UserCheck, color: 'bg-sky-50 text-sky-600' },
    ],
    Employee: [
      { label: 'Today Status', value: statsData?.myTodayStatus ?? 'Not Checked In', icon: Clock, color: 'bg-amber-50 text-amber-600' },
      { label: 'My Pending Tasks', value: statsData?.myPendingTasks ?? 0, icon: ClipboardList, color: 'bg-indigo-50 text-indigo-600' },
      { label: 'Completed Tasks', value: statsData?.myCompletedTasks ?? 0, icon: CheckCircle2, color: 'bg-emerald-50 text-emerald-600' },
      { label: 'Unread Alerts', value: unreadCount, icon: Bell, color: 'bg-sky-50 text-sky-600' },
    ],
  };

  const stats = roleStatsConfig[role] || roleStatsConfig.Employee;

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 flex">
      <aside className="w-64 bg-slate-900 text-slate-200 flex-col justify-between hidden md:flex">
        <div>
          <div className="h-16 px-6 flex items-center gap-3 border-b border-slate-800">
            <div className="w-9 h-9 bg-indigo-600 rounded-lg flex items-center justify-center text-white">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-bold text-white leading-none">WorkSphere</h1>
              <span className="text-xs text-slate-400">{role} Portal</span>
            </div>
          </div>
          <nav className="p-4 space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                    activeTab === item.id ? 'bg-indigo-600 text-white' : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-800 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-white">{user?.fullName}</p>
            <p className="text-xs text-indigo-400">{role}</p>
          </div>
          <button onClick={logout} title="Logout" className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg cursor-pointer">
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col">
        <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between relative">
          <h2 className="text-lg font-semibold text-slate-800">
            {navItems.find((n) => n.id === activeTab)?.label || 'Dashboard'}
          </h2>
          <div className="flex items-center gap-4">
            <span className="text-xs font-medium bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full border border-indigo-200">{role}</span>
            <button onClick={() => setShowNotif(!showNotif)} className="relative p-2 text-slate-500 hover:bg-slate-100 rounded-full cursor-pointer">
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && <span className="w-2.5 h-2.5 bg-rose-500 rounded-full absolute top-1.5 right-1.5"></span>}
            </button>
          </div>

          {showNotif && (
            <div className="absolute right-6 top-16 w-80 bg-white border border-slate-200 rounded-xl shadow-lg p-4 z-50 space-y-2">
              <p className="text-sm font-semibold text-slate-800">Notifications ({unreadCount} unread)</p>
              <div className="max-h-64 overflow-y-auto space-y-2">
                {notifications.map((n) => (
                  <div
                    key={n.notificationId}
                    onClick={() => !n.isRead && markRead(n.notificationId)}
                    className={`p-2.5 rounded-lg text-xs cursor-pointer ${n.isRead ? 'bg-slate-50 text-slate-500' : 'bg-indigo-50 text-slate-800 font-medium'}`}
                  >
                    <p className="font-semibold">{n.title}</p>
                    <p>{n.message}</p>
                  </div>
                ))}
                {notifications.length === 0 && <p className="text-xs text-slate-500">No notifications yet.</p>}
              </div>
            </div>
          )}
        </header>

        <main className="p-6 space-y-6">
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {stats.map((stat) => {
                const Icon = stat.icon;
                return (
                  <div key={stat.label} className="bg-white rounded-xl border border-slate-200 p-5 flex items-center justify-between">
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
          )}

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