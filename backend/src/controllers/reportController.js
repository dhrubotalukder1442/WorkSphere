const prisma = require('../config/prisma');

// Helper: safely convert Prisma Json column to array
function toArray(val) {
  return Array.isArray(val) ? val : [];
}

// Get notifications for the logged-in user (FR-05)
async function getNotifications(req, res) {
  try {
    const employee = await prisma.employee.findUnique({
      where: { employeeId: req.user.employeeId },
      select: { notifications: true },
    });

    const list = toArray(employee?.notifications)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 20);

    res.json(list);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch notifications.' });
  }
}

// Mark a notification as read
async function markNotificationRead(req, res) {
  try {
    const notificationId = Number(req.params.id);
    const employee = await prisma.employee.findUnique({
      where: { employeeId: req.user.employeeId },
      select: { notifications: true },
    });

    const updatedList = toArray(employee?.notifications).map((n) =>
      Number(n.notificationId) === notificationId ? { ...n, isRead: true } : n
    );

    await prisma.employee.update({
      where: { employeeId: req.user.employeeId },
      data: { notifications: updatedList },
    });

    res.json({ message: 'Notification marked as read.' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update notification.' });
  }
}

// Generate analytical summary report across departments, attendance, and tasks (FR-06)
async function getAnalyticalReport(req, res) {
  try {
    const employees = await prisma.employee.findMany({
      include: {
        attendances: true,
        leaveRequests: true,
      },
    });

    const summary = employees.map((emp) => {
      const taskList = toArray(emp.tasks);
      return {
        employeeId: emp.employeeId,
        fullName: emp.fullName,
        department: emp.department,
        role: emp.role,
        totalAttendanceDays: emp.attendances.length,
        totalWorkedHours:
          Math.round(emp.attendances.reduce((acc, a) => acc + (a.workedHours || 0), 0) * 100) / 100,
        completedTasks: taskList.filter((t) => ['Completed', 'Approved'].includes(t.status)).length,
        totalTasks: taskList.length,
        approvedLeaves: emp.leaveRequests.filter((l) => l.status === 'Approved').length,
      };
    });

    res.json(summary);
  } catch (error) {
    res.status(500).json({ error: 'Failed to generate analytical report.' });
  }
}

module.exports = { getNotifications, markNotificationRead, getAnalyticalReport };