const bcrypt = require('bcryptjs');
const prisma = require('../config/prisma');

// Static RBAC role definitions (no separate roles table needed)
const ROLES = [
  { roleId: 1, roleName: 'Admin' },
  { roleId: 2, roleName: 'HR Manager' },
  { roleId: 3, roleName: 'Team Leader' },
  { roleId: 4, roleName: 'Employee' },
];

function getRoleMeta(roleName) {
  return ROLES.find((r) => r.roleName === roleName) || { roleId: 4, roleName: roleName || 'Employee' };
}

function resolveRoleName(roleId, roleName) {
  if (roleName) return roleName;
  const match = ROLES.find((r) => r.roleId === Number(roleId));
  return match ? match.roleName : null;
}

// Strip sensitive/heavy fields & keep frontend-compatible role object shape
function formatEmployee(emp) {
  const { passwordHash, tasks, notifications, role, ...rest } = emp;
  const roleMeta = getRoleMeta(role);
  return {
    ...rest,
    roleId: roleMeta.roleId,
    roleName: roleMeta.roleName,
    role: roleMeta,
  };
}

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
        teamLeader: {
          select: { employeeId: true, fullName: true },
        },
      },
      orderBy: { employeeId: 'asc' },
    });

    res.json(employees.map(formatEmployee));
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch employees.' });
  }
}

// Create a new employee account (Admin only)
async function createEmployee(req, res) {
  try {
    const { fullName, email, password, department, designation, roleId, role, teamLeaderId } = req.body;
    const resolvedRole = resolveRoleName(roleId, role);

    if (!fullName || !email || !password || !department || !designation || !resolvedRole) {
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
        role: resolvedRole,
        teamLeaderId: teamLeaderId ? Number(teamLeaderId) : null,
        status: 'Active',
        tasks: [],
        notifications: [],
      },
      include: {
        teamLeader: { select: { employeeId: true, fullName: true } },
      },
    });

    res.status(201).json(formatEmployee(newEmployee));
  } catch (error) {
    res.status(500).json({ error: 'Failed to create employee.' });
  }
}

// Update employee profile, role, department, teamLeader, or status (Admin & HR Manager)
async function updateEmployee(req, res) {
  try {
    const employeeId = Number(req.params.id);
    const { fullName, department, designation, roleId, role, status, teamLeaderId } = req.body;

    // Prevent assigning an employee as their own team leader
    if (teamLeaderId && Number(teamLeaderId) === employeeId) {
      return res.status(400).json({ error: 'An employee cannot be their own team leader.' });
    }

    const resolvedRole = roleId || role ? resolveRoleName(roleId, role) : undefined;

    const updated = await prisma.employee.update({
      where: { employeeId },
      data: {
        fullName,
        department,
        designation,
        role: resolvedRole || undefined,
        status,
        teamLeaderId:
          teamLeaderId === '' || teamLeaderId === null
            ? null
            : teamLeaderId
            ? Number(teamLeaderId)
            : undefined,
      },
      include: {
        teamLeader: { select: { employeeId: true, fullName: true } },
      },
    });

    res.json(formatEmployee(updated));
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

// Return the 4 RBAC roles for dropdown selection
async function getRoles(req, res) {
  res.json(ROLES);
}

// Get configured Branch GPS location & 50m radius
async function getOfficeLocation(req, res) {
  try {
    const branch = await prisma.branch.findFirst();
    if (!branch) return res.json(null);
    res.json({
      ...branch,
      locationId: branch.branchId,
      officeName: branch.branchName,
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch branch location.' });
  }
}

// Update Branch GPS coordinates & allowed radius (Admin only)
async function updateOfficeLocation(req, res) {
  try {
    const { branchName, officeName, latitude, longitude, radiusMeters } = req.body;
    const existing = await prisma.branch.findFirst();

    const updated = await prisma.branch.update({
      where: { branchId: existing.branchId },
      data: {
        branchName: branchName || officeName || existing.branchName,
        latitude: Number(latitude),
        longitude: Number(longitude),
        radiusMeters: Number(radiusMeters),
      },
    });
    res.json({
      ...updated,
      locationId: updated.branchId,
      officeName: updated.branchName,
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update branch GPS settings.' });
  }
}

// Get live KPI counts from PostgreSQL for all 4 role dashboards
async function getDashboardStats(req, res) {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const empId = req.user.employeeId;
    const role = req.user.roleName;

    const [
      allEmployeesForTasks,
      totalEmployees,
      presentToday,
      pendingLeaves,
      myTodayAttendance,
      branch,
    ] = await Promise.all([
      prisma.employee.findMany({
        select: { employeeId: true, teamLeaderId: true, tasks: true },
      }),
      prisma.employee.count({ where: { status: 'Active' } }),
      prisma.attendance.count({ where: { attendanceDate: today } }),
      prisma.leaveRequest.count({ where: { status: 'Pending' } }),
      prisma.attendance.findFirst({ where: { employeeId: empId, attendanceDate: today } }),
      prisma.branch.findFirst(),
    ]);

    let pendingTasks = 0;
    let completedTasks = 0;
    let myPendingTasks = 0;
    let myCompletedTasks = 0;

    for (const emp of allEmployeesForTasks) {
      const taskList = Array.isArray(emp.tasks) ? emp.tasks : [];
      for (const t of taskList) {
        // Team Leader only counts tasks from their own team or created by them
        const isInTeam =
          role !== 'Team Leader' ||
          t.createdBy === empId ||
          emp.teamLeaderId === empId;

        if (t.status === 'Pending' || t.status === 'In Progress') {
          if (isInTeam) pendingTasks++;
          if (emp.employeeId === empId) myPendingTasks++;
        } else if (t.status === 'Completed' || t.status === 'Approved') {
          if (isInTeam) completedTasks++;
          if (emp.employeeId === empId) myCompletedTasks++;
        }
      }
    }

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
      radiusMeters: branch?.radiusMeters || 50,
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
          teamLeader: { select: { employeeId: true, fullName: true } },
        },
        orderBy: { employeeId: 'asc' },
      }),
      prisma.attendance.findMany({
        where: { attendanceDate: today },
      }),
    ]);

    const attendanceMap = new Map();
    todayAttendances.forEach((att) => attendanceMap.set(att.employeeId, att));

    const enrichedEmployees = employees.map((emp) => {
      const safe = formatEmployee(emp);
      const att = attendanceMap.get(emp.employeeId) || null;
      return {
        ...safe,
        todayAttendance: att,
        todayStatus: att
          ? att.checkOutTime
            ? 'Checked Out'
            : 'Present'
          : 'Absent',
      };
    });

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