const prisma = require('../config/prisma');

// Team Leader creates and assigns a task with priority & deadline (FR-04)
async function createTask(req, res) {
  try {
    const { assignedTo, title, description, priority, dueDate } = req.body;
    const createdBy = req.user.employeeId;

    if (!assignedTo || !title || !dueDate) {
      return res.status(400).json({ error: 'Assignee, title, and due date are required.' });
    }

    // Verify assignee exists and belongs to this Team Leader (if requester is a Team Leader)
    const assignee = await prisma.employee.findUnique({
      where: { employeeId: Number(assignedTo) },
      select: { employeeId: true, fullName: true, teamLeaderId: true },
    });

    if (!assignee) {
      return res.status(404).json({ error: 'Assigned employee not found.' });
    }

    if (req.user.roleName === 'Team Leader' && assignee.teamLeaderId !== createdBy) {
      return res.status(403).json({
        error: `You can only assign tasks to employees in your team. ${assignee.fullName} is not assigned under you.`,
      });
    }

    const task = await prisma.task.create({
      data: {
        assignedTo: Number(assignedTo),
        createdBy,
        title,
        description: description || '',
        priority: priority || 'Medium',
        dueDate: new Date(dueDate),
        status: 'Pending',
      },
      include: {
        assignee: { select: { fullName: true, department: true } },
        creator: { select: { fullName: true } },
      },
    });

    // Notify assigned employee (FR-05)
    await prisma.notification.create({
      data: {
        employeeId: Number(assignedTo),
        title: 'New Task Assigned',
        message: `You have been assigned "${title}" (Priority: ${task.priority}, Due: ${dueDate}).`,
      },
    });

    res.status(201).json(task);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create task.' });
  }
}

// Get tasks scoped by role (Admin/HR: all; Team Leader: own team; Employee: own tasks)
async function getTasks(req, res) {
  try {
    const role = req.user.roleName;
    let whereClause = { assignedTo: req.user.employeeId };

    if (role === 'Admin' || role === 'HR Manager') {
      whereClause = {};
    } else if (role === 'Team Leader') {
      whereClause = {
        OR: [
          { createdBy: req.user.employeeId },
          { assignee: { teamLeaderId: req.user.employeeId } },
        ],
      };
    }

    const tasks = await prisma.task.findMany({
      where: whereClause,
      include: {
        assignee: { select: { fullName: true, department: true } },
        creator: { select: { fullName: true } },
      },
      orderBy: { dueDate: 'asc' },
    });

    res.json(tasks);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch tasks.' });
  }
}

// Update task workflow status (Employee: In Progress/Completed; Team Leader: Approved/Rework)
async function updateTaskStatus(req, res) {
  try {
    const taskId = Number(req.params.id);
    const { status } = req.body;
    const allowedStatuses = ['Pending', 'In Progress', 'Completed', 'Approved', 'Rework'];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid task status.' });
    }

    const existingTask = await prisma.task.findUnique({
      where: { taskId },
      include: { assignee: { select: { teamLeaderId: true } } },
    });

    if (!existingTask) {
      return res.status(404).json({ error: 'Task not found.' });
    }

    if (
      req.user.roleName === 'Team Leader' &&
      existingTask.assignee.teamLeaderId !== req.user.employeeId &&
      existingTask.createdBy !== req.user.employeeId
    ) {
      return res.status(403).json({
        error: 'You can only review tasks belonging to your team members.',
      });
    }

    const updated = await prisma.task.update({
      where: { taskId },
      data: { status },
    });

    // Notify employee when Team Leader approves or requests rework
    if (['Approved', 'Rework'].includes(status)) {
      await prisma.notification.create({
        data: {
          employeeId: updated.assignedTo,
          title: `Task ${status}`,
          message: `Your task "${updated.title}" was marked as ${status} by your Team Leader.`,
        },
      });
    }

    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update task status.' });
  }
}

module.exports = { createTask, getTasks, updateTaskStatus };