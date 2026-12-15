const express = require('express');
const { authenticateToken, authorizeRoles } = require('../middleware/authMiddleware');
const { createTask, getTasks, updateTaskStatus } = require('../controllers/taskController');

const router = express.Router();
router.use(authenticateToken);

router.post('/', authorizeRoles('Admin', 'Team Leader'), createTask);
router.get('/', getTasks);
router.put('/:id/status', updateTaskStatus);

module.exports = router;