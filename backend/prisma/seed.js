const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const prisma = new PrismaClient();

async function main() {
  // 1. Seed the 4 RBAC roles
  const roles = ['Admin', 'HR Manager', 'Team Leader', 'Employee'];
  for (const roleName of roles) {
    await prisma.role.upsert({
      where: { roleName },
      update: {},
      create: { roleName },
    });
  }

  // 2. Seed default Head Office GPS location (50m radius)
  await prisma.officeLocation.upsert({
    where: { locationId: 1 },
    update: {},
    create: {
      officeName: 'Head Office',
      latitude: 23.8103,
      longitude: 90.4125,
      radiusMeters: 50,
    },
  });

  // 3. Seed Admin user from .env (keeps credentials out of Git)
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!adminEmail || !adminPassword) {
    console.log('Skipping Admin seed: ADMIN_EMAIL or ADMIN_PASSWORD not set in .env');
    return;
  }

  const adminRole = await prisma.role.findUnique({ where: { roleName: 'Admin' } });
  const hashedPassword = await bcrypt.hash(adminPassword, 10);

  await prisma.employee.upsert({
    where: { email: adminEmail },
    update: { passwordHash: hashedPassword },
    create: {
      roleId: adminRole.roleId,
      fullName: 'System Admin',
      email: adminEmail,
      passwordHash: hashedPassword,
      department: 'Administration',
      designation: 'Super Admin',
      status: 'Active',
    },
  });

  console.log(`Seed completed: Roles, Office Location, and Admin (${adminEmail}) created.`);
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });