const prisma = require('../config/prisma');

// ============================================================
// Helper: safely convert a Prisma Json column into an array
// ============================================================
function toArray(val) {
  return Array.isArray(val) ? val : [];
}

// ============================================================
// 1. Get Notifications for the Logged-In User (FR-05)
//    Returns the latest 20 notifications, newest first
// ============================================================
async function getNotifications(req, res) {
  try {
    const employee = await prisma.employee.findUnique({
      where: { employeeId: req.user.employeeId },
      select: { notifications: true },
    });

    // Sort notifications by date (newest first) and keep only the latest 20
    const list = toArray(employee?.notifications)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 20);

    res.json(list);
  } catch (error) {
    console.error('getNotifications error:', error);
    res.status(500).json({ error: 'Failed to fetch notifications.' });
  }
}

// ============================================================
// 2. Mark a Single Notification as Read
//    Finds the notification by ID inside the user's JSON list
// ============================================================
async function markNotificationRead(req, res) {
  try {
    const notificationId = Number(req.params.id);
    const employee = await prisma.employee.findUnique({
      where: { employeeId: req.user.employeeId },
      select: { notifications: true },
    });

    // Flip isRead to true only for the matching notificationId
    const updatedList = toArray(employee?.notifications).map((n) =>
      Number(n.notificationId) === notificationId ? { ...n, isRead: true } : n
    );

    await prisma.employee.update({
      where: { employeeId: req.user.employeeId },
      data: { notifications: updatedList },
    });

    res.json({ message: 'Notification marked as read.' });
  } catch (error) {
    console.error('markNotificationRead error:', error);
    res.status(500).json({ error: 'Failed to update notification.' });
  }
}

