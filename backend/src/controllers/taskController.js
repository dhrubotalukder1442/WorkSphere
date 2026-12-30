const prisma = require('../config/prisma');

// Helper: safely convert Prisma Json column to array
function toArray(val) {
  return Array.isArray(val) ? val : [];
}

// Team Leader creates and assigns a task with priority & deadline (FR-04)
async function createTask(req, res) {
  try {
    const { assignedTo, title, description, priority, dueDate } = req.body;
    const createdBy = req.user.employeeId;

    if (!assignedTo || !title || !dueDate) {
      return res.status(400).json({ error: 'Assignee, title, and due date are required.' });
    }

    const [assignee, creator] = await Promise.all([
      prisma.employee.findUnique({
        where: { employeeId: Number(assignedTo) },
        select: {
          employeeId: true,
          fullName: true,
          department: true,
          teamLeaderId: true,
          tasks: true,
          notifications: true,
        },
      }),
      prisma.employee.findUnique({
        where: { employeeId: createdBy },
        select: { fullName: true },
      }),
    ]);

    if (!assignee) {
      return res.status(404).json({ error: 'Assigned employee not found.' });
    }

    if (req.user.roleName === 'Team Leader' && assignee.teamLeaderId !== createdBy) {
      return res.status(403).json({
        error: `You can only assign tasks to employees in your team. ${assignee.fullName} is not assigned under you.`,
      });
    }

       const hasActiveTask = toArray(assignee.tasks).some((t) =>
        ['Pending', 'In Progress', 'Completed', 'Rework'].includes(t.status)
      );
      if (hasActiveTask) {
        return res.status(400).json({
          error: `${assignee.fullName} already has an unfinished task. Complete and approve it first.`,
        });
      }

    const taskPriority = priority || 'Medium';
    const newTask = {
      taskId: Date.now(),
      assignedTo: Number(assignedTo),
      createdBy,
      title,
      description: description || '',
      priority: taskPriority,
      dueDate: new Date(dueDate).toISOString(),
      status: 'Pending',
      createdAt: new Date().toISOString(),
    };

    const newNotification = {
      notificationId: Date.now() + 1,
      employeeId: Number(assignedTo),
      title: 'New Task Assigned',
      message: `You have been assigned "${title}" (Priority: ${taskPriority}, Due: ${dueDate}).`,
      isRead: false,
      createdAt: new Date().toISOString(),
    };

    // Save both task and notification inside the employee row
    await prisma.employee.update({
      where: { employeeId: Number(assignedTo) },
      data: {
        tasks: [...toArray(assignee.tasks), newTask],
        notifications: [newNotification, ...toArray(assignee.notifications)],
      },
    });

    res.status(201).json({
      ...newTask,
      assignee: { fullName: assignee.fullName, department: assignee.department },
      creator: { fullName: creator?.fullName || 'Unknown' },
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create task.' });
  }
}

// Get tasks scoped by role (Admin/HR: all; Team Leader: own team; Employee: own tasks)
async function getTasks(req, res) {
  try {
    const role = req.user.roleName;
    const empId = req.user.employeeId;

    const employees = await prisma.employee.findMany({
      select: {
        employeeId: true,
        fullName: true,
        department: true,
        teamLeaderId: true,
        tasks: true,
      },
    });

    const empMap = new Map(employees.map((e) => [e.employeeId, e]));
    const result = [];

    for (const emp of employees) {
      const taskList = toArray(emp.tasks);
      for (const t of taskList) {
        let include = false;
        if (role === 'Admin' || role === 'HR Manager') {
          include = true;
        } else if (role === 'Team Leader') {
          include = t.createdBy === empId || emp.teamLeaderId === empId;
        } else {
          include = emp.employeeId === empId;
        }

        if (include) {
          const creator = empMap.get(t.createdBy);
          result.push({
            ...t,
            assignee: { fullName: emp.fullName, department: emp.department },
            creator: { fullName: creator?.fullName || 'Unknown' },
          });
        }
      }
    }

    result.sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch tasks.' });
  }
}

// Update task workflow status (Employee: In Progress/Completed; Team Leader: Approved/Rework)
async function updateTaskStatus(req, res) {
  try {
    const taskId = Number(req.params.id);
   const { status, completionNote, evidenceUrl } = req.body;
    const allowedStatuses = ['Pending', 'In Progress', 'Completed', 'Approved', 'Rework'];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid task status.' });
    }

    const employees = await prisma.employee.findMany({
      select: {
        employeeId: true,
        fullName: true,
        teamLeaderId: true,
        tasks: true,
        notifications: true,
      },
    });

    let targetEmp = null;
    let targetTask = null;

    for (const emp of employees) {
      const found = toArray(emp.tasks).find((t) => Number(t.taskId) === taskId);
      if (found) {
        targetEmp = emp;
        targetTask = found;
        break;
      }
    }

    if (!targetEmp || !targetTask) {
      return res.status(404).json({ error: 'Task not found.' });
    }

    if (
      req.user.roleName === 'Team Leader' &&
      targetEmp.teamLeaderId !== req.user.employeeId &&
      targetTask.createdBy !== req.user.employeeId
    ) {
      return res.status(403).json({
        error: 'You can only review tasks belonging to your team members.',
      });
    }

    // Require completion note when marking a task as Completed
if (status === 'Completed' && (!completionNote || !completionNote.trim())) {
  return res.status(400).json({ error: 'Please provide a completion note as evidence.' });
}

const updatedTask = {
  ...targetTask,
  status,
  ...(status === 'Completed'
    ? {
        completionNote: completionNote.trim(),
        evidenceUrl: evidenceUrl?.trim() || '',
        completedAt: new Date().toISOString(),
      }
    : {}),
};
    const updatedTasks = toArray(targetEmp.tasks).map((t) =>
      Number(t.taskId) === taskId ? updatedTask : t
    );

    const updateData = { tasks: updatedTasks };

    // Notify employee when Team Leader approves or requests rework
    if (['Approved', 'Rework'].includes(status)) {
      const newNotification = {
        notificationId: Date.now(),
        employeeId: targetEmp.employeeId,
        title: `Task ${status}`,
        message: `Your task "${updatedTask.title}" was marked as ${status} by your Team Leader.`,
        isRead: false,
        createdAt: new Date().toISOString(),
      };
      updateData.notifications = [newNotification, ...toArray(targetEmp.notifications)];
    }

    await prisma.employee.update({
      where: { employeeId: targetEmp.employeeId },
      data: updateData,
    });

    // Notify unique task creator and/or Team Leader when an employee completes a task
    if (status === 'Completed') {
      const recipientIds = new Set(
        [targetTask.createdBy, targetEmp.teamLeaderId].filter(
          (id) => id && Number(id) !== req.user.employeeId
        )
      );

      if (recipientIds.size > 0) {
        const recipients = employees.filter((e) => recipientIds.has(e.employeeId));
        const baseId = Date.now();
        const createdAt = new Date().toISOString();

        await Promise.all(
          recipients.map((recipient, idx) => {
            const alert = {
              notificationId: baseId + idx + 1,
              employeeId: recipient.employeeId,
              title: 'Task Completed for Review',
              message: `${targetEmp.fullName} marked "${updatedTask.title}" as Completed.`,
              isRead: false,
              createdAt,
            };
            return prisma.employee.update({
              where: { employeeId: recipient.employeeId },
              data: {
                notifications: [alert, ...toArray(recipient.notifications)],
              },
            });
          })
        );
      }
    }

    res.json(updatedTask);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update task status.' });
  }
}

module.exports = { createTask, getTasks, updateTaskStatus };