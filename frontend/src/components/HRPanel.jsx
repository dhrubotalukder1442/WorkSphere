import { useEffect, useRef, useState } from 'react';
import {
  FileCheck2, Edit3, ShieldAlert, CheckCircle2, AlertCircle,
  UserCheck, UserX, CalendarOff, Check, X, ChevronRight,
} from 'lucide-react';
import api from '../api/axios';

const inputClass =
  'w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm bg-slate-50/70 text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition';

export default function HRPanel() {
  const [records, setRecords] = useState([]);
  const [exceptions, setExceptions] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [leaves, setLeaves] = useState([]);

  const [activeView, setActiveView] = useState('present'); // 'present' | 'absent' | 'leaves' | 'exceptions'
  const [selectedId, setSelectedId] = useState('');
  const [checkInTime, setCheckInTime] = useState('');
  const [checkOutTime, setCheckOutTime] = useState('');
  const [reason, setReason] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const formRef = useRef(null);

  const loadHRData = async () => {
    try {
      const [attRes, excRes, empRes, leaveRes] = await Promise.all([
        api.get('/attendance'),
        api.get('/attendance/exceptions'),
        api.get('/employees'),
        api.get('/leaves'),
      ]);
      setRecords(attRes.data);
      setExceptions(excRes.data);
      setEmployees(empRes.data);
      setLeaves(leaveRes.data);
    } catch {
      setError('Failed to load HR dashboard data.');
    }
  };

  useEffect(() => {
    loadHRData();
  }, []);

  // Compute today's Present & Absent lists from live data
  const todayStr = new Date().toDateString();
  const todayPresentRecords = records.filter(
    (r) => new Date(r.attendanceDate).toDateString() === todayStr
  );
  const presentIds = new Set(todayPresentRecords.map((r) => r.employeeId));
  const absentEmployees = employees.filter(
    (e) => e.status === 'Active' && !presentIds.has(e.employeeId)
  );
  const pendingLeaves = leaves.filter((l) => l.status === 'Pending');

  // Quick-select an attendance record for manual correction
  const handleQuickCorrect = (attendanceId) => {
    setSelectedId(String(attendanceId));
    setMessage('');
    setError('');
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  // Inline leave approval/rejection
  const handleLeaveReview = async (leaveId, status) => {
    setMessage('');
    setError('');
    try {
      await api.put(`/leaves/${leaveId}/review`, { status });
      setMessage(`Leave request ${status.toLowerCase()}.`);
      loadHRData();
    } catch {
      setError('Failed to update leave status.');
    }
  };

  // Submit auditable manual attendance correction
  const handleCorrect = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      await api.put(`/attendance/${selectedId}/correct`, {
        checkInTime: checkInTime || undefined,
        checkOutTime: checkOutTime || undefined,
        reason,
      });
      setMessage('Attendance corrected and audit log saved.');
      setSelectedId('');
      setCheckInTime('');
      setCheckOutTime('');
      setReason('');
      loadHRData();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save correction.');
    }
  };

  const kpiCards = [
    { key: 'present', label: 'Present Today', value: todayPresentRecords.length, icon: UserCheck, color: 'bg-emerald-600 text-white shadow-emerald-200' },
    { key: 'absent', label: 'Absent Today', value: absentEmployees.length, icon: UserX, color: 'bg-rose-600 text-white shadow-rose-200' },
    { key: 'leaves', label: 'Pending Leaves', value: pendingLeaves.length, icon: CalendarOff, color: 'bg-amber-500 text-white shadow-amber-200' },
    { key: 'exceptions', label: 'Audit Logs', value: exceptions.length, icon: FileCheck2, color: 'bg-indigo-600 text-white shadow-indigo-200' },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 shadow-md">
        <div className="relative z-10 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center">
            <FileCheck2 className="w-6 h-6 text-amber-300" />
          </div>
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-300">
              <ShieldAlert className="w-3.5 h-3.5" /> HR Operations & Audit Trail
            </div>
            <h3 className="text-xl font-bold tracking-tight mt-0.5">
              Attendance Exceptions & Approvals
            </h3>
            <p className="text-xs text-slate-300 mt-0.5">
              Click any card below to inspect live details, approve leaves, or log auditable corrections.
            </p>
          </div>
        </div>
        <div className="absolute -right-8 -top-8 w-40 h-40 bg-indigo-500/20 rounded-full blur-2xl" />
      </div>

      {message && (
        <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl text-sm font-medium">
          <CheckCircle2 className="w-4 h-4 shrink-0" /> {message}
        </div>
      )}
      {error && (
        <div className="flex items-center gap-2 bg-rose-50 border border-rose-200 text-rose-800 px-4 py-3 rounded-xl text-sm font-medium">
          <AlertCircle className="w-4 h-4 shrink-0" /> {error}
        </div>
      )}

      {/* Clickable HR KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          const active = activeView === card.key;
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => setActiveView(card.key)}
              className={`group text-left bg-white rounded-2xl border p-5 flex items-start justify-between transition-all cursor-pointer hover:-translate-y-0.5 hover:shadow-md ${
                active ? 'border-indigo-500 ring-2 ring-indigo-100 shadow-sm' : 'border-slate-200/90 shadow-xs'
              }`}
            >
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{card.label}</p>
                <p className="text-3xl font-bold text-slate-900 mt-2 tabular-nums">{card.value}</p>
                <p className="text-xs text-indigo-600 mt-2 font-medium inline-flex items-center gap-0.5 group-hover:gap-1.5 transition-all">
                  View details <ChevronRight className="w-3.5 h-3.5" />
                </p>
              </div>
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center shadow-sm ${card.color}`}>
                <Icon className="w-5 h-5" />
              </div>
            </button>
          );
        })}
      </div>

      {/* Dynamic Details Table based on clicked KPI Card */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/60 flex items-center justify-between">
          <h4 className="font-semibold text-slate-900">
            {activeView === 'present' && `Present Today (${todayPresentRecords.length})`}
            {activeView === 'absent' && `Absent / Not Checked In (${absentEmployees.length})`}
            {activeView === 'leaves' && `Pending Leave Requests (${pendingLeaves.length})`}
            {activeView === 'exceptions' && `Exception Audit Logs (${exceptions.length})`}
          </h4>
        </div>

        <div className="overflow-x-auto">
          {activeView === 'present' && (
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50/80 text-slate-500 text-xs uppercase tracking-wider border-b border-slate-100">
                <tr>
                  <th className="px-6 py-3 font-semibold">Employee</th>
                  <th className="px-5 py-3 font-semibold">Check-In</th>
                  <th className="px-5 py-3 font-semibold">Check-Out</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-6 py-3 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {todayPresentRecords.map((r) => (
                  <tr key={r.attendanceId} className="hover:bg-indigo-50/30 transition-colors">
                    <td className="px-6 py-3.5">
                      <p className="font-semibold text-slate-900">{r.employee?.fullName}</p>
                      <p className="text-xs text-slate-500">{r.employee?.department}</p>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-700 tabular-nums">
                      {r.checkInTime ? new Date(r.checkInTime).toLocaleTimeString() : '—'}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-700 tabular-nums">
                      {r.checkOutTime ? new Date(r.checkOutTime).toLocaleTimeString() : '—'}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full ${r.status === 'Corrected' ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${r.status === 'Corrected' ? 'bg-amber-500' : 'bg-emerald-500'}`} />
                        {r.status}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleQuickCorrect(r.attendanceId)}
                        className="inline-flex items-center gap-1 text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 px-2.5 py-1.5 rounded-lg hover:bg-indigo-100 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" /> Correct
                      </button>
                    </td>
                  </tr>
                ))}
                {todayPresentRecords.length === 0 && (
                  <tr><td colSpan={5} className="px-6 py-8 text-center text-slate-500 text-sm">No employees have checked in today.</td></tr>
                )}
              </tbody>
            </table>
          )}

          {activeView === 'absent' && (
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50/80 text-slate-500 text-xs uppercase tracking-wider border-b border-slate-100">
                <tr>
                  <th className="px-6 py-3 font-semibold">Employee</th>
                  <th className="px-5 py-3 font-semibold">Department</th>
                  <th className="px-5 py-3 font-semibold">Role</th>
                  <th className="px-6 py-3 font-semibold text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {absentEmployees.map((emp) => (
                  <tr key={emp.employeeId} className="hover:bg-indigo-50/30 transition-colors">
                    <td className="px-6 py-3.5">
                      <p className="font-semibold text-slate-900">{emp.fullName}</p>
                      <p className="text-xs text-slate-500">{emp.email}</p>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-700">{emp.department}</td>
                    <td className="px-5 py-3.5 text-xs font-medium text-indigo-700">{emp.role?.roleName}</td>
                    <td className="px-6 py-3.5 text-right">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-rose-50 text-rose-700">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500" /> Absent
                      </span>
                    </td>
                  </tr>
                ))}
                {absentEmployees.length === 0 && (
                  <tr><td colSpan={4} className="px-6 py-8 text-center text-slate-500 text-sm">Everyone is present today!</td></tr>
                )}
              </tbody>
            </table>
          )}

          {activeView === 'leaves' && (
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50/80 text-slate-500 text-xs uppercase tracking-wider border-b border-slate-100">
                <tr>
                  <th className="px-6 py-3 font-semibold">Employee</th>
                  <th className="px-5 py-3 font-semibold">Type</th>
                  <th className="px-5 py-3 font-semibold">Dates</th>
                  <th className="px-5 py-3 font-semibold">Reason</th>
                  <th className="px-6 py-3 font-semibold text-right">Review</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pendingLeaves.map((lv) => (
                  <tr key={lv.leaveId} className="hover:bg-indigo-50/30 transition-colors">
                    <td className="px-6 py-3.5 font-semibold text-slate-900">{lv.employee?.fullName}</td>
                    <td className="px-5 py-3.5 text-xs text-slate-700">{lv.leaveType}</td>
                    <td className="px-5 py-3.5 text-xs text-slate-600 tabular-nums">
                      {new Date(lv.startDate).toLocaleDateString()} – {new Date(lv.endDate).toLocaleDateString()}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600 max-w-xs">{lv.reason}</td>
                    <td className="px-6 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleLeaveReview(lv.leaveId, 'Approved')}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold rounded-lg hover:bg-emerald-100 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" /> Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => handleLeaveReview(lv.leaveId, 'Rejected')}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold rounded-lg hover:bg-rose-100 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" /> Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {pendingLeaves.length === 0 && (
                  <tr><td colSpan={5} className="px-6 py-8 text-center text-slate-500 text-sm">No pending leave requests.</td></tr>
                )}
              </tbody>
            </table>
          )}

          {activeView === 'exceptions' && (
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50/80 text-slate-500 text-xs uppercase tracking-wider border-b border-slate-100">
                <tr>
                  <th className="px-6 py-3 font-semibold">Employee</th>
                  <th className="px-6 py-3 font-semibold">Edited By</th>
                  <th className="px-6 py-3 font-semibold">Audit Reason</th>
                  <th className="px-6 py-3 font-semibold">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {exceptions.map((ex) => (
                  <tr key={ex.logId} className="hover:bg-indigo-50/30 transition-colors">
                    <td className="px-6 py-3.5 font-semibold text-slate-900">{ex.employee?.fullName}</td>
                    <td className="px-6 py-3.5">
                      <span className="text-xs font-medium bg-slate-100 text-slate-700 px-2.5 py-1 rounded-full">
                        {ex.editor?.fullName}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-slate-700 text-xs max-w-md">{ex.reason}</td>
                    <td className="px-6 py-3.5 text-slate-500 text-xs tabular-nums">
                      {new Date(ex.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
                {exceptions.length === 0 && (
                  <tr><td colSpan={4} className="px-6 py-8 text-center text-slate-500 text-sm">No manual corrections recorded yet.</td></tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Manual Correction Form */}
      <form ref={formRef} onSubmit={handleCorrect} className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-6 space-y-5">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Edit3 className="w-4 h-4" />
          </div>
          <div>
            <h4 className="font-semibold text-slate-900">Manual Attendance Correction</h4>
            <p className="text-xs text-slate-500">Select a record (or click &quot;Correct&quot; above), enter revised time(s), and add an audit reason.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600">Attendance Record</label>
            <select
              required
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
              className={inputClass}
            >
              <option value="">Select Attendance Record</option>
              {records.map((r) => (
                <option key={r.attendanceId} value={r.attendanceId}>
                  {r.employee?.fullName} — {new Date(r.attendanceDate).toLocaleDateString()} ({r.status})
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600">New Check-In Time</label>
            <input
              type="datetime-local"
              value={checkInTime}
              onChange={(e) => setCheckInTime(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600">New Check-Out Time</label>
            <input
              type="datetime-local"
              value={checkOutTime}
              onChange={(e) => setCheckOutTime(e.target.value)}
              className={inputClass}
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-xs font-semibold text-slate-600">Mandatory Audit Reason</label>
          <input
            type="text"
            required
            placeholder="e.g., GPS signal failed at entrance gate"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className={inputClass}
          />
        </div>

        <button
          type="submit"
          className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold px-5 py-2.5 rounded-xl shadow-sm transition cursor-pointer"
        >
          <Edit3 className="w-4 h-4" /> Save Correction & Audit Log
        </button>
      </form>
    </div>
  );
}