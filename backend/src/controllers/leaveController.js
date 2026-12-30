const prisma = require('../config/prisma');

// Annual company leave quota (days per calendar year)
const LEAVE_QUOTA = {
  Sick: 10,
  Casual: 12,
  Annual: 15,
};

// Helper: safely convert Prisma Json column to array
function toArray(val) {
  return Array.isArray(val) ? val : [];
}

// Helper: inclusive day count between startDate and endDate
function getLeaveDays(startDate, endDate) {
  const start = new Date(startDate);
  start.setHours(0, 0, 0, 0);
  const end = new Date(endDate);
  end.setHours(0, 0, 0, 0);
  return Math.max(1, Math.round((end - start) / (1000 * 60 * 60 * 24)) + 1);
}

// Helper: calculate remaining yearly leave balance for an employee & leaveType
async function getRemainingLeaveDays(employeeId, leaveType) {
  const limit = LEAVE_QUOTA[leaveType] ?? 10;
  const currentYear = new Date().getFullYear();
  const yearStart = new Date(currentYear, 0, 1);
  const yearEnd = new Date(currentYear, 11, 31, 23, 59, 59, 999);

  const approved = await prisma.leaveRequest.findMany({
    where: {
      employeeId: Number(employeeId),
      leaveType,
      status: 'Approved',
      startDate: { gte: yearStart, lte: yearEnd },
    },
  });

  const used = approved.reduce((sum, l) => sum + getLeaveDays(l.startDate, l.endDate), 0);
  return { limit, used, remaining: Math.max(0, limit - used) };
}

// Submit a new leave application (FR-03), enforce quota, and notify HR Manager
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

    // Block application if requested days exceed remaining yearly quota
    const requestedDays = getLeaveDays(startDate, endDate);
    const { limit, remaining } = await getRemainingLeaveDays(employeeId, leaveType);
    if (requestedDays > remaining) {
      return res.status(400).json({
        error: `Not enough ${leaveType} Leave balance. You requested ${requestedDays} day(s), but only ${remaining} of ${limit} day(s) remain this year.`,
      });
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

    // Notify all active HR Managers (excluding the applicant)
    const applicant = await prisma.employee.findUnique({
      where: { employeeId },
      select: { fullName: true },
    });

    const reviewers = await prisma.employee.findMany({
      where: {
        role: 'HR Manager',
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
    console.error('applyLeave error:', error);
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
    console.error('getLeaves error:', error);
    res.status(500).json({ error: 'Failed to fetch leave requests.' });
  }
}

// HR Manager approves/rejects a leave request (with quota check) and notifies employee
async function reviewLeave(req, res) {
  try {
    const leaveId = Number(req.params.id);
    const { status, remarks } = req.body;
    const approvedBy = req.user.employeeId;

    if (!['Approved', 'Rejected'].includes(status)) {
      return res.status(400).json({ error: 'Status must be Approved or Rejected.' });
    }

    // Fetch existing leave request first
    const existing = await prisma.leaveRequest.findUnique({ where: { leaveId } });
    if (!existing) {
      return res.status(404).json({ error: 'Leave request not found.' });
    }

    // Verify employee still has enough remaining balance before approving
    if (status === 'Approved') {
      const requestedDays = getLeaveDays(existing.startDate, existing.endDate);
      const { remaining } = await getRemainingLeaveDays(existing.employeeId, existing.leaveType);

      if (requestedDays > remaining) {
        return res.status(400).json({
          error: `Cannot approve: employee only has ${remaining} ${existing.leaveType} Leave day(s) remaining (requested ${requestedDays}).`,
        });
      }
    }

    const updated = await prisma.leaveRequest.update({
      where: { leaveId },
      data: { status, remarks: remarks || null, approvedBy },
    });

    // Notify the applicant about the decision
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
    console.error('reviewLeave error:', error);
    res.status(500).json({ error: 'Failed to review leave request.' });
  }
}

module.exports = { applyLeave, getLeaves, reviewLeave };