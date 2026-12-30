import { useEffect, useState } from 'react';
import {
  BarChart3, Download, Eye, X, Users, Clock, CheckCircle2, CalendarOff, Search, UserCheck,
} from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

// Visual badge styles for today's live attendance/leave status
const todayStatusStyle = {
  'Checked In': { pill: 'bg-emerald-50 text-emerald-700', dot: 'bg-emerald-500' },
  'Checked Out': { pill: 'bg-sky-50 text-sky-700', dot: 'bg-sky-500' },
  'On Leave': { pill: 'bg-indigo-50 text-indigo-700', dot: 'bg-indigo-500' },
  Absent: { pill: 'bg-rose-50 text-rose-700', dot: 'bg-rose-500' },
};

// Format check-in / check-out timestamp safely
function formatDateTime(val) {
  if (!val) return '—';
  const d = new Date(val);
  return `${d.toLocaleDateString()}\n${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
}

export default function ReportsPanel() {
  const { user } = useAuth();
  const role = user?.roleName || 'Employee';
  const isHR = role === 'HR Manager';
  const isTeamLeader = role === 'Team Leader';

  const [rows, setRows] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [deptFilter, setDeptFilter] = useState('All');
  const [period, setPeriod] = useState('monthly'); // 'all' | 'monthly' | 'half_yearly' | 'yearly'
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [previewUrl, setPreviewUrl] = useState(null);

  // Load role-scoped analytical summary from backend
 useEffect(() => {
  const params = new URLSearchParams({ period });
  if (period === 'custom') {
    if (!startDate) return;
    params.set('startDate', startDate);
    if (endDate) params.set('endDate', endDate);
  }
  api
    .get(`/reports/summary?${params.toString()}`)
    .then((res) => setRows(res.data))
    .catch(() => {});
}, [period, startDate, endDate]);

  // Clean up blob URL when preview closes or component unmounts
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  // Unique department list for dropdown filter
  const departments = ['All', ...new Set(rows.map((r) => r.department).filter(Boolean))];

  // Filtered rows used in both the on-screen table and PDF export
  const filteredRows = rows.filter((r) => {
    const matchesDept = deptFilter === 'All' || r.department === deptFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (r.fullName || '').toLowerCase().includes(q) ||
      (r.role || '').toLowerCase().includes(q) ||
      (r.department || '').toLowerCase().includes(q);
    return matchesDept && matchesSearch;
  });

  // Aggregate KPI totals computed from filteredRows
  const totalWorkedHours = filteredRows.reduce((sum, r) => sum + (Number(r.totalWorkedHours) || 0), 0);
  const totalCompletedTasks = filteredRows.reduce((sum, r) => sum + (Number(r.completedTasks) || 0), 0);
  const totalAllTasks = filteredRows.reduce((sum, r) => sum + (Number(r.totalTasks) || 0), 0);
  const totalOverdueTasks = filteredRows.reduce((sum, r) => sum + (Number(r.overdueTasks) || 0), 0);
  const totalApprovedLeaves = filteredRows.reduce((sum, r) => sum + (Number(r.approvedLeaves) || 0), 0);
  const totalLeaveDays = filteredRows.reduce((sum, r) => sum + (Number(r.totalLeaveDays) || 0), 0);
  const totalPendingLeaves = filteredRows.reduce((sum, r) => sum + (Number(r.pendingLeaves) || 0), 0);
  const presentTodayCount = filteredRows.filter((r) =>
    ['Checked In', 'Checked Out'].includes(r.todayStatus)
  ).length;
  const onLeaveTodayCount = filteredRows.filter((r) => r.todayStatus === 'On Leave').length;
  const avgHoursPerStaff = filteredRows.length > 0 ? totalWorkedHours / filteredRows.length : 0;
  const overallCompletionPct =
    totalAllTasks > 0 ? Math.round((totalCompletedTasks / totalAllTasks) * 100) : 0;

  // Dynamic column count for empty table row
  const tableColCount = isHR ? 7 : isTeamLeader ? 7 : 5;

  // Build role-specific KPI cards (only Team Leader sees Task Completion)
  const summaryCards = [
    {
      label: isTeamLeader ? 'Team Members' : 'Total Staff',
      value: filteredRows.length,
      sub: `${presentTodayCount} present • ${onLeaveTodayCount} on leave today`,
      icon: Users,
      color: 'bg-indigo-600 text-white shadow-indigo-200',
    },
    // 👇 শুধু এই ২ নম্বর কার্ডটা পরিবর্তন করা হয়েছে
    isTeamLeader
      ? {
          label: 'Total Worked Hours',
          value: `${totalWorkedHours.toFixed(1)}h`,
          sub: `Avg ${avgHoursPerStaff.toFixed(1)}h per employee`,
          icon: Clock,
          color: 'bg-sky-600 text-white shadow-sky-200',
        }
      : {
          label: 'On Leave Today',
          value: onLeaveTodayCount,
          sub: 'Approved leaves active today',
          icon: CalendarOff,
          color: 'bg-sky-600 text-white shadow-sky-200',
        },
    isTeamLeader
      ? {
          label: 'Tasks Completed',
          value: `${totalCompletedTasks} / ${totalAllTasks}`,
          sub: `${overallCompletionPct}% done • ${totalOverdueTasks} overdue`,
          icon: CheckCircle2,
          color: 'bg-emerald-600 text-white shadow-emerald-200',
        }
      : {
          label: 'Present Today',
          value: `${presentTodayCount} / ${filteredRows.length}`,
          sub: `${Math.max(0, filteredRows.length - presentTodayCount - onLeaveTodayCount)} absent • ${onLeaveTodayCount} on leave`,
          icon: UserCheck,
          color: 'bg-emerald-600 text-white shadow-emerald-200',
        },
    {
      label: 'Approved Leaves',
      value: totalApprovedLeaves,
      sub: `${totalLeaveDays} total days • ${totalPendingLeaves} pending`,
      icon: CalendarOff,
      color: 'bg-amber-500 text-white shadow-amber-200',
    },
  ];

  // Build the styled landscape PDF document tailored to the logged-in role
  const buildPdfDocument = () => {
    const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const generatedAt = new Date().toLocaleString();

    const reportTitle = isHR
      ? 'WorkSphere — HR Attendance & Check-In/Out Report'
      : isTeamLeader
      ? 'WorkSphere — Team Performance & Task Report'
      : 'WorkSphere — Admin Workforce Summary Report';

    // Header Banner
    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, pageWidth, 74, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    doc.text(reportTitle, 40, 34);
    doc.setFontSize(10.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(203, 213, 225);
    const periodLabel = {
      monthly: 'Monthly',
      half_yearly: 'Half-Yearly (Last 6 Months)',
      yearly: 'Yearly',
      all: 'All Time',
      custom: `${startDate || 'Start'} to ${endDate || 'Today'}`,
    }[period];

    doc.text(
      `Generated on: ${generatedAt}  |  Period: ${periodLabel}  |  Department: ${deptFilter}`,
      40,
      54
    );

    // KPI Summary Strip
    const cardW = (pageWidth - 80 - 36) / 4;
    summaryCards.forEach((kpi, i) => {
      const x = 40 + i * (cardW + 12);
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(x, 90, cardW, 50, 6, 6, 'FD');
      doc.setFontSize(8.5);
      doc.setTextColor(100, 116, 139);
      doc.setFont('helvetica', 'bold');
      doc.text(kpi.label.toUpperCase(), x + 12, 108);
      doc.setFontSize(13);
      doc.setTextColor(15, 23, 42);
      doc.text(String(kpi.value), x + 12, 129);
    });

    // Role-specific PDF table headers & rows
    const head = ['Employee', 'Department', 'Today'];
    if (isHR) head.push('Check-In', 'Check-Out');
    head.push('Attendance');
if (isTeamLeader) head.push('Worked Hours');
    if (isTeamLeader) head.push('Tasks (Done/Total)');
    head.push('Leaves (Appr/Days)');

    const body = filteredRows.map((r) => {
      const todayLabel =
        r.todayStatus === 'On Leave' && r.todayLeaveType
          ? `On Leave (${r.todayLeaveType})`
          : r.todayStatus || 'Absent';
      const lastDate = r.lastCheckIn ? new Date(r.lastCheckIn).toLocaleDateString() : '—';
      const leaveText = `${r.approvedLeaves} (${r.totalLeaveDays || 0}d)${
        r.pendingLeaves > 0 ? `\n${r.pendingLeaves} pending` : ''
      }`;

      const row = [`${r.fullName}\n${r.role || ''}`, r.department || '—', todayLabel];
      if (isHR) {
        row.push(formatDateTime(r.lastCheckInTime), formatDateTime(r.lastCheckOutTime));
      }
      row.push(`${r.totalAttendanceDays} days\nLast: ${lastDate}`);
        if (isTeamLeader) {
          row.push(`${r.totalWorkedHours}h\nAvg: ${r.avgWorkedHours || 0}h/d`);
        }
      if (isTeamLeader) {
        const pct =
          r.taskCompletionRate ??
          (r.totalTasks > 0 ? Math.round((r.completedTasks / r.totalTasks) * 100) : 0);
        row.push(
          `${r.completedTasks || 0}/${r.totalTasks || 0} (${pct}%)${
            r.overdueTasks > 0 ? `\n${r.overdueTasks} overdue` : ''
          }`
        );
      }
      row.push(leaveText);
      return row;
    });

    autoTable(doc, {
      startY: 156,
      head: [head],
      body,
      theme: 'grid',
      styles: {
        fontSize: 9.5,
        cellPadding: 7,
        textColor: [30, 41, 59],
        lineColor: [226, 232, 240],
        lineWidth: 0.5,
      },
      headStyles: {
        fillColor: [30, 58, 138],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 9.5,
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
      margin: { left: 40, right: 40, bottom: 40 },
      didDrawPage: () => {
        const pageNumber = doc.internal.getNumberOfPages();
        doc.setFontSize(9);
        doc.setTextColor(100, 116, 139);
        doc.text('WorkSphere — Employee & Workflow Management System', 40, pageHeight - 18);
        doc.text(`Page ${pageNumber}`, pageWidth - 40, pageHeight - 18, { align: 'right' });
      },
    });

    return doc;
  };

  // Open on-screen PDF preview modal before downloading
  const handlePreviewPDF = () => {
    const doc = buildPdfDocument();
    const blob = doc.output('blob');
    const url = URL.createObjectURL(blob);
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return url;
    });
  };

  // Trigger download from preview modal
  const handleDownloadPDF = () => {
    if (!previewUrl) return;
    const a = document.createElement('a');
    a.href = previewUrl;
    a.download = 'worksphere_report.pdf';
    a.click();
  };

  // Close preview modal and free blob memory
  const handleClosePreview = () => {
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
  };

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
                {isHR
                  ? 'HR Attendance & Check-In / Out Report'
                  : isTeamLeader
                  ? 'Team Performance & Task Report'
                  : 'Attendance & Department Report'}
              </h3>
              <p className="text-sm text-slate-300 mt-0.5">
                {isHR
                  ? 'Monitor daily check-in/out times, worked hours, and employee leave records.'
                  : isTeamLeader
                  ? 'Track your team’s attendance, leaves, and task completion progress.'
                  : 'Live operational summary aggregated directly from PostgreSQL.'}
              </p>
            </div>
          </div>
          <button
            onClick={handlePreviewPDF}
            className="self-start sm:self-center inline-flex items-center gap-2 bg-white text-slate-900 hover:bg-indigo-50 text-sm font-semibold px-4 py-2.5 rounded-xl shadow-sm transition cursor-pointer shrink-0"
          >
            <Eye className="w-4 h-4" /> Generate PDF Report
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
                <p className="text-3xl font-bold text-slate-900 mt-2 tabular-nums">{card.value}</p>
                <p className="text-xs text-slate-500 mt-1.5">{card.sub}</p>
              </div>
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center shadow-sm ${card.color}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Detailed Summary Table with Search & Department Filter */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/60 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h4 className="font-semibold text-base text-slate-900">
              {isHR ? 'Daily Check-In / Out Breakdown' : 'Employee Performance Breakdown'}
            </h4>
            <p className="text-xs text-slate-500 mt-0.5">
              {filteredRows.length} of {rows.length} employee record{rows.length !== 1 ? 's' : ''} shown
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              className="px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            >
              <option value="monthly">Monthly</option>
              <option value="half_yearly">Half-Yearly</option>
              <option value="yearly">Yearly</option>
              <option value="all">All Time</option>
              <option value="custom">Custom Range</option>
            </select>

            {period === 'custom' && (
              <>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl text-slate-700"
                />
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl text-slate-700"
                />
              </>
            )}
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
            >
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d === 'All' ? 'All Departments' : d}
                </option>
              ))}
            </select>
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search employee or role..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50/80 text-slate-500 text-xs uppercase tracking-wider border-b border-slate-100">
              <tr>
                <th className="px-6 py-3.5 font-semibold">Employee</th>
                <th className="px-5 py-3.5 font-semibold">Department</th>
                <th className="px-5 py-3.5 font-semibold">Today</th>
                {isHR && <th className="px-5 py-3.5 font-semibold">Check-In</th>}
                {isHR && <th className="px-5 py-3.5 font-semibold">Check-Out</th>}
                <th className="px-5 py-3.5 font-semibold">Attendance</th>
                {isTeamLeader && <th className="px-5 py-3.5 font-semibold">Worked Hours</th>}
                {isTeamLeader && <th className="px-5 py-3.5 font-semibold">Task Completion</th>}
                <th className="px-6 py-3.5 font-semibold text-right">Leaves</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRows.map((r) => {
                const status = r.todayStatus || 'Absent';
                const badge = todayStatusStyle[status] || todayStatusStyle.Absent;
                const pct =
                  r.taskCompletionRate ??
                  (r.totalTasks > 0 ? Math.round((r.completedTasks / r.totalTasks) * 100) : 0);

                return (
                  <tr key={r.employeeId} className="hover:bg-indigo-50/30 transition-colors">
                    {/* Employee Name, Role & Designation */}
                    <td className="px-6 py-4">
                      <p className="font-semibold text-sm text-slate-900">{r.fullName}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {r.role}{r.designation ? ` • ${r.designation}` : ''}
                      </p>
                    </td>

                    {/* Department */}
                    <td className="px-5 py-4 text-slate-700 text-sm font-medium">{r.department}</td>

                    {/* Today's Live Status */}
                    <td className="px-5 py-4">
                      <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full ${badge.pill}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                        {status}
                      </span>
                      {status === 'On Leave' && r.todayLeaveType && (
                        <p className="text-xs text-indigo-600 font-medium mt-1 pl-1">
                          {r.todayLeaveType} Leave
                        </p>
                      )}
                    </td>

                    {/* HR-Only: Today's Exact Check-In & Check-Out Times */}
                    {isHR && (
                      <td className="px-5 py-4 text-sm font-semibold text-slate-800 tabular-nums whitespace-pre-line">
                        {formatDateTime(r.lastCheckInTime)}
                      </td>
                    )}
                    {isHR && (
                      <td className="px-5 py-4 text-sm font-semibold text-slate-800 tabular-nums whitespace-pre-line">
                        {formatDateTime(r.lastCheckOutTime)}
                      </td>
                    )}

                    {/* Attendance Days & Last Check-In */}
                    <td className="px-5 py-4">
                      <p className="text-slate-900 text-sm font-semibold tabular-nums">
                        {r.totalAttendanceDays} days
                      </p>
                      <p className="text-xs text-slate-500 tabular-nums mt-0.5">
                        Last: {r.lastCheckIn ? new Date(r.lastCheckIn).toLocaleDateString() : '—'}
                      </p>
                    </td>

                    {/* Worked Hours & Daily Average -Only for Team Leaders */}
                    {isTeamLeader && (
                      <td className="px-5 py-4">
                        <p className="text-slate-900 text-sm font-semibold tabular-nums">
                          {r.totalWorkedHours}h
                        </p>
                        <p className="text-xs text-slate-500 tabular-nums mt-0.5">
                          Avg: {r.avgWorkedHours || 0}h/day
                        </p>
                      </td>
                    )}

                    {/* Team Leader Only: Task Progress Bar + Overdue/Rework Indicators */}
                    {isTeamLeader && (
                      <td className="px-5 py-4 min-w-[180px]">
                        <div className="flex items-center justify-between text-xs mb-1.5">
                          <span className="font-semibold text-slate-900 tabular-nums">
                            {r.completedTasks || 0} / {r.totalTasks || 0}
                          </span>
                          <span className="text-slate-500 tabular-nums">{pct}%</span>
                        </div>
                        <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-indigo-600 rounded-full transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        {(r.overdueTasks > 0 || r.reworkTasks > 0) && (
                          <p className="text-xs text-rose-600 font-medium mt-1">
                            {r.overdueTasks > 0 ? `${r.overdueTasks} overdue` : ''}
                            {r.overdueTasks > 0 && r.reworkTasks > 0 ? ' • ' : ''}
                            {r.reworkTasks > 0 ? `${r.reworkTasks} rework` : ''}
                          </p>
                        )}
                      </td>
                    )}

                    {/* Leaves Summary */}
                    <td className="px-6 py-4 text-right">
                      <span className="inline-flex items-center justify-center text-xs font-semibold bg-amber-50 text-amber-700 px-3 py-1 rounded-full tabular-nums">
                        {r.approvedLeaves} ({r.totalLeaveDays || 0}d)
                      </span>
                      {r.pendingLeaves > 0 && (
                        <p className="text-xs text-amber-600 font-medium mt-1">
                          {r.pendingLeaves} pending
                        </p>
                      )}
                    </td>
                  </tr>
                );
              })}
              {filteredRows.length === 0 && (
                <tr>
                  <td colSpan={tableColCount} className="px-6 py-10 text-center text-slate-500 text-sm">
                    No report data matches your current filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* On-Screen PDF Preview Modal */}
      {previewUrl && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl h-[85vh] flex flex-col overflow-hidden border border-slate-200">
            <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between gap-3">
              <div>
                <h4 className="font-semibold text-sm">PDF Report Preview</h4>
                <p className="text-xs text-slate-300">Review the generated report before downloading.</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleDownloadPDF}
                  className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold px-4 py-2 rounded-xl transition cursor-pointer"
                >
                  <Download className="w-4 h-4" /> Download PDF
                </button>
                <button
                  onClick={handleClosePreview}
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
                  aria-label="Close preview"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <iframe
              src={previewUrl}
              title="WorkSphere PDF Report Preview"
              className="w-full flex-1 bg-slate-100"
            />
          </div>
        </div>
      )}
    </div>
  );
}