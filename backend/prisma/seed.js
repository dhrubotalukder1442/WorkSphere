const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  // 1. Insert the 4 system roles
  const roles = ['Admin', 'HR Manager', 'Team Leader', 'Employee'];
  for (const roleName of roles) {
    await prisma.role.upsert({
      where: { roleName },
      update: {},
      create: { roleName },
    });
  }

  // 2. Insert default Head Office GPS location (50m radius)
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

  // 3. Create default Admin user
  const adminRole = await prisma.role.findUnique({ where: { roleName: 'Admin' } });
  const hashedPassword = await bcrypt.hash('admin123', 10);

  await prisma.employee.upsert({
    where: { email: 'admin@worksphere.com' },
    update: {},
    create: {
      roleId: adminRole.roleId,
      fullName: 'System Admin',
      email: 'admin@worksphere.com',
      passwordHash: hashedPassword,
      department: 'Administration',
      designation: 'Super Admin',
      status: 'Active',
    },
  });

  console.log('Seed completed: Roles, Office Location, and Default Admin created.');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });