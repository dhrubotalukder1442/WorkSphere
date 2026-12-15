const express = require('express');
const { authenticateToken, authorizeRoles } = require('../middleware/authMiddleware');
const {
  getNotifications,
  markNotificationRead,
  getAnalyticalReport,
} = require('../controllers/reportController');

const router = express.Router();
router.use(authenticateToken);

router.get('/notifications', getNotifications);
router.put('/notifications/:id/read', markNotificationRead);
router.get('/summary', authorizeRoles('Admin', 'HR Manager', 'Team Leader'), getAnalyticalReport);

module.exports = router;