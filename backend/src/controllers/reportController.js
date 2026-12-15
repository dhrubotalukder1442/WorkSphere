const prisma = require('../config/prisma');

// Get notifications for the logged-in user (FR-05)
async function getNotifications(req, res) {
  try {
    const notifications = await prisma.notification.findMany({
      where: { employeeId: req.user.employeeId },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
    res.json(notifications);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch notifications.' });
  }
}

// Mark a notification as read
async function markNotificationRead(req, res) {
  try {
    const notificationId = Number(req.params.id);
    await prisma.notification.update({
      where: { notificationId },
      data: { isRead: true },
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
        role: true,
        attendances: true,
        assignedTasks: true,
        leaveRequests: true,
      },
    });

    const summary = employees.map((emp) => ({
      employeeId: emp.employeeId,
      fullName: emp.fullName,
      department: emp.department,
      role: emp.role.roleName,
      totalAttendanceDays: emp.attendances.length,
      totalWorkedHours:
        Math.round(emp.attendances.reduce((acc, a) => acc + (a.workedHours || 0), 0) * 100) / 100,
      completedTasks: emp.assignedTasks.filter((t) => ['Completed', 'Approved'].includes(t.status)).length,
      totalTasks: emp.assignedTasks.length,
      approvedLeaves: emp.leaveRequests.filter((l) => l.status === 'Approved').length,
    }));

    res.json(summary);
  } catch (error) {
    res.status(500).json({ error: 'Failed to generate analytical report.' });
  }
}

module.exports = { getNotifications, markNotificationRead, getAnalyticalReport };