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
  const [adminOverview, setAdminOverview] = useState(null);
  const [adminFilter, setAdminFilter] = useState('all'); // 'all' | 'present' | 'absent' | roleName | null
  const [adminMessage, setAdminMessage] = useState('');
  const [notifications, setNotifications] = useState([]);
  const [showNotif, setShowNotif] = useState(false);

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
    loadDashboardData();
  }, [activeTab]);

  const markRead = async (id) => {
    await api.put(`/reports/notifications/${id}/read`);
    loadDashboardData();
  };

  // Admin quick actions inside Overview table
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

  const roleStatsConfig = {
    Admin: [
      { label: 'Total Employees', value: statsData?.totalEmployees ?? 0, icon: Users, color: 'bg-indigo-50 text-indigo-600', filterKey: 'all' },
      { label: 'Present Today', value: statsData?.presentToday ?? 0, icon: UserCheck, color: 'bg-emerald-50 text-emerald-600', filterKey: 'present' },
      { label: 'Absent / Leave', value: statsData?.absentToday ?? 0, icon: UserX, color: 'bg-rose-50 text-rose-600', filterKey: 'absent' },
      { label: 'Office Radius', value: `${statsData?.radiusMeters ?? 50}m`, icon: MapPin, color: 'bg-sky-50 text-sky-600', goTab: 'gps_settings' },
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

  // Filtered list for Admin Overview table
  const allEmployees = adminOverview?.allEmployees || [];
  const teamLeaders = allEmployees.filter((e) => e.role?.roleName === 'Team Leader');
  const roleNamesOrder = ['Admin', 'HR Manager', 'Team Leader', 'Employee'];

  const getFilteredAdminEmployees = () => {
    if (!adminOverview || !adminFilter) return [];
    if (adminFilter === 'all') return adminOverview.allEmployees;
    if (adminFilter === 'present') return adminOverview.presentEmployees;
    if (adminFilter === 'absent') return adminOverview.absentEmployees;
    return adminOverview.allEmployees.filter((e) => e.role?.roleName === adminFilter);
  };

  const filteredList = getFilteredAdminEmployees();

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
            <>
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
                      className={`text-left bg-white rounded-xl border p-5 flex items-center justify-between transition ${
                        isClickable ? 'cursor-pointer hover:border-indigo-400 hover:shadow-sm' : 'cursor-default'
                      } ${isActiveCard ? 'border-indigo-600 ring-2 ring-indigo-100' : 'border-slate-200'}`}
                    >
                      <div>
                        <p className="text-sm text-slate-500">{stat.label}</p>
                        <p className="text-2xl font-bold text-slate-800 mt-1">{stat.value}</p>
                        {isClickable && (
                          <p className="text-xs text-indigo-600 mt-1 font-medium">
                            {stat.goTab ? 'Configure GPS →' : 'Click to view list →'}
                          </p>
                        )}
                      </div>
                      <div className={`w-11 h-11 rounded-lg flex items-center justify-center ${stat.color}`}>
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
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setAdminFilter('all')}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
                        adminFilter === 'all'
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300'
                      }`}
                    >
                      All ({adminOverview.allEmployees.length})
                    </button>
                    {roleNamesOrder.map((rName) => (
                      <button
                        key={rName}
                        type="button"
                        onClick={() => setAdminFilter(rName)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
                          adminFilter === rName
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300'
                        }`}
                      >
                        {rName} ({adminOverview.roleCounts?.[rName] ?? 0})
                      </button>
                    ))}
                  </div>

                  {adminMessage && (
                    <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2.5 rounded-lg text-sm flex items-center justify-between">
                      <span>{adminMessage}</span>
                      <button onClick={() => setAdminMessage('')} className="cursor-pointer"><X className="w-4 h-4" /></button>
                    </div>
                  )}

                  {adminFilter && (
                    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                      <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                        <h3 className="font-semibold text-slate-800 capitalize">
                          {adminFilter === 'all'
                            ? `All Employees (${filteredList.length})`
                            : adminFilter === 'present'
                            ? `Present Today (${filteredList.length})`
                            : adminFilter === 'absent'
                            ? `Absent / Not Checked In Today (${filteredList.length})`
                            : `${adminFilter} List (${filteredList.length})`}
                        </h3>
                        <button
                          type="button"
                          onClick={() => setAdminFilter(null)}
                          className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer flex items-center gap-1"
                        >
                          <X className="w-3.5 h-3.5" /> Close
                        </button>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                          <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                            <tr>
                              <th className="px-5 py-3 font-medium">Name</th>
                              <th className="px-5 py-3 font-medium">Department</th>
                              <th className="px-5 py-3 font-medium">Role</th>
                              <th className="px-5 py-3 font-medium">Today</th>
                              <th className="px-5 py-3 font-medium">Team Leader</th>
                              <th className="px-5 py-3 font-medium text-right">Admin Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {filteredList.map((emp) => (
                              <tr key={emp.employeeId} className="hover:bg-slate-50">
                                <td className="px-5 py-3">
                                  <p className="font-medium text-slate-800">{emp.fullName}</p>
                                  <p className="text-xs text-slate-500">{emp.email}</p>
                                </td>
                                <td className="px-5 py-3 text-slate-600 text-xs">
                                  {emp.department} ({emp.designation})
                                </td>
                                <td className="px-5 py-3">
                                  <span className="text-xs font-medium bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-full">
                                    {emp.role?.roleName}
                                  </span>
                                </td>
                                <td className="px-5 py-3">
                                  <span
                                    className={`text-xs font-medium px-2.5 py-1 rounded-full ${
                                      emp.todayStatus === 'Absent'
                                        ? 'bg-rose-50 text-rose-700'
                                        : 'bg-emerald-50 text-emerald-700'
                                    }`}
                                  >
                                    {emp.todayStatus}
                                  </span>
                                </td>
                                <td className="px-5 py-3">
                                  {emp.role?.roleName === 'Employee' ? (
                                    <select
                                      value={emp.teamLeaderId || ''}
                                      onChange={(e) => handleAdminAssignTeamLeader(emp.employeeId, e.target.value)}
                                      className="px-2 py-1 border border-slate-300 rounded-md text-xs bg-white text-slate-800"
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
                                <td className="px-5 py-3 text-right">
                                  <div className="inline-flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => handleAdminToggleStatus(emp)}
                                      title={emp.status === 'Active' ? 'Set Inactive' : 'Set Active'}
                                      className={`px-2 py-1 rounded-md text-xs font-medium inline-flex items-center gap-1 cursor-pointer ${
                                        emp.status === 'Active'
                                          ? 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                                          : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                      }`}
                                    >
                                      <Power className="w-3.5 h-3.5" />
                                      {emp.status === 'Active' ? 'Deactivate' : 'Activate'}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleAdminDelete(emp)}
                                      title="Delete Employee"
                                      className="text-rose-600 hover:text-rose-800 p-1 cursor-pointer"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                            {filteredList.length === 0 && (
                              <tr>
                                <td colSpan="6" className="px-5 py-6 text-center text-slate-500 text-sm">
                                  No employees found for this filter.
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