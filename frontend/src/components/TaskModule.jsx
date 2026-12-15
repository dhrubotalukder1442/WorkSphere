import { useEffect, useState } from 'react';
import { ClipboardList, PlusCircle } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

export default function TaskModule() {
  const { user } = useAuth();
  const isLeader = ['Admin', 'Team Leader'].includes(user?.roleName);

  const [tasks, setTasks] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [form, setForm] = useState({ assignedTo: '', title: '', description: '', priority: 'Medium', dueDate: '' });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadTasks = async () => {
    try {
      const taskRes = await api.get('/tasks');
      setTasks(taskRes.data);
      if (isLeader) {
        const empRes = await api.get('/employees');
        setEmployees(empRes.data);
      }
    } catch {
      setError('Failed to load tasks.');
    }
  };

  useEffect(() => {
    loadTasks();
  }, []);

  const handleCreateTask = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      await api.post('/tasks', form);
      setMessage('Task created and employee notified.');
      setForm({ assignedTo: '', title: '', description: '', priority: 'Medium', dueDate: '' });
      loadTasks();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create task.');
    }
  };

  const handleStatusChange = async (taskId, status) => {
    try {
      await api.put(`/tasks/${taskId}/status`, { status });
      setMessage(`Task updated to ${status}.`);
      loadTasks();
    } catch {
      setError('Failed to update task status.');
    }
  };

  return (
    <div className="space-y-6">
      {message && <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-lg text-sm">{message}</div>}
      {error && <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg text-sm">{error}</div>}

      {/* Create Task Form (Team Leader & Admin) */}
      {isLeader && (
        <form onSubmit={handleCreateTask} className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
          <h3 className="font-semibold text-slate-800 flex items-center gap-2">
            <PlusCircle className="w-5 h-5 text-indigo-600" />
            Assign New Task & Workflow
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <input
              type="text"
              required
              placeholder="Task Title"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white text-slate-900"
            />
            <select
              required
              value={form.assignedTo}
              onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white text-slate-900"
            >
              <option value="">Assign To Employee</option>
              {employees.map((emp) => (
                <option key={emp.employeeId} value={emp.employeeId}>{emp.fullName} ({emp.role?.roleName})</option>
              ))}
            </select>
            <select
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white text-slate-900"
            >
              <option value="Low">Low Priority</option>
              <option value="Medium">Medium Priority</option>
              <option value="High">High Priority</option>
            </select>
            <input
              type="date"
              required
              value={form.dueDate}
              onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white text-slate-900"
            />
          </div>
          <input
            type="text"
            placeholder="Task Description (optional)"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white text-slate-900"
          />
          <button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-5 py-2 rounded-lg cursor-pointer">
            Assign Task
          </button>
        </form>
      )}

      {/* Task Board Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center gap-2">
          <ClipboardList className="w-5 h-5 text-indigo-600" />
          <h3 className="font-semibold text-slate-800">Tasks & Workflow Progress</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-6 py-3 font-medium">Task</th>
                <th className="px-6 py-3 font-medium">Assigned To</th>
                <th className="px-6 py-3 font-medium">Priority</th>
                <th className="px-6 py-3 font-medium">Due Date</th>
                <th className="px-6 py-3 font-medium">Status</th>
                <th className="px-6 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tasks.map((t) => (
                <tr key={t.taskId}>
                  <td className="px-6 py-3 font-medium text-slate-800">{t.title}</td>
                  <td className="px-6 py-3 text-slate-600">{t.assignee?.fullName}</td>
                  <td className="px-6 py-3 text-slate-600">{t.priority}</td>
                  <td className="px-6 py-3 text-slate-600">{new Date(t.dueDate).toLocaleDateString()}</td>
                  <td className="px-6 py-3">
                    <span className="text-xs font-medium bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-full">
                      {t.status}
                    </span>
                  </td>
                  <td className="px-6 py-3 text-right space-x-2">
                    {t.status === 'Pending' || t.status === 'Rework' ? (
                      <button onClick={() => handleStatusChange(t.taskId, 'In Progress')} className="text-xs bg-amber-100 text-amber-800 px-2.5 py-1 rounded cursor-pointer">
                        Start
                      </button>
                    ) : null}
                    {t.status === 'In Progress' && (
                      <button onClick={() => handleStatusChange(t.taskId, 'Completed')} className="text-xs bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded cursor-pointer">
                        Mark Completed
                      </button>
                    )}
                    {isLeader && t.status === 'Completed' && (
                      <>
                        <button onClick={() => handleStatusChange(t.taskId, 'Approved')} className="text-xs bg-emerald-600 text-white px-2.5 py-1 rounded cursor-pointer">
                          Approve
                        </button>
                        <button onClick={() => handleStatusChange(t.taskId, 'Rework')} className="text-xs bg-rose-100 text-rose-800 px-2.5 py-1 rounded cursor-pointer">
                          Rework
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}