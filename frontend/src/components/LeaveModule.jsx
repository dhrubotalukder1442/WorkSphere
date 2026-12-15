import { useEffect, useState } from 'react';
import { CalendarOff, Check, X } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

export default function LeaveModule() {
  const { user } = useAuth();
  const isReviewer = ['Admin', 'HR Manager', 'Team Leader'].includes(user?.roleName);

  const [leaves, setLeaves] = useState([]);
  const [form, setForm] = useState({ leaveType: 'Sick', startDate: '', endDate: '', reason: '' });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadLeaves = async () => {
    try {
      const res = await api.get('/leaves');
      setLeaves(res.data);
    } catch {
      setError('Failed to load leave requests.');
    }
  };

  useEffect(() => {
    loadLeaves();
  }, []);

  const handleApply = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      await api.post('/leaves', form);
      setMessage('Leave application submitted.');
      setForm({ leaveType: 'Sick', startDate: '', endDate: '', reason: '' });
      loadLeaves();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to submit leave request.');
    }
  };

  const handleReview = async (leaveId, status) => {
    try {
      await api.put(`/leaves/${leaveId}/review`, { status });
      setMessage(`Leave request ${status.toLowerCase()}.`);
      loadLeaves();
    } catch {
      setError('Failed to update leave status.');
    }
  };

  return (
    <div className="space-y-6">
      {message && <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-lg text-sm">{message}</div>}
      {error && <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg text-sm">{error}</div>}

      {/* Apply for Leave Form */}
      <form onSubmit={handleApply} className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
        <h3 className="font-semibold text-slate-800 flex items-center gap-2">
          <CalendarOff className="w-5 h-5 text-indigo-600" />
          Apply for Leave
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <select
            value={form.leaveType}
            onChange={(e) => setForm({ ...form, leaveType: e.target.value })}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white text-slate-900"
          >
            <option value="Sick">Sick Leave</option>
            <option value="Casual">Casual Leave</option>
            <option value="Annual">Annual Leave</option>
          </select>
          <input
            type="date"
            required
            value={form.startDate}
            onChange={(e) => setForm({ ...form, startDate: e.target.value })}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white text-slate-900"
          />
          <input
            type="date"
            required
            value={form.endDate}
            onChange={(e) => setForm({ ...form, endDate: e.target.value })}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white text-slate-900"
          />
        </div>
        <input
          type="text"
          required
          placeholder="Reason for leave"
          value={form.reason}
          onChange={(e) => setForm({ ...form, reason: e.target.value })}
          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white text-slate-900"
        />
        <button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-5 py-2 rounded-lg cursor-pointer">
          Submit Leave Application
        </button>
      </form>

      {/* Leave History & Approval Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h3 className="font-semibold text-slate-800">Leave Requests & History</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-6 py-3 font-medium">Employee</th>
                <th className="px-6 py-3 font-medium">Type</th>
                <th className="px-6 py-3 font-medium">Dates</th>
                <th className="px-6 py-3 font-medium">Reason</th>
                <th className="px-6 py-3 font-medium">Status</th>
                {isReviewer && <th className="px-6 py-3 font-medium text-right">Review</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {leaves.map((lv) => (
                <tr key={lv.leaveId}>
                  <td className="px-6 py-3 font-medium text-slate-800">{lv.employee?.fullName}</td>
                  <td className="px-6 py-3 text-slate-600">{lv.leaveType}</td>
                  <td className="px-6 py-3 text-slate-600">
                    {new Date(lv.startDate).toLocaleDateString()} - {new Date(lv.endDate).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-3 text-slate-600">{lv.reason}</td>
                  <td className="px-6 py-3">
                    <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${
                      lv.status === 'Approved' ? 'bg-emerald-50 text-emerald-700' :
                      lv.status === 'Rejected' ? 'bg-rose-50 text-rose-700' :
                      'bg-amber-50 text-amber-700'
                    }`}>
                      {lv.status}
                    </span>
                  </td>
                  {isReviewer && (
                    <td className="px-6 py-3 text-right space-x-2">
                      {lv.status === 'Pending' && (
                        <>
                          <button onClick={() => handleReview(lv.leaveId, 'Approved')} className="p-1.5 bg-emerald-100 text-emerald-700 rounded hover:bg-emerald-200 cursor-pointer" title="Approve">
                            <Check className="w-4 h-4" />
                          </button>
                          <button onClick={() => handleReview(lv.leaveId, 'Rejected')} className="p-1.5 bg-rose-100 text-rose-700 rounded hover:bg-rose-200 cursor-pointer" title="Reject">
                            <X className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}