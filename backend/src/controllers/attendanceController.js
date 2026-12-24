const prisma = require('../config/prisma');
const { isWithinOfficeRadius } = require('../utils/haversine');

// Helper: normalize today's date to midnight for daily attendance lookup
function getTodayDate() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
}

// Daily GPS-verified Check-In
async function checkIn(req, res) {
  try {
    const { latitude, longitude } = req.body;
    const employeeId = req.user.employeeId;

    if (latitude == null || longitude == null) {
      return res.status(400).json({ error: 'GPS latitude and longitude are required.' });
    }

    const branch = await prisma.branch.findFirst();
    if (!branch) {
      return res.status(404).json({ error: 'Branch GPS location is not configured.' });
    }

    // Verify 50m proximity
    const gpsCheck = isWithinOfficeRadius(
      Number(latitude),
      Number(longitude),
      branch.latitude,
      branch.longitude,
      branch.radiusMeters
    );

    if (!gpsCheck.allowed) {
      return res.status(403).json({
        error: `Out of range: You are ${gpsCheck.distanceMeters}m away from ${branch.branchName} (allowed: ${branch.radiusMeters}m).`,
        distanceMeters: gpsCheck.distanceMeters,
      });
    }

    const today = getTodayDate();
    const existing = await prisma.attendance.findFirst({
      where: { employeeId, attendanceDate: today },
    });

    if (existing) {
      return res.status(409).json({ error: 'You have already checked in today.' });
    }

    const record = await prisma.attendance.create({
      data: {
        employeeId,
        branchId: branch.branchId,
        attendanceDate: today,
        checkInTime: new Date(),
        checkInLatitude: Number(latitude),
        checkInLongitude: Number(longitude),
        status: 'Present',
      },
    });

    res.status(201).json({
      message: `Checked in successfully (${gpsCheck.distanceMeters}m from ${branch.branchName}).`,
      record,
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to record GPS check-in.' });
  }
}

// Daily GPS-verified Check-Out and worked hours calculation
async function checkOut(req, res) {
  try {
    const { latitude, longitude } = req.body;
    const employeeId = req.user.employeeId;

    if (latitude == null || longitude == null) {
      return res.status(400).json({ error: 'GPS latitude and longitude are required.' });
    }

    const branch = await prisma.branch.findFirst();
    const gpsCheck = isWithinOfficeRadius(
      Number(latitude),
      Number(longitude),
      branch.latitude,
      branch.longitude,
      branch.radiusMeters
    );

    if (!gpsCheck.allowed) {
      return res.status(403).json({
        error: `Out of range: You are ${gpsCheck.distanceMeters}m away from ${branch.branchName} (allowed: ${branch.radiusMeters}m).`,
      });
    }

    const today = getTodayDate();
    const existing = await prisma.attendance.findFirst({
      where: { employeeId, attendanceDate: today },
    });

    if (!existing) {
      return res.status(404).json({ error: 'No check-in record found for today.' });
    }
    if (existing.checkOutTime) {
      return res.status(409).json({ error: 'You have already checked out today.' });
    }

    const now = new Date();
    const workedHours =
      Math.round(((now - new Date(existing.checkInTime)) / (1000 * 60 * 60)) * 100) / 100;

    const updated = await prisma.attendance.update({
      where: { attendanceId: existing.attendanceId },
      data: {
        checkOutTime: now,
        workedHours,
      },
    });

    res.json({
      message: `Checked out successfully. Worked hours: ${workedHours}h.`,
      record: updated,
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to record GPS check-out.' });
  }
}

// Get logged-in employee's attendance history
async function getMyAttendance(req, res) {
  try {
    const logs = await prisma.attendance.findMany({
      where: { employeeId: req.user.employeeId },
      orderBy: { attendanceDate: 'desc' },
      take: 30,
    });
    res.json(logs);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch your attendance logs.' });
  }
}

// Get all attendance logs (Admin & HR Manager)
async function getAllAttendance(req, res) {
  try {
    const logs = await prisma.attendance.findMany({
      include: {
        employee: { select: { fullName: true, email: true, department: true } },
      },
      orderBy: { attendanceDate: 'desc' },
      take: 100,
    });
    res.json(logs);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch attendance logs.' });
  }
}

// Auditable manual attendance correction with mandatory reason (Admin & HR Manager)
async function correctAttendance(req, res) {
  try {
    const attendanceId = Number(req.params.id);
    const { checkInTime, checkOutTime, reason } = req.body;
    const markedBy = req.user.employeeId;

    if (!reason || !reason.trim()) {
      return res.status(400).json({ error: 'Audit reason is required for manual corrections.' });
    }

    const existing = await prisma.attendance.findUnique({ where: { attendanceId } });
    if (!existing) {
      return res.status(404).json({ error: 'Attendance record not found.' });
    }

    const oldTimeStr = `${existing.checkInTime?.toISOString() || 'None'} -> ${existing.checkOutTime?.toISOString() || 'None'}`;
    const newIn = checkInTime ? new Date(checkInTime) : existing.checkInTime;
    const newOut = checkOutTime ? new Date(checkOutTime) : existing.checkOutTime;
    const newTimeStr = `${newIn?.toISOString() || 'None'} -> ${newOut?.toISOString() || 'None'}`;

    const workedHours =
      newIn && newOut
        ? Math.round(((newOut - newIn) / (1000 * 60 * 60)) * 100) / 100
        : existing.workedHours;

    // Atomically update attendance and insert permanent manual attendance log
    const [updated] = await prisma.$transaction([
      prisma.attendance.update({
        where: { attendanceId },
        data: {
          checkInTime: newIn,
          checkOutTime: newOut,
          workedHours,
          status: 'Corrected',
        },
      }),
      prisma.manualAttendance.create({
        data: {
          attendanceId,
          employeeId: existing.employeeId,
          markedBy,
          oldTime: oldTimeStr,
          newTime: newTimeStr,
          reason: reason.trim(),
        },
      }),
    ]);

    res.json({ message: 'Attendance corrected and audit log recorded.', record: updated });
  } catch (error) {
    res.status(500).json({ error: 'Failed to correct attendance.' });
  }
}

// Get permanent manual attendance audit logs (Admin & HR Manager)
async function getExceptionLogs(req, res) {
  try {
    const logs = await prisma.manualAttendance.findMany({
      include: {
        employee: { select: { fullName: true, department: true } },
        marker: { select: { fullName: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Keep response keys compatible with HRPanel.jsx
    const formatted = logs.map((log) => ({
      ...log,
      logId: log.manualId,
      editorId: log.markedBy,
      editor: log.marker,
    }));

    res.json(formatted);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch manual attendance logs.' });
  }
}

// Manually mark attendance for an absent employee with mandatory audit reason (Admin & HR Manager)
async function markManualAttendance(req, res) {
  try {
    const { employeeId, attendanceDate, checkInTime, checkOutTime, reason } = req.body;
    const markedBy = req.user.employeeId;

    if (!employeeId || !reason || !reason.trim()) {
      return res.status(400).json({ error: 'Employee and audit reason are required.' });
    }

    const targetDate = attendanceDate ? new Date(attendanceDate) : getTodayDate();
    targetDate.setHours(0, 0, 0, 0);

    // Prevent duplicate record for the same day
    const existing = await prisma.attendance.findFirst({
      where: { employeeId: Number(employeeId), attendanceDate: targetDate },
    });
    if (existing) {
      return res.status(409).json({
        error: 'Attendance record already exists for this employee on that date. Use Correction instead.',
      });
    }

    const branch = await prisma.branch.findFirst();
    if (!branch) {
      return res.status(404).json({ error: 'Branch GPS location is not configured.' });
    }

    const newIn = checkInTime ? new Date(checkInTime) : new Date();
    const newOut = checkOutTime ? new Date(checkOutTime) : null;
    const workedHours =
      newIn && newOut
        ? Math.round(((newOut - newIn) / (1000 * 60 * 60)) * 100) / 100
        : 0;

    // Atomically create attendance record and manual attendance audit log
    const created = await prisma.$transaction(async (tx) => {
      const att = await tx.attendance.create({
        data: {
          employeeId: Number(employeeId),
          branchId: branch.branchId,
          attendanceDate: targetDate,
          checkInTime: newIn,
          checkOutTime: newOut,
          checkInLatitude: branch.latitude,
          checkInLongitude: branch.longitude,
          workedHours,
          status: 'Corrected',
        },
      });

      await tx.manualAttendance.create({
        data: {
          attendanceId: att.attendanceId,
          employeeId: Number(employeeId),
          markedBy,
          oldTime: 'Absent (No Record)',
          newTime: `${newIn.toISOString()} -> ${newOut ? newOut.toISOString() : 'None'}`,
          reason: reason.trim(),
        },
      });

      return att;
    });

    res.status(201).json({
      message: 'Manual attendance recorded and audit log saved.',
      record: created,
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to mark manual attendance.' });
  }
}

module.exports = {
  checkIn,
  checkOut,
  getMyAttendance,
  getAllAttendance,
  correctAttendance,
  getExceptionLogs,
  markManualAttendance,
};