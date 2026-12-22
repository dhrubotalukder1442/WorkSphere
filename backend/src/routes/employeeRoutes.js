const express = require('express');
const { authenticateToken, authorizeRoles } = require('../middleware/authMiddleware');
const {
  getAllEmployees,
  createEmployee,
  updateEmployee,
  deleteEmployee,
  getRoles,
  getOfficeLocation,
  updateOfficeLocation,
  getDashboardStats,
  getAdminOverviewDetails,
} = require('../controllers/employeeController');

const router = express.Router();

// Require valid JWT for all employee routes
router.use(authenticateToken);

router.get('/stats', getDashboardStats);
router.get('/admin-overview', authorizeRoles('Admin'), getAdminOverviewDetails);
router.get('/roles', authorizeRoles('Admin', 'HR Manager'), getRoles);
router.get('/office-gps', getOfficeLocation);
router.put('/office-gps', authorizeRoles('Admin'), updateOfficeLocation);

router.get('/', authorizeRoles('Admin', 'HR Manager', 'Team Leader'), getAllEmployees);
router.post('/', authorizeRoles('Admin'), createEmployee);
router.put('/:id', authorizeRoles('Admin', 'HR Manager'), updateEmployee);
router.delete('/:id', authorizeRoles('Admin'), deleteEmployee);

module.exports = router;