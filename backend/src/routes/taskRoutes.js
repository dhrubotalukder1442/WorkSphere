const express = require('express');
const { authenticateToken, authorizeRoles } = require('../middleware/authMiddleware');
const { createTask, getTasks, updateTaskStatus } = require('../controllers/taskController');
const { generateTaskHelper } = require('../controllers/aiController');

const router = express.Router();
router.use(authenticateToken);

router.post('/', authorizeRoles('Team Leader'), createTask);
router.get('/', getTasks);
router.put('/:id/status', updateTaskStatus);
router.post('/ai-helper', authorizeRoles('Team Leader'), generateTaskHelper);

module.exports = router;