const express = require('express');
const { authenticateToken, authorizeRoles } = require('../middleware/authMiddleware');
const {
  checkIn,
  checkOut,
  getMyAttendance,
  getAllAttendance,
  correctAttendance,
  getExceptionLogs,
} = require('../controllers/attendanceController');

const router = express.Router();

router.use(authenticateToken);

router.post('/check-in', checkIn);
router.post('/check-out', checkOut);
router.get('/my', getMyAttendance);

router.get('/', authorizeRoles('Admin', 'HR Manager'), getAllAttendance);
router.put('/:id/correct', authorizeRoles('Admin', 'HR Manager'), correctAttendance);
router.get('/exceptions', authorizeRoles('Admin', 'HR Manager'), getExceptionLogs);

module.exports = router;