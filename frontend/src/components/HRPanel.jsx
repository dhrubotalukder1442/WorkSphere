import { useEffect, useState } from 'react';
import { FileCheck2, Edit3 } from 'lucide-react';
import api from '../api/axios';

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
      {message && <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-lg text-sm">{message}</div>}
      {error && <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg text-sm">{error}</div>}

      {/* Manual Correction Form */}
      <form onSubmit={handleCorrect} className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
        <h3 className="font-semibold text-slate-800 flex items-center gap-2">
          <Edit3 className="w-5 h-5 text-indigo-600" />
          Manual Attendance Correction (Audit Logged)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <select
            required
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white text-slate-900"
          >
            <option value="">Select Attendance Record</option>
            {records.map((r) => (
              <option key={r.attendanceId} value={r.attendanceId}>
                {r.employee?.fullName} — {new Date(r.attendanceDate).toLocaleDateString()} ({r.status})
              </option>
            ))}
          </select>
          <input
            type="datetime-local"
            value={checkInTime}
            onChange={(e) => setCheckInTime(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white text-slate-900"
          />
          <input
            type="datetime-local"
            value={checkOutTime}
            onChange={(e) => setCheckOutTime(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white text-slate-900"
          />
        </div>
        <input
          type="text"
          required
          placeholder="Mandatory Audit Reason (e.g., GPS signal failed at entrance)"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white text-slate-900"
        />
        <button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-5 py-2 rounded-lg cursor-pointer">
          Save Correction & Audit Log
        </button>
      </form>

      {/* Permanent Exception Audit Log Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center gap-2">
          <FileCheck2 className="w-5 h-5 text-indigo-600" />
          <h3 className="font-semibold text-slate-800">Attendance Exception Audit Logs</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-6 py-3 font-medium">Employee</th>
                <th className="px-6 py-3 font-medium">Edited By</th>
                <th className="px-6 py-3 font-medium">Reason</th>
                <th className="px-6 py-3 font-medium">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {exceptions.map((ex) => (
                <tr key={ex.logId}>
                  <td className="px-6 py-3 font-medium text-slate-800">{ex.employee?.fullName}</td>
                  <td className="px-6 py-3 text-slate-600">{ex.editor?.fullName}</td>
                  <td className="px-6 py-3 text-slate-600">{ex.reason}</td>
                  <td className="px-6 py-3 text-slate-500">{new Date(ex.createdAt).toLocaleString()}</td>
                </tr>
              ))}
              {exceptions.length === 0 && (
                <tr><td colSpan={4} className="px-6 py-6 text-center text-slate-500">No manual corrections recorded yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}