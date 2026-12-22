import { useEffect, useState } from 'react';
import { BarChart3, Download, Users, Clock, CheckCircle2, CalendarOff } from 'lucide-react';
import api from '../api/axios';

export default function ReportsPanel() {
  const [rows, setRows] = useState([]);

  useEffect(() => {
    api.get('/reports/summary').then((res) => setRows(res.data)).catch(() => {});
  }, []);

  // Compute live aggregate totals for the top summary cards
  const totalWorkedHours = rows.reduce((sum, r) => sum + (Number(r.totalWorkedHours) || 0), 0);
  const totalCompletedTasks = rows.reduce((sum, r) => sum + (Number(r.completedTasks) || 0), 0);
  const totalAllTasks = rows.reduce((sum, r) => sum + (Number(r.totalTasks) || 0), 0);
  const totalApprovedLeaves = rows.reduce((sum, r) => sum + (Number(r.approvedLeaves) || 0), 0);

  // Export summary report as CSV
  const handleExportCSV = () => {
    const headers = ['Employee', 'Department', 'Role', 'Attendance Days', 'Worked Hours', 'Completed Tasks', 'Total Tasks', 'Approved Leaves'];
    const csvRows = [
      headers.join(','),
      ...rows.map((r) =>
        [r.fullName, r.department, r.role, r.totalAttendanceDays, r.totalWorkedHours, r.completedTasks, r.totalTasks, r.approvedLeaves].join(',')
      ),
    ];
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'worksphere_report.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const summaryCards = [
    { label: 'Total Staff', value: rows.length, icon: Users, color: 'bg-indigo-600 text-white shadow-indigo-200' },
    { label: 'Total Worked Hours', value: `${totalWorkedHours.toFixed(1)}h`, icon: Clock, color: 'bg-sky-600 text-white shadow-sky-200' },
    { label: 'Tasks Completed', value: `${totalCompletedTasks} / ${totalAllTasks}`, icon: CheckCircle2, color: 'bg-emerald-600 text-white shadow-emerald-200' },
    { label: 'Approved Leaves', value: totalApprovedLeaves, icon: CalendarOff, color: 'bg-amber-500 text-white shadow-amber-200' },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 shadow-md">
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center">
              <BarChart3 className="w-6 h-6 text-indigo-300" />
            </div>
            <div>
              <h3 className="text-xl font-bold tracking-tight">
                Attendance, Performance & Department Report
              </h3>
              <p className="text-xs text-slate-300 mt-0.5">
                Live operational summary aggregated directly from PostgreSQL.
              </p>
            </div>
          </div>
          <button
            onClick={handleExportCSV}
            className="self-start sm:self-center inline-flex items-center gap-2 bg-white text-slate-900 hover:bg-indigo-50 text-xs font-semibold px-4 py-2.5 rounded-xl shadow-sm transition cursor-pointer shrink-0"
          >
            <Download className="w-4 h-4" /> Export CSV
          </button>
        </div>
        <div className="absolute -right-8 -top-8 w-40 h-40 bg-indigo-500/20 rounded-full blur-2xl" />
      </div>

      {/* Live Aggregate KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 flex items-start justify-between"
            >
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{card.label}</p>
                <p className="text-2xl font-bold text-slate-900 mt-2 tabular-nums">{card.value}</p>
              </div>
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shadow-sm ${card.color}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Detailed Summary Table */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/60 flex items-center justify-between">
          <div>
            <h4 className="font-semibold text-slate-900">Employee Performance Breakdown</h4>
            <p className="text-xs text-slate-500">{rows.length} employee record{rows.length !== 1 ? 's' : ''}</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50/80 text-slate-500 text-xs uppercase tracking-wider border-b border-slate-100">
              <tr>
                <th className="px-6 py-3 font-semibold">Employee</th>
                <th className="px-5 py-3 font-semibold">Department</th>
                <th className="px-5 py-3 font-semibold">Attendance</th>
                <th className="px-5 py-3 font-semibold">Worked Hours</th>
                <th className="px-5 py-3 font-semibold">Task Completion</th>
                <th className="px-6 py-3 font-semibold text-right">Approved Leaves</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => {
                const pct = r.totalTasks > 0 ? Math.round((r.completedTasks / r.totalTasks) * 100) : 0;
                return (
                  <tr key={r.employeeId} className="hover:bg-indigo-50/30 transition-colors">
                    <td className="px-6 py-3.5">
                      <p className="font-semibold text-slate-900">{r.fullName}</p>
                      <p className="text-[11px] text-slate-500">{r.role}</p>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600 text-xs font-medium">{r.department}</td>
                    <td className="px-5 py-3.5 text-slate-800 text-xs font-semibold tabular-nums">
                      {r.totalAttendanceDays} days
                    </td>
                    <td className="px-5 py-3.5 text-slate-800 text-xs font-semibold tabular-nums">
                      {r.totalWorkedHours}h
                    </td>
                    <td className="px-5 py-3.5 min-w-[160px]">
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-semibold text-slate-800 tabular-nums">
                          {r.completedTasks} / {r.totalTasks}
                        </span>
                        <span className="text-slate-500 tabular-nums">{pct}%</span>
                      </div>
                      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-indigo-600 rounded-full transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <span className="inline-flex items-center justify-center text-xs font-semibold bg-amber-50 text-amber-700 px-2.5 py-1 rounded-full tabular-nums">
                        {r.approvedLeaves}
                      </span>
                    </td>
                  </tr>
                );
              })}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-slate-500 text-sm">
                    No report data available yet.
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