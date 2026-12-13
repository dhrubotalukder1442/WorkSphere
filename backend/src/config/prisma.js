const { PrismaClient } = require('@prisma/client');

// Create a single shared PrismaClient instance for all controllers
const prisma = new PrismaClient();

module.exports = prisma;