const prisma = require('../config/prisma');

// Team Leader creates and assigns a task with priority & deadline (FR-04)
async function createTask(req, res) {
  try {
    const { assignedTo, title, description, priority, dueDate } = req.body;
    const createdBy = req.user.employeeId;

    if (!assignedTo || !title || !dueDate) {
      return res.status(400).json({ error: 'Assignee, title, and due date are required.' });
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

// Get tasks (Employees see assigned tasks; Team Leader/Admin/HR see all)
async function getTasks(req, res) {
  try {
    const isManager = ['Admin', 'HR Manager', 'Team Leader'].includes(req.user.roleName);
    const tasks = await prisma.task.findMany({
      where: isManager ? {} : { assignedTo: req.user.employeeId },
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