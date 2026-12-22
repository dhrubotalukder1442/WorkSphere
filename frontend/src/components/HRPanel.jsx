import { useEffect, useState } from 'react';
import { FileCheck2, Edit3, ShieldAlert, CheckCircle2, AlertCircle } from 'lucide-react';
import api from '../api/axios';

const inputClass =
  'w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm bg-slate-50/70 text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition';

export default function HRPanel() {
  const [records, setRecords] = useState([]);
  const [exceptions, setExceptions] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [checkInTime, setCheckInTime] = useState('');
  const [checkOutTime, setCheckOutTime] = useState('');
  const [reason, setReason] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadHRData = async () => {
    try {
      const [attRes, excRes] = await Promise.all([
        api.get('/attendance'),
        api.get('/attendance/exceptions'),
      ]);
      setRecords(attRes.data);
      setExceptions(excRes.data);
    } catch {
      setError('Failed to load attendance exception data.');
    }
  };

  useEffect(() => {
    loadHRData();
  }, []);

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
              <ShieldAlert className="w-3.5 h-3.5" /> Immutable Audit Trail
            </div>
            <h3 className="text-xl font-bold tracking-tight mt-0.5">
              Attendance Exceptions & Corrections
            </h3>
            <p className="text-xs text-slate-300 mt-0.5">
              Every manual edit runs inside a database transaction with mandatory reason logging.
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

      {/* Manual Correction Form */}
      <form onSubmit={handleCorrect} className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-6 space-y-5">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Edit3 className="w-4 h-4" />
          </div>
          <div>
            <h4 className="font-semibold text-slate-900">Manual Attendance Correction</h4>
            <p className="text-xs text-slate-500">Select a record, enter revised time(s), and provide an audit reason.</p>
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

      {/* Permanent Exception Audit Log Table */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/60 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <FileCheck2 className="w-5 h-5 text-indigo-600" />
            <div>
              <h4 className="font-semibold text-slate-900">Exception Audit Logs</h4>
              <p className="text-xs text-slate-500">Permanent record of all manual overrides</p>
            </div>
          </div>
          <span className="text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 px-3 py-1 rounded-full">
            {exceptions.length} Log{exceptions.length !== 1 ? 's' : ''}
          </span>
        </div>
        <div className="overflow-x-auto">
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
                <tr>
                  <td colSpan={4} className="px-6 py-10 text-center text-slate-500 text-sm">
                    No manual corrections recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}