// ============================================================
// 3. Generate Analytical Report Across All Employees (FR-06)
//    Combines Attendance, Leave Requests, and Tasks metrics
// ============================================================
async function getAnalyticalReport(req, res) {
  try {
    const role = req.user.roleName;
    const empId = req.user.employeeId;

    // Define start and end of today (local server time)
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayEnd = new Date(today);
    todayEnd.setHours(23, 59, 59, 999);

    // Read requested report period: 'all' | 'monthly' | 'half_yearly' | 'yearly' | 'custom'
    const period = req.query.period || 'all';
    let rangeStart = null;
    let rangeEnd = todayEnd;

    if (period === 'monthly') {
      rangeStart = new Date(today.getFullYear(), today.getMonth(), 1);
    } else if (period === 'half_yearly') {
      rangeStart = new Date(today.getFullYear(), today.getMonth() - 5, 1);
    } else if (period === 'yearly') {
      rangeStart = new Date(today.getFullYear(), 0, 1);
    } else if (period === 'custom' && req.query.startDate) {
      rangeStart = new Date(req.query.startDate);
      if (req.query.endDate) {
        rangeEnd = new Date(req.query.endDate);
        rangeEnd.setHours(23, 59, 59, 999);
      }
    }
    rangeStart?.setHours(0, 0, 0, 0);

    // Helper: check if a date falls within the selected report period
    const inRange = (dateVal) => {
      if (!rangeStart) return true;
      if (!dateVal) return false;
      const d = new Date(dateVal);
      return d >= rangeStart && d <= rangeEnd;
    };

    // Team Leaders only see employees assigned under their own team
    const whereClause = role === 'Team Leader' ? { teamLeaderId: empId } : {};

    const employees = await prisma.employee.findMany({
      where: whereClause,
      include: {
        attendances: true,
        leaveRequests: true,
      },
      orderBy: { employeeId: 'asc' },
    });

    const summary = employees.map((emp) => {
      // Filter records by the selected period (Monthly / Half-Yearly / Yearly / All)
      const filteredAttendances = emp.attendances.filter((a) => inRange(a.attendanceDate));
      const filteredLeaves = emp.leaveRequests.filter(
        (l) => inRange(l.startDate) || inRange(l.endDate)
      );
      const taskList = toArray(emp.tasks).filter(
        (t) => inRange(t.createdAt) || inRange(t.dueDate)
      );

      // --- Attendance Metrics (for selected period) ---
      const totalAttendanceDays = filteredAttendances.length;
      const totalWorkedHours =
        Math.round(
          filteredAttendances.reduce((acc, a) => acc + Number(a.workedHours || 0), 0) * 100
        ) / 100;
      const avgWorkedHours =
        totalAttendanceDays > 0
          ? Math.round((totalWorkedHours / totalAttendanceDays) * 100) / 100
          : 0;

      // Most recent attendance date within the period
      const sortedAtt = [...filteredAttendances].sort(
        (a, b) => new Date(b.attendanceDate) - new Date(a.attendanceDate)
      );
      const lastCheckIn = sortedAtt[0]?.attendanceDate || null;

      // --- Today's Live Status & Exact Check-In / Check-Out Times ---
      const todayAtt = emp.attendances.find((a) => {
        const d = new Date(a.attendanceDate);
        return d >= today && d <= todayEnd;
      });

      const todayLeave = emp.leaveRequests.find((l) => {
        if (l.status !== 'Approved') return false;
        const start = new Date(l.startDate);
        start.setHours(0, 0, 0, 0);
        const end = new Date(l.endDate);
        end.setHours(23, 59, 59, 999);
        return today >= start && today <= end;
      });

      let todayStatus = 'Absent';
      if (todayAtt?.checkOutTime) todayStatus = 'Checked Out';
      else if (todayAtt?.checkInTime) todayStatus = 'Checked In';
      else if (todayLeave) todayStatus = 'On Leave';

      // --- Leave Metrics (for selected period) ---
      const approvedLeaveList = filteredLeaves.filter((l) => l.status === 'Approved');
      const totalLeaveDays = approvedLeaveList.reduce((acc, l) => {
        const start = new Date(l.startDate);
        start.setHours(0, 0, 0, 0);
        const end = new Date(l.endDate);
        end.setHours(0, 0, 0, 0);
        const days = Math.max(1, Math.round((end - start) / (1000 * 60 * 60 * 24)) + 1);
        return acc + days;
      }, 0);

      // Base report fields visible to all permitted roles
      const row = {
        employeeId: emp.employeeId,
        fullName: emp.fullName,
        email: emp.email,
        department: emp.department,
        designation: emp.designation,
        role: emp.role,
        status: emp.status,
        todayStatus,
        todayCheckInTime: todayAtt?.checkInTime || null,
        todayCheckOutTime: todayAtt?.checkOutTime || null,
        lastCheckInTime: sortedAtt[0]?.checkInTime || null,
        lastCheckOutTime: sortedAtt[0]?.checkOutTime || null,
        todayLeaveType: todayLeave?.leaveType || null,
        totalAttendanceDays,
        totalWorkedHours,
        avgWorkedHours,
        lastCheckIn,
        approvedLeaves: approvedLeaveList.length,
        totalLeaveDays,
        pendingLeaves: filteredLeaves.filter((l) => l.status === 'Pending').length,
        rejectedLeaves: filteredLeaves.filter((l) => l.status === 'Rejected').length,
      };

      // Task Completion metrics are ONLY included for Team Leader
      if (role === 'Team Leader') {
        const completedTasks = taskList.filter((t) =>
          ['Completed', 'Approved'].includes(t.status)
        ).length;
        const pendingTasks = taskList.filter((t) =>
          ['Pending', 'In Progress', 'Rework'].includes(t.status)
        ).length;
        const reworkTasks = taskList.filter((t) => t.status === 'Rework').length;
        const overdueTasks = taskList.filter((t) => {
          if (['Completed', 'Approved'].includes(t.status)) return false;
          return t.dueDate && new Date(t.dueDate) < today;
        }).length;
        const totalTasks = taskList.length;

        row.completedTasks = completedTasks;
        row.pendingTasks = pendingTasks;
        row.reworkTasks = reworkTasks;
        row.overdueTasks = overdueTasks;
        row.totalTasks = totalTasks;
        row.taskCompletionRate =
          totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
      }

      return row;
    });

    res.json(summary);
  } catch (error) {
    console.error('getAnalyticalReport error:', error);
    res.status(500).json({ error: 'Failed to generate analytical report.' });
  }
}

module.exports = { getNotifications, markNotificationRead, getAnalyticalReport };