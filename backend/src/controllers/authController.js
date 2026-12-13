const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../config/prisma');

// Authenticates user credentials and verifies selected RBAC role
async function login(req, res) {
  try {
    const { email, password, role } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const employee = await prisma.employee.findUnique({
      where: { email },
      include: { role: true },
    });

    if (!employee) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    // Verify that the selected login role matches the user's assigned role
    if (role && employee.role.roleName !== role) {
      return res.status(403).json({
        error: `Role mismatch. This account is assigned as ${employee.role.roleName}.`,
      });
    }

    if (employee.status !== 'Active') {
      return res.status(403).json({ error: 'Account is inactive. Contact Admin.' });
    }

    const isPasswordValid = await bcrypt.compare(password, employee.passwordHash);
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const payload = {
      employeeId: employee.employeeId,
      roleId: employee.roleId,
      roleName: employee.role.roleName,
      fullName: employee.fullName,
    };

    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1d' });

    return res.json({
      token,
      user: {
        employeeId: employee.employeeId,
        fullName: employee.fullName,
        email: employee.email,
        department: employee.department,
        designation: employee.designation,
        roleName: employee.role.roleName,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ error: 'Internal server error during login.' });
  }
}

module.exports = { login };