import { useEffect, useState } from 'react';
import { CalendarOff, Check, X, Send, CheckCircle2, AlertCircle } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

const inputClass =
  'w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm bg-slate-50/70 text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition';

const statusBadge = {
  Approved: { pill: 'bg-emerald-50 text-emerald-700', dot: 'bg-emerald-500' },
  Rejected: { pill: 'bg-rose-50 text-rose-700', dot: 'bg-rose-500' },
  Pending: { pill: 'bg-amber-50 text-amber-700', dot: 'bg-amber-500' },
};

// Annual company leave policy (days per calendar year)
const LEAVE_QUOTA = {
  Sick: 10,
  Casual: 12,
  Annual: 15,
};

// Calculate inclusive day count between startDate and endDate
function getLeaveDays(startDate, endDate) {
  const start = new Date(startDate);
  start.setHours(0, 0, 0, 0);
  const end = new Date(endDate);
  end.setHours(0, 0, 0, 0);
  return Math.max(1, Math.round((end - start) / (1000 * 60 * 60 * 24)) + 1);
}

export default function LeaveModule() {
  const { user } = useAuth();
  const isReviewer = ['HR Manager'].includes(user?.roleName);
  const isAdmin = user?.roleName === 'Admin';

  const [leaves, setLeaves] = useState([]);
  const [form, setForm] = useState({ leaveType: 'Sick', startDate: '', endDate: '', reason: '' });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [balanceModalEmp, setBalanceModalEmp] = useState(null); // { employeeId, fullName }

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

  // Compute remaining leave days for any employee & leaveType in the current year
  const getLeaveBalance = (employeeId, leaveType) => {
    const limit = LEAVE_QUOTA[leaveType] ?? 10;
    const currentYear = new Date().getFullYear();

    const used = leaves
      .filter((lv) => {
        const leaveEmpId = lv.employeeId ?? lv.employee?.employeeId;
        if (Number(leaveEmpId) !== Number(employeeId)) return false;
        if (lv.leaveType !== leaveType) return false;
        if (lv.status !== 'Approved') return false;
        return new Date(lv.startDate).getFullYear() === currentYear;
      })
      .reduce((sum, lv) => sum + getLeaveDays(lv.startDate, lv.endDate), 0);

    return { limit, used, remaining: Math.max(0, limit - used) };
  };

  // Get all approved leave records for a specific employee in the current year
  const getEmployeeApprovedLeaves = (employeeId) => {
    const currentYear = new Date().getFullYear();
    return leaves.filter((lv) => {
      const leaveEmpId = lv.employeeId ?? lv.employee?.employeeId;
      if (Number(leaveEmpId) !== Number(employeeId)) return false;
      if (lv.status !== 'Approved') return false;
      return new Date(lv.startDate).getFullYear() === currentYear;
    });
  };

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
    setMessage('');
    setError('');
    try {
      await api.put(`/leaves/${leaveId}/review`, { status });
      setMessage(`Leave request ${status.toLowerCase()}.`);
      loadLeaves();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update leave status.');
    }
  };

  const pendingCount = leaves.filter((l) => l.status === 'Pending').length;
  const approvedCount = leaves.filter((l) => l.status === 'Approved').length;
  const modalApprovedList = balanceModalEmp
    ? getEmployeeApprovedLeaves(balanceModalEmp.employeeId)
    : [];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 shadow-md">
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center">
              <CalendarOff className="w-6 h-6 text-rose-300" />
            </div>
            <div>
              <h3 className="text-xl font-bold tracking-tight">
                {isReviewer ? 'Leave Management & Approvals' : 'Apply for Leave'}
              </h3>
              <p className="text-xs text-slate-300 mt-0.5">
                {isReviewer
                  ? 'Click any Remaining badge to view an employee’s full leave breakdown.'
                  : 'Submit time-off requests and track your remaining leave balance.'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs shrink-0">
            <span className="bg-amber-500/20 text-amber-200 border border-amber-400/30 font-semibold px-3 py-1 rounded-full">
              {pendingCount} Pending
            </span>
            <span className="bg-emerald-500/20 text-emerald-200 border border-emerald-400/30 font-semibold px-3 py-1 rounded-full">
              {approvedCount} Approved
            </span>
          </div>
        </div>
        <div className="absolute -right-8 -top-8 w-40 h-40 bg-indigo-500/20 rounded-full blur-2xl" />
      </div>

      {/* Personal Yearly Leave Balance Cards */}
      {!isAdmin && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {Object.keys(LEAVE_QUOTA).map((type) => {
            const { limit, used, remaining } = getLeaveBalance(user?.employeeId, type);
            const pct = Math.min(100, Math.round((used / limit) * 100));
            return (
              <div key={type} className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    {type} Leave
                  </p>
                  <span
                    className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                      remaining === 0
                        ? 'bg-rose-50 text-rose-700'
                        : 'bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    {remaining} left
                  </span>
                </div>
                <p className="text-2xl font-bold text-slate-900 mt-2 tabular-nums">
                  {used} <span className="text-sm font-medium text-slate-400">/ {limit} days used</span>
                </p>
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden mt-3">
                  <div
                    className={`h-full rounded-full transition-all ${
                      remaining === 0 ? 'bg-rose-500' : 'bg-indigo-600'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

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

      {/* Apply for Leave Form (Hidden for Admin) */}
      {!isAdmin && (
        <form onSubmit={handleApply} className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-6 space-y-5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Send className="w-4 h-4" />
            </div>
            <div>
              <h4 className="font-semibold text-slate-900">New Leave Application</h4>
              <p className="text-xs text-slate-500">Choose leave type, date range, and reason.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">Leave Type</label>
              <select
                value={form.leaveType}
                onChange={(e) => setForm({ ...form, leaveType: e.target.value })}
                className={inputClass}
              >
                <option value="Sick">Sick Leave</option>
                <option value="Casual">Casual Leave</option>
                <option value="Annual">Annual Leave</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">Start Date</label>
              <input
                type="date"
                required
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className={inputClass}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">End Date</label>
              <input
                type="date"
                required
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600">Reason</label>
            <input
              type="text"
              required
              placeholder="Briefly explain your leave request..."
              value={form.reason}
              onChange={(e) => setForm({ ...form, reason: e.target.value })}
              className={inputClass}
            />
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold px-5 py-2.5 rounded-xl shadow-sm transition cursor-pointer"
          >
            <Send className="w-4 h-4" /> Submit Leave Application
          </button>
        </form>
      )}

      {/* Leave History & Approval Table */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/60 flex items-center justify-between">
          <div>
            <h4 className="font-semibold text-slate-900">Leave Requests & History</h4>
            <p className="text-xs text-slate-500">{leaves.length} total request{leaves.length !== 1 ? 's' : ''}</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50/80 text-slate-500 text-xs uppercase tracking-wider border-b border-slate-100">
              <tr>
                <th className="px-6 py-3 font-semibold">Employee</th>
                <th className="px-5 py-3 font-semibold">Type</th>
                <th className="px-5 py-3 font-semibold">Dates</th>
                <th className="px-5 py-3 font-semibold">Remaining</th>
                <th className="px-5 py-3 font-semibold">Reason</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                {isReviewer && <th className="px-6 py-3 font-semibold text-right">Review</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {leaves.map((lv) => {
                const st = statusBadge[lv.status] || statusBadge.Pending;
                const reqDays = getLeaveDays(lv.startDate, lv.endDate);
                const empId = lv.employeeId ?? lv.employee?.employeeId;
                const { remaining, limit } = getLeaveBalance(empId, lv.leaveType);

                return (
                  <tr key={lv.leaveId} className="hover:bg-indigo-50/30 transition-colors">
                    <td className="px-6 py-3.5 font-semibold text-slate-900">{lv.employee?.fullName}</td>
                    <td className="px-5 py-3.5">
                      <span className="text-xs font-medium bg-slate-100 text-slate-700 px-2.5 py-1 rounded-full">
                        {lv.leaveType}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600 text-xs tabular-nums">
                      <p>{new Date(lv.startDate).toLocaleDateString()} – {new Date(lv.endDate).toLocaleDateString()}</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">{reqDays} day{reqDays !== 1 ? 's' : ''}</p>
                    </td>
                    {/* Clickable Remaining Badge: opens breakdown modal */}
                    <td className="px-5 py-3.5">
                      <button
                        type="button"
                        onClick={() =>
                          setBalanceModalEmp({
                            employeeId: empId,
                            fullName: lv.employee?.fullName || 'Employee',
                          })
                        }
                        title="Click to view full leave breakdown"
                        className={`inline-flex items-center text-xs font-semibold px-2.5 py-1 rounded-full tabular-nums border transition cursor-pointer ${
                          remaining === 0
                            ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                            : 'bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100'
                        }`}
                      >
                        {remaining} / {limit} left
                      </button>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600 text-xs max-w-xs">{lv.reason}</td>
                    <td className="px-5 py-3.5">
                      <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full ${st.pill}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                        {lv.status}
                      </span>
                    </td>
                    {isReviewer && (
                      <td className="px-6 py-3.5 text-right">
                        {lv.status === 'Pending' ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              onClick={() => handleReview(lv.leaveId, 'Approved')}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold rounded-lg hover:bg-emerald-100 transition cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" /> Approve
                            </button>
                            <button
                              onClick={() => handleReview(lv.leaveId, 'Rejected')}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold rounded-lg hover:bg-rose-100 transition cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" /> Reject
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">Reviewed</span>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}
              {leaves.length === 0 && (
                <tr>
                  <td colSpan={isReviewer ? 7 : 6} className="px-6 py-10 text-center text-slate-500 text-sm">
                    No leave requests found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Employee Leave Balance Breakdown Modal */}
      {balanceModalEmp && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setBalanceModalEmp(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <h4 className="font-semibold text-base">
                  {balanceModalEmp.fullName} — Leave Breakdown ({new Date().getFullYear()})
                </h4>
                <p className="text-xs text-slate-300 mt-0.5">
                  Yearly quota usage and approved leave reasons.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBalanceModalEmp(null)}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
              {/* Per-Type Quota Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {Object.keys(LEAVE_QUOTA).map((type) => {
                  const { limit, used, remaining } = getLeaveBalance(balanceModalEmp.employeeId, type);
                  const pct = Math.min(100, Math.round((used / limit) * 100));
                  return (
                    <div key={type} className="bg-slate-50 rounded-xl border border-slate-200 p-4">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-600">{type}</span>
                        <span
                          className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                            remaining === 0 ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'
                          }`}
                        >
                          {remaining} left
                        </span>
                      </div>
                      <p className="text-lg font-bold text-slate-900 mt-1.5 tabular-nums">
                        {used} / {limit} days
                      </p>
                      <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden mt-2">
                        <div
                          className={`h-full rounded-full ${remaining === 0 ? 'bg-rose-500' : 'bg-indigo-600'}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Approved Leaves List with Reasons & Day Counts */}
              <div>
                <h5 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2.5">
                  Approved Leaves Taken ({modalApprovedList.length})
                </h5>
                {modalApprovedList.length > 0 ? (
                  <div className="border border-slate-200 rounded-xl overflow-hidden">
                    <table className="w-full text-sm text-left">
                      <thead className="bg-slate-50 text-xs text-slate-500 uppercase border-b border-slate-200">
                        <tr>
                          <th className="px-4 py-2.5 font-semibold">Type</th>
                          <th className="px-4 py-2.5 font-semibold">Dates</th>
                          <th className="px-4 py-2.5 font-semibold">Days</th>
                          <th className="px-4 py-2.5 font-semibold">Reason</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {modalApprovedList.map((item) => (
                          <tr key={item.leaveId}>
                            <td className="px-4 py-2.5">
                              <span className="text-xs font-medium bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full">
                                {item.leaveType}
                              </span>
                            </td>
                            <td className="px-4 py-2.5 text-xs text-slate-600 tabular-nums">
                              {new Date(item.startDate).toLocaleDateString()} – {new Date(item.endDate).toLocaleDateString()}
                            </td>
                            <td className="px-4 py-2.5 text-xs font-semibold text-slate-900 tabular-nums">
                              {getLeaveDays(item.startDate, item.endDate)}d
                            </td>
                            <td className="px-4 py-2.5 text-xs text-slate-700">{item.reason}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-sm text-slate-500 bg-slate-50 border border-slate-200 rounded-xl p-4 text-center">
                    No approved leaves taken yet this year.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}