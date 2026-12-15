import { useEffect, useState } from 'react';
import { BarChart3, Download } from 'lucide-react';
import api from '../api/axios';

export default function ReportsPanel() {
  const [rows, setRows] = useState([]);

  useEffect(() => {
    api.get('/reports/summary').then((res) => setRows(res.data)).catch(() => {});
  }, []);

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
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
        <h3 className="font-semibold text-slate-800 flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-indigo-600" />
          Attendance, Performance & Department Report
        </h3>
        <button onClick={handleExportCSV} className="flex items-center gap-1.5 text-xs font-medium bg-indigo-600 text-white px-3 py-2 rounded-lg hover:bg-indigo-700 cursor-pointer">
          <Download className="w-4 h-4" /> Export CSV
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
            <tr>
              <th className="px-6 py-3 font-medium">Employee</th>
              <th className="px-6 py-3 font-medium">Department</th>
              <th className="px-6 py-3 font-medium">Attendance</th>
              <th className="px-6 py-3 font-medium">Worked Hours</th>
              <th className="px-6 py-3 font-medium">Tasks (Done/Total)</th>
              <th className="px-6 py-3 font-medium">Approved Leaves</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r) => (
              <tr key={r.employeeId}>
                <td className="px-6 py-3 font-medium text-slate-800">{r.fullName}</td>
                <td className="px-6 py-3 text-slate-600">{r.department}</td>
                <td className="px-6 py-3 text-slate-600">{r.totalAttendanceDays} days</td>
                <td className="px-6 py-3 text-slate-600">{r.totalWorkedHours}h</td>
                <td className="px-6 py-3 text-slate-600">{r.completedTasks} / {r.totalTasks}</td>
                <td className="px-6 py-3 text-slate-600">{r.approvedLeaves}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}