import { useEffect, useState } from 'react';
import { UserPlus, Trash2, MapPin, Save, Crosshair, Users, Search } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase() || '')
    .join('') || 'U';
}

const roleTheme = {
 Admin: { badge: 'bg-slate-100 text-slate-800 border-slate-200', dot: 'bg-slate-700', avatar: 'bg-slate-800 text-white' },
  'HR Manager': { badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500', avatar: 'bg-emerald-600 text-white' },
  'Team Leader': { badge: 'bg-amber-50 text-amber-700 border-amber-200', dot: 'bg-amber-500', avatar: 'bg-amber-500 text-white' },
  Employee: { badge: 'bg-indigo-50 text-indigo-700 border-indigo-200', dot: 'bg-indigo-500', avatar: 'bg-indigo-600 text-white' },
};

const inputClass =
  'w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm bg-slate-50/70 text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition';

export default function AdminPanel({ showGpsOnly = false }) {
  const { user } = useAuth();
  const isAdmin = user?.roleName === 'Admin';
  const canAssignTeam = user?.roleName === 'Admin' || user?.roleName === 'HR Manager';

  const [employees, setEmployees] = useState([]);
  const [roles, setRoles] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [gps, setGps] = useState({ officeName: '', latitude: '', longitude: '', radiusMeters: 50 });
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    department: '',
    designation: '',
    roleId: '',
    teamLeaderId: '',
  });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [leaves, setLeaves] = useState([]);

  const loadData = async () => {
  try {
    const [empRes, roleRes, gpsRes, leaveRes] = await Promise.all([
      api.get('/employees'),
      api.get('/employees/roles'),
      api.get('/employees/office-gps'),
      api.get('/leaves'),
    ]);
    setEmployees(empRes.data);
    setRoles(roleRes.data);
    setLeaves(leaveRes.data);
    if (roleRes.data.length > 0 && !form.roleId) {
      setForm((prev) => ({ ...prev, roleId: roleRes.data[roleRes.data.length - 1].roleId }));
    }
    if (gpsRes.data) setGps(gpsRes.data);
  } catch (err) {
    setError(err.response?.data?.error || 'Failed to load admin data.');
  }
};

const getTodayLeave = (employeeId) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const matching = leaves.filter((lv) => {
    const leaveEmpId = lv.employeeId ?? lv.employee?.employeeId;
    if (Number(leaveEmpId) !== Number(employeeId)) return false;
    if (lv.status === 'Rejected') return false;

    const start = new Date(lv.startDate);
    start.setHours(0, 0, 0, 0);
    const end = new Date(lv.endDate);
    end.setHours(23, 59, 59, 999);

    return today >= start && today <= end;
  });

  return matching.find((lv) => lv.status === 'Approved') || matching[0] || null;
};

  useEffect(() => {
    loadData();
  }, []);

  const teamLeaders = employees.filter((e) => e.role?.roleName === 'Team Leader');
  const filteredEmployees = employees.filter((emp) => {
    const q = searchQuery.trim().toLowerCase();
    const todayLeave = getTodayLeave(emp.employeeId);
    if (!q) return true;
    return (
      emp.fullName.toLowerCase().includes(q) ||
      emp.email.toLowerCase().includes(q) ||
      (emp.department || '').toLowerCase().includes(q) ||
      (emp.role?.roleName || '').toLowerCase().includes(q)
    );
  });

  const handleCreateEmployee = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      await api.post('/employees', {
        ...form,
        teamLeaderId: form.teamLeaderId || null,
      });
      setMessage('Employee added successfully.');
      setForm({
        fullName: '',
        email: '',
        password: '',
        department: '',
        designation: '',
        roleId: roles[roles.length - 1]?.roleId || '',
        teamLeaderId: '',
      });
      loadData();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create employee.');
    }
  };

  const handleTeamLeaderChange = async (employeeId, newTeamLeaderId) => {
    setMessage('');
    setError('');
    try {
      await api.put(`/employees/${employeeId}`, {
        teamLeaderId: newTeamLeaderId === '' ? null : Number(newTeamLeaderId),
      });
      setMessage('Team Leader assignment updated.');
      loadData();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to assign Team Leader.');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this employee record?')) return;
    try {
      await api.delete(`/employees/${id}`);
      setMessage('Employee deleted.');
      loadData();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to delete employee.');
    }
  };

  const handleSaveGps = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
    await api.put('/employees/office-gps', { ...gps, radiusMeters: 50 });
      setMessage('Office GPS settings updated successfully.');
      setTimeout(() => setMessage(''), 5000);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update Office GPS.');
    }
  };

  const fillCurrentLocation = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGps((prev) => ({
          ...prev,
          latitude: pos.coords.latitude.toFixed(6),
          longitude: pos.coords.longitude.toFixed(6),
        }));
      },
      () => setError('Unable to retrieve your current GPS location.')
    );
  };

  return (
    /* ============================================================
       1. Main Page Container
       - space-y-16 : vertical gap between header, forms, and table
       ============================================================ */
    <div className="space-y-16">

      {/* ============================================================
          2. Page Header Banner (Top Dark Card)
          - bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 : background gradient
          - rounded-2xl : border radius
          - p-6 : inner padding
          ============================================================ */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 shadow-md"> 
        <div className="relative z-10 flex items-center gap-4">
          
          {/* Left Icon Box (size: w-12 h-12, background: bg-white/10) */}
          <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center"> 
            {showGpsOnly ? <MapPin className="w-6 h-6 text-sky-300" /> : <Users className="w-6 h-6 text-indigo-300" />}
          </div>

          {/* Banner Title and Subtitle */}
          <div>
            <h3 className="text-xl font-bold tracking-tight">
              {showGpsOnly ? 'Office GPS & Geofence Settings' : 'Employees & Role Management'}
            </h3>
            <p className="text-sm text-slate-300 mt-0.5">
              {showGpsOnly
                ? 'Configure Head Office coordinates and the Haversine attendance radius.'
                : 'Create accounts, assign RBAC roles, and organize employees under Team Leaders.'}
            </p>
          </div>
        </div>

        {/* Top-Right Decorative Glow Effect */}
        <div className="absolute -right-8 -top-8 w-36 h-36 bg-indigo-500/20 rounded-full blur-2xl" />
      </div>

      {/* ============================================================
          3. Alert Banners (Success & Error Feedback)
          - message : green success box (bg-emerald-50 text-emerald-800)
          - error   : red error box (bg-rose-50 text-rose-800)
          ============================================================ */}
     {/* Floating toast notification visible without scrolling */}
      {(message || error) && (
        <div
          className={`fixed bottom-5 right-5 left-5 sm:left-auto z-50 px-4 py-3 rounded-xl text-sm font-medium shadow-lg border ${
            error
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          {error || message}
        </div>
      )}
      {/* ============================================================
          4. Office GPS Calibration Form (Admin Only, GPS View)
          - bg-white rounded-2xl border p-6 : white card styling
          - space-y-5 : vertical gap between rows inside the card
          ============================================================ */}
      {isAdmin && showGpsOnly && (
        <form onSubmit={handleSaveGps} className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-6 space-y-5">
          
          {/* Top Row: Section Title (left) & "Use My Current GPS" Button (right) */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="font-semibold text-slate-900">Head Office Coordinates</h4>
              <p className="text-xs text-slate-500 mt-0.5">Employees must check in within the allowed radius.</p>
            </div>
            {/* Current GPS Location Button */}
            <button
              type="button"
              onClick={fillCurrentLocation}
              className="inline-flex items-center gap-2 text-xs font-semibold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 px-4 py-2 rounded-xl transition cursor-pointer"
            >
              <Crosshair className="w-4 h-4" /> Use My Current GPS
            </button>
          </div>

          {/* Input Fields Grid: 1 col mobile, 2 cols tablet, 4 cols desktop (lg:grid-cols-4) */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Office Name Input */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600">Office Name</label>
              <input
                type="text"
                required
                placeholder="Head Office"
                value={gps.officeName}
                onChange={(e) => setGps({ ...gps, officeName: e.target.value })}
                className={inputClass}
              />
            </div>
            {/* Latitude Input */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600">Latitude</label>
              <input
                type="number"
                step="any"
                required
                placeholder="0.000000"
                value={gps.latitude}
                onChange={(e) => setGps({ ...gps, latitude: e.target.value })}
                className={inputClass}
              />
            </div>
            {/* Longitude Input */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600">Longitude</label>
              <input
                type="number"
                step="any"
                required
                placeholder="0.000000"
                value={gps.longitude}
                onChange={(e) => setGps({ ...gps, longitude: e.target.value })}
                className={inputClass}
              />
            </div>
            {/* Allowed Radius Input (meters) */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600">Allowed Radius (meters)</label>
              <input
                type="number"
                required
                placeholder="50"
                value={gps.radiusMeters}
                onChange={(e) => setGps({ ...gps, radiusMeters: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>

          {/* Save Button (color: bg-indigo-600, hover: hover:bg-indigo-700) */}
          <div className="pt-1">
            <button
              type="submit"
              className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold px-5 py-2.5 rounded-xl shadow-sm transition cursor-pointer"
            >
              <Save className="w-4 h-4" /> Save GPS Settings
            </button>
          </div>
        </form>
      )}

      {/* ============================================================
          5. Add New Employee Form (Admin Only)
          ============================================================ */}
      {isAdmin && !showGpsOnly && (
        <form onSubmit={handleCreateEmployee} className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-6 space-y-5">
          
          {/* Form Header: Small Icon Box + Title & Helper Note */}
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <UserPlus className="w-4 h-4" />
            </div>
            <div>
              <h4 className="font-semibold text-slate-900">Add New Employee</h4>
              <p className="text-xs text-slate-500">Passwords are encrypted with bcrypt before saving.</p>
            </div>
          </div>

          {/* Form Fields Grid: 1 col mobile, 2 cols tablet, 3 cols desktop (lg:grid-cols-3) */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Full Name Input */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">Full Name</label>
              <input type="text" required placeholder="e.g. Rahim Uddin" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className={inputClass} />
            </div>
            {/* Work Email Input */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">Work Email</label>
              <input type="email" required placeholder="name@worksphere.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputClass} />
            </div>
            {/* Temporary Password Input */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">Temporary Password</label>
              <input type="password" required placeholder="••••••••" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className={inputClass} />
            </div>
            {/* Department Input */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">Department</label>
              <input type="text" required placeholder="e.g. Engineering" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} className={inputClass} />
            </div>
            {/* Designation Input */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">Designation</label>
              <input type="text" required placeholder="e.g. Software Engineer" value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} className={inputClass} />
            </div>
            {/* Role Dropdown */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">Role</label>
              <select value={form.roleId} onChange={(e) => setForm({ ...form, roleId: e.target.value })} className={inputClass}>
                {roles.map((r) => (
                  <option key={r.roleId} value={r.roleId}>{r.roleName}</option>
                ))}
              </select>
            </div>
            {/* Team Leader Dropdown (Optional) */}
            <div className="space-y-1 md:col-span-2 lg:col-span-1">
              <label className="text-xs font-semibold text-slate-600">Assign Team Leader (Optional)</label>
              <select value={form.teamLeaderId} onChange={(e) => setForm({ ...form, teamLeaderId: e.target.value })} className={inputClass}>
                <option value="">No Team Leader</option>
                {teamLeaders.map((tl) => (
                  <option key={tl.employeeId} value={tl.employeeId}>
                    {tl.fullName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold px-5 py-2.5 rounded-xl shadow-sm transition cursor-pointer"
          >
            <UserPlus className="w-4 h-4" /> Create Employee
          </button>
        </form>
      )}

      {/* ============================================================
          6. Employee Directory Table (White Card)
          - overflow-hidden : keeps table corners rounded to match card
          ============================================================ */}
      {!showGpsOnly && (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
          
          {/* Table Top Bar: Title & Count (left), Search Input (right) */}
          <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/60 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="font-semibold text-slate-900">Employee Directory</h4>
              <p className="text-xs text-slate-500">{filteredEmployees.length} of {employees.length} shown</p>
            </div>

            {/* Search Input Box (width: sm:w-64) */}
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search employee or role..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Horizontal Scroll Wrapper for Small Screens */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              
              {/* Table Header (Column Titles) */}
              <thead className="bg-slate-50/80 text-slate-500 text-xs uppercase tracking-wider border-b border-slate-100">
                <tr>
                  <th className="px-6 py-3 font-semibold">Employee</th>
                  <th className="px-5 py-3 font-semibold">Department</th>
                  <th className="px-5 py-3 font-semibold">Role</th>
                  <th className="px-5 py-3 font-semibold">Team Leader</th>
                   <th className="px-5 py-3 font-semibold">Status</th>
                  {isAdmin && <th className="px-6 py-3 font-semibold text-right">Action</th>}
                </tr>
              </thead>

             
{/* Table Body (Employee Rows) */}
<tbody className="divide-y divide-slate-100">
  {filteredEmployees.map((emp) => {
  const rName = emp.role?.roleName || 'Employee';
  const theme = roleTheme[rName] || roleTheme.Employee;
  const todayLeave = getTodayLeave(emp.employeeId); 

  return (
    
      <tr
        key={emp.employeeId}
        className="hover:bg-indigo-50/30 transition-colors"
      >
        {/* Column 1: Employee */}
        <td className="px-6 py-3.5">
          <div className="flex items-center gap-3">
            <div
              className={`w-9 h-9 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${theme.avatar}`}
            >
              {getInitials(emp.fullName)}
            </div>
            <div>
              <p className="font-semibold text-slate-900 leading-tight">
                {emp.fullName}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                {emp.email}
              </p>
            </div>
          </div>
        </td>

        {/* Column 2: Department */}
        <td className="px-5 py-3.5">
          <p className="text-xs font-medium text-slate-800">
            {emp.department}
          </p>
          <p className="text-[11px] text-slate-500">
            {emp.designation || "—"}
          </p>
        </td>

        {/* Column 3: Role */}
        <td className="px-5 py-3.5">
          <span
            className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border ${theme.badge}`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${theme.dot}`} />
            {rName}
          </span>
        </td>

        {/* Column 5: Team Leader */}
        <td className="px-5 py-3.5">
          {rName === "Employee" && canAssignTeam ? (
            <select
              value={emp.teamLeaderId || ""}
              onChange={(e) =>
                handleTeamLeaderChange(
                  emp.employeeId,
                  e.target.value
                )
              }
              className="px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            >
              <option value="">Unassigned</option>
              {teamLeaders.map((tl) => (
                <option
                  key={tl.employeeId}
                  value={tl.employeeId}
                >
                  {tl.fullName}
                </option>
              ))}
            </select>
          ) : (
            <span className="text-xs text-slate-400">
              {emp.teamLeader?.fullName || "—"}
            </span>
          )}
        </td>

        {/* Column 6: Status */}
        <td className="px-5 py-3.5">
        <span
            className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full ${
              emp.status === 'Active'
                ? 'bg-emerald-600 text-white'
                : 'bg-rose-600 text-white'
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-white" />
            {emp.status}
          </span>
        </td>

        {/* Column 7: Delete Action */}
        {isAdmin && (
          <td className="px-6 py-3.5 text-right">
            <button
              onClick={() => handleDelete(emp.employeeId)}
              className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 p-1.5 rounded-lg transition cursor-pointer"
              title="Delete Employee"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </td>
        )}
      </tr>
    );
  })}
</tbody>
</table>
          </div>
        </div>
      )}
    </div>
  );
}