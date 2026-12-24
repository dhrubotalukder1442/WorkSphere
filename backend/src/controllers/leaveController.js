const prisma = require('../config/prisma');

// Helper: safely convert Prisma Json column to array
function toArray(val) {
  return Array.isArray(val) ? val : [];
}

// Employee submits a new leave application (FR-03) and notifies Admin/HR Manager
async function applyLeave(req, res) {
  try {
    const { leaveType, startDate, endDate, reason } = req.body;
    const employeeId = req.user.employeeId;

    if (!leaveType || !startDate || !endDate || !reason) {
      return res.status(400).json({ error: 'All leave fields are required.' });
    }

    const start = new Date(startDate);
    const end = new Date(endDate);
    if (end < start) {
      return res.status(400).json({ error: 'End date cannot be earlier than start date.' });
    }

    const leave = await prisma.leaveRequest.create({
      data: {
        employeeId,
        leaveType,
        startDate: start,
        endDate: end,
        reason,
        status: 'Pending',
      },
    });

    // Notify all active Admins and HR Managers (excluding the applicant)
    const applicant = await prisma.employee.findUnique({
      where: { employeeId },
      select: { fullName: true },
    });

    const reviewers = await prisma.employee.findMany({
      where: {
        role: { in: ['Admin', 'HR Manager'] },
        status: 'Active',
        employeeId: { not: employeeId },
      },
      select: { employeeId: true, notifications: true },
    });

    const applicantName = applicant?.fullName || 'An employee';
    const baseId = Date.now();
    const createdAt = new Date().toISOString();

    await Promise.all(
      reviewers.map((reviewer, idx) => {
        const alert = {
          notificationId: baseId + idx,
          employeeId: reviewer.employeeId,
          title: 'New Leave Request',
          message: `${applicantName} submitted a ${leaveType} leave request (${startDate} to ${endDate}).`,
          isRead: false,
          createdAt,
        };
        return prisma.employee.update({
          where: { employeeId: reviewer.employeeId },
          data: {
            notifications: [alert, ...toArray(reviewer.notifications)],
          },
        });
      })
    );

    res.status(201).json(leave);
  } catch (error) {
    res.status(500).json({ error: 'Failed to submit leave application.' });
  }
}

// Get leave requests (Employees see own history; HR/Team Leader/Admin see all)
async function getLeaves(req, res) {
  try {
    const isReviewer = ['Admin', 'HR Manager', 'Team Leader'].includes(req.user.roleName);
    const leaves = await prisma.leaveRequest.findMany({
      where: isReviewer ? {} : { employeeId: req.user.employeeId },
      include: {
        employee: { select: { fullName: true, department: true, designation: true } },
        approver: { select: { fullName: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json(leaves);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch leave requests.' });
  }
}

// HR Manager or Team Leader approves/rejects a leave request and notifies employee
async function reviewLeave(req, res) {
  try {
    const leaveId = Number(req.params.id);
    const { status, remarks } = req.body;
    const approvedBy = req.user.employeeId;

    if (!['Approved', 'Rejected'].includes(status)) {
      return res.status(400).json({ error: 'Status must be Approved or Rejected.' });
    }

    const updated = await prisma.leaveRequest.update({
      where: { leaveId },
      data: { status, remarks: remarks || null, approvedBy },
    });

    // Append automated notification inside the applicant's employee row
    const applicant = await prisma.employee.findUnique({
      where: { employeeId: updated.employeeId },
      select: { notifications: true },
    });

    const newNotification = {
      notificationId: Date.now(),
      employeeId: updated.employeeId,
      title: `Leave Request ${status}`,
      message: `Your ${updated.leaveType} leave request was ${status.toLowerCase()}.${remarks ? ` Remarks: ${remarks}` : ''}`,
      isRead: false,
      createdAt: new Date().toISOString(),
    };

    await prisma.employee.update({
      where: { employeeId: updated.employeeId },
      data: {
        notifications: [newNotification, ...toArray(applicant?.notifications)],
      },
    });

    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: 'Failed to review leave request.' });
  }
}

module.exports = { applyLeave, getLeaves, reviewLeave };