import { useEffect, useState } from 'react';
import { UserPlus, Trash2, MapPin, Save, Crosshair } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

export default function AdminPanel({ showGpsOnly = false }) {
  const { user } = useAuth();
  const isAdmin = user?.roleName === 'Admin';
  const canAssignTeam = user?.roleName === 'Admin' || user?.roleName === 'HR Manager';

  const [employees, setEmployees] = useState([]);
  const [roles, setRoles] = useState([]);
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

  const loadData = async () => {
    try {
      const [empRes, roleRes, gpsRes] = await Promise.all([
        api.get('/employees'),
        api.get('/employees/roles'),
        api.get('/employees/office-gps'),
      ]);
      setEmployees(empRes.data);
      setRoles(roleRes.data);
      if (roleRes.data.length > 0 && !form.roleId) {
        setForm((prev) => ({ ...prev, roleId: roleRes.data[roleRes.data.length - 1].roleId }));
      }
      if (gpsRes.data) setGps(gpsRes.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load admin data.');
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Filter employees who have the Team Leader role for dropdown options
  const teamLeaders = employees.filter((e) => e.role?.roleName === 'Team Leader');

  // Create a new employee in PostgreSQL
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

  // Assign or change an existing employee's Team Leader directly from the table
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

  // Delete employee (Admin only)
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

  // Save updated Office GPS coordinates & 50m radius
  const handleSaveGps = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      await api.put('/employees/office-gps', gps);
      setMessage('Office GPS settings updated successfully.');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update Office GPS.');
    }
  };

  // Fill form with current browser GPS coordinates for easy testing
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
    <div className="space-y-6">
      {message && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-lg text-sm">
          {message}
        </div>
      )}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      )}

      {/* Office GPS Calibration Form (Admin Only) */}
      {isAdmin && showGpsOnly && (
        <form onSubmit={handleSaveGps} className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-slate-800 flex items-center gap-2">
              <MapPin className="w-5 h-5 text-indigo-600" />
              Office GPS & 50m Radius Configuration
            </h3>
            <button
              type="button"
              onClick={fillCurrentLocation}
              className="flex items-center gap-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5 rounded-lg cursor-pointer"
            >
              <Crosshair className="w-3.5 h-3.5" /> Use My Current GPS
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <input
              type="text"
              required
              placeholder="Office Name"
              value={gps.officeName}
              onChange={(e) => setGps({ ...gps, officeName: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white text-slate-900"
            />
            <input
              type="number"
              step="any"
              required
              placeholder="Latitude"
              value={gps.latitude}
              onChange={(e) => setGps({ ...gps, latitude: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white text-slate-900"
            />
            <input
              type="number"
              step="any"
              required
              placeholder="Longitude"
              value={gps.longitude}
              onChange={(e) => setGps({ ...gps, longitude: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white text-slate-900"
            />
            <input
              type="number"
              required
              placeholder="Radius (m)"
              value={gps.radiusMeters}
              onChange={(e) => setGps({ ...gps, radiusMeters: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white text-slate-900"
            />
          </div>
          <button
            type="submit"
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-4 py-2 rounded-lg cursor-pointer"
          >
            <Save className="w-4 h-4" /> Save GPS Settings
          </button>
        </form>
      )}

      {/* Add Employee Form (Admin Only) */}
      {isAdmin && !showGpsOnly && (
        <form onSubmit={handleCreateEmployee} className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
          <h3 className="font-semibold text-slate-800 flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-indigo-600" />
            Add New Employee
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <input
              type="text"
              required
              placeholder="Full Name"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white text-slate-900"
            />
            <input
              type="email"
              required
              placeholder="Work Email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white text-slate-900"
            />
            <input
              type="password"
              required
              placeholder="Temporary Password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white text-slate-900"
            />
            <input
              type="text"
              required
              placeholder="Department (e.g. Engineering)"
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white text-slate-900"
            />
            <input
              type="text"
              required
              placeholder="Designation (e.g. Software Engineer)"
              value={form.designation}
              onChange={(e) => setForm({ ...form, designation: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white text-slate-900"
            />
            <select
              value={form.roleId}
              onChange={(e) => setForm({ ...form, roleId: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white text-slate-900"
            >
              {roles.map((r) => (
                <option key={r.roleId} value={r.roleId}>{r.roleName}</option>
              ))}
            </select>
            <select
              value={form.teamLeaderId}
              onChange={(e) => setForm({ ...form, teamLeaderId: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white text-slate-900"
            >
              <option value="">No Team Leader (Optional)</option>
              {teamLeaders.map((tl) => (
                <option key={tl.employeeId} value={tl.employeeId}>
                  Team Leader: {tl.fullName}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-5 py-2 rounded-lg cursor-pointer"
          >
            Create Employee
          </button>
        </form>
      )}

      {/* Employee Directory Table */}
      {!showGpsOnly && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h3 className="font-semibold text-slate-800">Employee Directory ({employees.length})</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-6 py-3 font-medium">Name</th>
                  <th className="px-6 py-3 font-medium">Email</th>
                  <th className="px-6 py-3 font-medium">Department</th>
                  <th className="px-6 py-3 font-medium">Role</th>
                  <th className="px-6 py-3 font-medium">Team Leader</th>
                  <th className="px-6 py-3 font-medium">Status</th>
                  {isAdmin && <th className="px-6 py-3 font-medium text-right">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {employees.map((emp) => (
                  <tr key={emp.employeeId} className="hover:bg-slate-50">
                    <td className="px-6 py-3 font-medium text-slate-800">{emp.fullName}</td>
                    <td className="px-6 py-3 text-slate-600">{emp.email}</td>
                    <td className="px-6 py-3 text-slate-600">{emp.department} ({emp.designation})</td>
                    <td className="px-6 py-3">
                      <span className="text-xs font-medium bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-full">
                        {emp.role?.roleName}
                      </span>
                    </td>
                    <td className="px-6 py-3">
                      {emp.role?.roleName === 'Employee' && canAssignTeam ? (
                        <select
                          value={emp.teamLeaderId || ''}
                          onChange={(e) => handleTeamLeaderChange(emp.employeeId, e.target.value)}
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
                        <span className="text-xs text-slate-500">
                          {emp.teamLeader?.fullName || '—'}
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-3">
                      <span className="text-xs font-medium bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-full">
                        {emp.status}
                      </span>
                    </td>
                    {isAdmin && (
                      <td className="px-6 py-3 text-right">
                        <button
                          onClick={() => handleDelete(emp.employeeId)}
                          className="text-rose-600 hover:text-rose-800 p-1 cursor-pointer"
                          title="Delete Employee"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}