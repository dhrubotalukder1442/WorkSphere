const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const prisma = new PrismaClient();

async function main() {
  // 1. Seed default Head Office branch GPS location (50m radius)
  await prisma.branch.upsert({
    where: { branchId: 1 },
    update: {},
    create: {
      branchName: 'Head Office',
      latitude: 23.8103,
      longitude: 90.4125,
      radiusMeters: 50,
    },
  });

  // 2. Seed Admin user from .env (keeps credentials out of Git)
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!adminEmail || !adminPassword) {
    console.log('Skipping Admin seed: ADMIN_EMAIL or ADMIN_PASSWORD not set in .env');
    return;
  }

  const hashedPassword = await bcrypt.hash(adminPassword, 10);

  await prisma.employee.upsert({
    where: { email: adminEmail },
    update: { passwordHash: hashedPassword, role: 'Admin' },
    create: {
      fullName: 'System Admin',
      email: adminEmail,
      passwordHash: hashedPassword,
      role: 'Admin',
      department: 'Administration',
      designation: 'Super Admin',
      status: 'Active',
      tasks: [],
      notifications: [],
    },
  });

  console.log(`Seed completed: Head Office Branch and Admin (${adminEmail}) created.`);
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });