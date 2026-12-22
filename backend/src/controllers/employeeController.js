const bcrypt = require('bcryptjs');
const prisma = require('../config/prisma');

// Get employees with role & teamLeader details
// Team Leaders only see employees assigned under them
async function getAllEmployees(req, res) {
  try {
    const whereClause =
      req.user.roleName === 'Team Leader'
        ? { teamLeaderId: req.user.employeeId }
        : {};

    const employees = await prisma.employee.findMany({
      where: whereClause,
      include: {
        role: true,
        teamLeader: {
          select: { employeeId: true, fullName: true },
        },
      },
      orderBy: { employeeId: 'asc' },
    });

    // Strip passwordHash before returning data
    const safeEmployees = employees.map(({ passwordHash, ...emp }) => emp);
    res.json(safeEmployees);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch employees.' });
  }
}

// Create a new employee account (Admin only)
async function createEmployee(req, res) {
  try {
    const { fullName, email, password, department, designation, roleId, teamLeaderId } = req.body;

    if (!fullName || !email || !password || !department || !designation || !roleId) {
      return res.status(400).json({ error: 'All fields are required.' });
    }

    const existing = await prisma.employee.findUnique({ where: { email } });
    if (existing) {
      return res.status(409).json({ error: 'An employee with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const newEmployee = await prisma.employee.create({
      data: {
        fullName,
        email,
        passwordHash,
        department,
        designation,
        roleId: Number(roleId),
        teamLeaderId: teamLeaderId ? Number(teamLeaderId) : null,
        status: 'Active',
      },
      include: {
        role: true,
        teamLeader: { select: { employeeId: true, fullName: true } },
      },
    });

    const { passwordHash: _, ...safeEmployee } = newEmployee;
    res.status(201).json(safeEmployee);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create employee.' });
  }
}

// Update employee profile, role, department, teamLeader, or status (Admin & HR Manager)
async function updateEmployee(req, res) {
  try {
    const employeeId = Number(req.params.id);
    const { fullName, department, designation, roleId, status, teamLeaderId } = req.body;

    // Prevent assigning an employee as their own team leader
    if (teamLeaderId && Number(teamLeaderId) === employeeId) {
      return res.status(400).json({ error: 'An employee cannot be their own team leader.' });
    }

    const updated = await prisma.employee.update({
      where: { employeeId },
      data: {
        fullName,
        department,
        designation,
        roleId: roleId ? Number(roleId) : undefined,
        status,
        teamLeaderId:
          teamLeaderId === '' || teamLeaderId === null
            ? null
            : teamLeaderId
            ? Number(teamLeaderId)
            : undefined,
      },
      include: {
        role: true,
        teamLeader: { select: { employeeId: true, fullName: true } },
      },
    });

    const { passwordHash: _, ...safeEmployee } = updated;
    res.json(safeEmployee);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update employee.' });
  }
}

// Delete an employee record (Admin only)
async function deleteEmployee(req, res) {
  try {
    const employeeId = Number(req.params.id);
    await prisma.employee.delete({ where: { employeeId } });
    res.json({ message: 'Employee deleted successfully.' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete employee.' });
  }
}

// Fetch all 4 RBAC roles for dropdown selection
async function getRoles(req, res) {
  try {
    const roles = await prisma.role.findMany({ orderBy: { roleId: 'asc' } });
    res.json(roles);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch roles.' });
  }
}

// Get configured Office GPS location & 50m radius
async function getOfficeLocation(req, res) {
  try {
    const location = await prisma.officeLocation.findFirst();
    res.json(location);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch office location.' });
  }
}

// Update Office GPS coordinates & allowed radius (Admin only)
async function updateOfficeLocation(req, res) {
  try {
    const { officeName, latitude, longitude, radiusMeters } = req.body;
    const existing = await prisma.officeLocation.findFirst();

    const updated = await prisma.officeLocation.update({
      where: { locationId: existing.locationId },
      data: {
        officeName,
        latitude: Number(latitude),
        longitude: Number(longitude),
        radiusMeters: Number(radiusMeters),
      },
    });
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update office GPS settings.' });
  }
}

// Get live KPI counts from PostgreSQL for all 4 role dashboards
async function getDashboardStats(req, res) {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const empId = req.user.employeeId;

    const [
      totalEmployees,
      presentToday,
      pendingLeaves,
      pendingTasks,
      completedTasks,
      myPendingTasks,
      myCompletedTasks,
      myTodayAttendance,
      office,
    ] = await Promise.all([
      prisma.employee.count({ where: { status: 'Active' } }),
      prisma.attendance.count({ where: { attendanceDate: today } }),
      prisma.leaveRequest.count({ where: { status: 'Pending' } }),
      prisma.task.count({ where: { status: { in: ['Pending', 'In Progress'] } } }),
      prisma.task.count({ where: { status: { in: ['Completed', 'Approved'] } } }),
      prisma.task.count({ where: { assignedTo: empId, status: { in: ['Pending', 'In Progress'] } } }),
      prisma.task.count({ where: { assignedTo: empId, status: { in: ['Completed', 'Approved'] } } }),
      prisma.attendance.findFirst({ where: { employeeId: empId, attendanceDate: today } }),
      prisma.officeLocation.findFirst(),
    ]);

    let myTodayStatus = 'Not Checked In';
    if (myTodayAttendance?.checkOutTime) myTodayStatus = 'Checked Out';
    else if (myTodayAttendance?.checkInTime) myTodayStatus = 'Checked In';

    res.json({
      totalEmployees,
      presentToday,
      absentToday: Math.max(0, totalEmployees - presentToday),
      pendingLeaves,
      pendingTasks,
      completedTasks,
      myPendingTasks,
      myCompletedTasks,
      myTodayStatus,
      radiusMeters: office?.radiusMeters || 50,
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch dashboard stats.' });
  }
}
// Detailed Admin overview: role-wise counts + Present/Absent/All lists for today
async function getAdminOverviewDetails(req, res) {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [employees, todayAttendances] = await Promise.all([
      prisma.employee.findMany({
        include: {
          role: true,
          teamLeader: { select: { employeeId: true, fullName: true } },
        },
        orderBy: [{ roleId: 'asc' }, { employeeId: 'asc' }],
      }),
      prisma.attendance.findMany({
        where: { attendanceDate: today },
      }),
    ]);

    // Map attendance by employeeId for fast lookup
    const attendanceMap = new Map();
    todayAttendances.forEach((att) => attendanceMap.set(att.employeeId, att));

    // Strip passwordHash & attach today's attendance status
    const enrichedEmployees = employees.map(({ passwordHash, ...emp }) => {
      const att = attendanceMap.get(emp.employeeId) || null;
      return {
        ...emp,
        todayAttendance: att,
        todayStatus: att
          ? att.checkOutTime
            ? 'Checked Out'
            : 'Present'
          : 'Absent',
      };
    });

    // Count employees per role
    const roleCounts = enrichedEmployees.reduce((acc, emp) => {
      const rName = emp.role?.roleName || 'Unknown';
      acc[rName] = (acc[rName] || 0) + 1;
      return acc;
    }, {});

    const presentEmployees = enrichedEmployees.filter((emp) => emp.todayAttendance !== null);
    const absentEmployees = enrichedEmployees.filter(
      (emp) => emp.status === 'Active' && emp.todayAttendance === null
    );

    res.json({
      roleCounts,
      allEmployees: enrichedEmployees,
      presentEmployees,
      absentEmployees,
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch admin overview details.' });
  }
}

module.exports = {
  getAllEmployees,
  createEmployee,
  updateEmployee,
  deleteEmployee,
  getRoles,
  getOfficeLocation,
  updateOfficeLocation,
  getDashboardStats,
  getAdminOverviewDetails,
};