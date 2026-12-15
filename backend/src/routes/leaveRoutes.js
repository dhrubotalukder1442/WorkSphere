const express = require('express');
const { authenticateToken, authorizeRoles } = require('../middleware/authMiddleware');
const { applyLeave, getLeaves, reviewLeave } = require('../controllers/leaveController');

const router = express.Router();
router.use(authenticateToken);

router.post('/', applyLeave);
router.get('/', getLeaves);
router.put('/:id/review', authorizeRoles('Admin', 'HR Manager', 'Team Leader'), reviewLeave);

module.exports = router;