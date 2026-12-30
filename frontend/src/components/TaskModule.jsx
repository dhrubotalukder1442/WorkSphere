import { useEffect, useState } from 'react';
import {
  ClipboardList, PlusCircle, CheckCircle2, AlertCircle, Play, Check, RotateCcw,
} from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

const inputClass =
  'w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm bg-slate-50/70 text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition';

const priorityBadge = {
  High: 'bg-rose-50 text-rose-700 border-rose-200',
  Medium: 'bg-amber-50 text-amber-700 border-amber-200',
  Low: 'bg-slate-100 text-slate-600 border-slate-200',
};

const statusBadge = {
  Pending: { pill: 'bg-slate-100 text-slate-700', dot: 'bg-slate-500' },
  'In Progress': { pill: 'bg-amber-50 text-amber-700', dot: 'bg-amber-500' },
  Completed: { pill: 'bg-sky-50 text-sky-700', dot: 'bg-sky-500' },
  Approved: { pill: 'bg-emerald-50 text-emerald-700', dot: 'bg-emerald-500' },
  Rework: { pill: 'bg-rose-50 text-rose-700', dot: 'bg-rose-500' },
};




export default function TaskModule() {
  const { user } = useAuth();
  const isLeader = user?.roleName === 'Team Leader';

  const [tasks, setTasks] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [form, setForm] = useState({ assignedTo: '', title: '', description: '', priority: 'Medium', dueDate: '' });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [evidenceTask, setEvidenceTask] = useState(null);
  const [completionNote, setCompletionNote] = useState('');
  const [evidenceUrl, setEvidenceUrl] = useState('');

  const handleAiSuggest = async () => {
  if (!form.title.trim()) {
    setError('Write a task title first.');
    return;
  }
  setAiLoading(true);
  setError('');
  try {
    const res = await api.post('/tasks/ai-helper', { title: form.title });
    setForm((prev) => ({
      ...prev,
      description: res.data.description,
      priority: res.data.priority,
    }));
  } catch {
    setError('AI suggestion failed.');
  } finally {
    setAiLoading(false);
  }
};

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

  const handleStatusChange = async (taskId, status, extraData = {}) => {
  setMessage('');
  setError('');
  try {
    await api.put(`/tasks/${taskId}/status`, { status, ...extraData });
    setMessage(`Task updated to ${status}.`);
    loadTasks();
  } catch (err) {
    setError(err.response?.data?.error || 'Failed to update task status.');
  }
};

const handleSubmitEvidence = async (e) => {
  e.preventDefault();
  if (!evidenceTask) return;
  await handleStatusChange(evidenceTask.taskId, 'Completed', {
    completionNote,
    evidenceUrl,
  });
  setEvidenceTask(null);
  setCompletionNote('');
  setEvidenceUrl('');
};

  const activeCount = tasks.filter((t) => ['Pending', 'In Progress', 'Rework'].includes(t.status)).length;
  const approvedCount = tasks.filter((t) => t.status === 'Approved').length;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 shadow-md">
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center">
              <ClipboardList className="w-6 h-6 text-indigo-300" />
            </div>
            <div>
              <h3 className="text-xl font-bold tracking-tight">
                {isLeader ? 'Tasks & Team Workflow' : 'My Assigned Tasks'}
              </h3>
              <p className="text-xs text-slate-300 mt-0.5">
                {isLeader
                  ? 'Assign tasks to your team members and review completed work.'
                  : 'Track your priorities, deadlines, and update task progress.'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs shrink-0">
            <span className="bg-amber-500/20 text-amber-200 border border-amber-400/30 font-semibold px-3 py-1 rounded-full">
              {activeCount} Active
            </span>
            <span className="bg-emerald-500/20 text-emerald-200 border border-emerald-400/30 font-semibold px-3 py-1 rounded-full">
              {approvedCount} Approved
            </span>
          </div>
        </div>
        <div className="absolute -right-8 -top-8 w-40 h-40 bg-indigo-500/20 rounded-full blur-2xl" />
      </div>

      {message && (
        <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl text-sm font-medium">
          <CheckCircle2 className="w-4 h-4 shrink-0" /> {message}
        </div>
      )}
      {error && (
        <div className="flex items-center gap-2 bg-rose-50 border border-rose-200 text-rose-800 px-4 py-3 rounded-xl text-sm font-medium">
          <AlertCircle className="w-4 h-4 shrink-0" /> {error}
        </div>
      )}

      {/* Create Task Form (Team Leader & Admin) */}
      {isLeader && (
        <form onSubmit={handleCreateTask} className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-6 space-y-5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <PlusCircle className="w-4 h-4" />
            </div>
            <div>
              <h4 className="font-semibold text-slate-900">Assign New Task</h4>
              <p className="text-xs text-slate-500">
                {user?.roleName === 'Team Leader'
                  ? 'Only employees assigned under your team appear below.'
                  : 'Create and assign a task with priority and deadline.'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">Task Title</label>
              <input
                type="text"
                required
                placeholder="e.g. Build API docs"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className={inputClass}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">Assign To</label>
              <select
                required
                value={form.assignedTo}
                onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}
                className={inputClass}
              >
                <option value="">Select Team Member</option>
                {employees.map((emp) => (
                  <option key={emp.employeeId} value={emp.employeeId}>
                    {emp.fullName} ({emp.role?.roleName})
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">Priority</label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                className={inputClass}
              >
                <option value="Low">Low Priority</option>
                <option value="Medium">Medium Priority</option>
                <option value="High">High Priority</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">Due Date</label>
              <input
                type="date"
                required
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600">Description (Optional)</label>
            <button
              type="button"
              onClick={handleAiSuggest}
              disabled={aiLoading}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer"
            >
              {aiLoading ? 'Generating...' : '✨ Auto-fill with AI'}
            </button>
            <input
              type="text"
              placeholder="Add clear instructions or expected deliverables..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className={inputClass}
            />
          </div>

          {employees.length === 0 && (
            <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 px-3 py-2 rounded-xl">
              No employees are currently assigned under your team. Ask an Admin to assign team members first.
            </p>
          )}

          <button
            type="submit"
            disabled={employees.length === 0}
            className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white text-sm font-semibold px-5 py-2.5 rounded-xl shadow-sm transition cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" /> Assign Task
          </button>
        </form>
      )}

      {/* Task Board Table */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/60 flex items-center justify-between">
          <div>
            <h4 className="font-semibold text-slate-900">Tasks & Workflow Progress</h4>
            <p className="text-xs text-slate-500">{tasks.length} task{tasks.length !== 1 ? 's' : ''} total</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50/80 text-slate-500 text-xs uppercase tracking-wider border-b border-slate-100">
              <tr>
                <th className="px-6 py-3 font-semibold">Task ID</th>
                <th className="px-6 py-3 font-semibold">Task</th>
                <th className="px-5 py-3 font-semibold">Assigned To</th>
                <th className="px-5 py-3 font-semibold">Priority</th>
                <th className="px-5 py-3 font-semibold">Due Date</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-6 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tasks.map((t) => {
                const st = statusBadge[t.status] || statusBadge.Pending;
                const pr = priorityBadge[t.priority] || priorityBadge.Medium;
                return (
                  <tr key={t.taskId} className="hover:bg-indigo-50/30 transition-colors">
                      <td className="px-6 py-3.5 text-xs font-mono text-slate-500">
                       {(() => {     //Task Number Format: TASK-DDMMYY
                          const d = new Date(t.createdAt || Number(t.taskId));
                          const day = String(d.getDate()).padStart(2, '0');
                          const month = String(d.getMonth() + 1).padStart(2, '0');
                          const year = String(d.getFullYear()).slice(-2);
                          return `TASK-${day}${month}${year}`;
                        })()}
                      </td>
                    <td className="px-6 py-3.5 max-w-xs">
                      <p className="font-semibold text-slate-900 leading-tight">{t.title}</p>
                      {t.description && (
                        <p className="text-xs text-slate-500 mt-0.5">{t.description}</p>
                      )}
                      {t.completionNote && (
                        <div className="mt-1.5 p-2 rounded-lg bg-sky-50/70 border border-sky-100 text-xs text-slate-700">
                          <span className="font-semibold text-sky-800">Evidence:</span> {t.completionNote}
                          {t.evidenceUrl && (
                            <a
                              href={t.evidenceUrl.startsWith('http') ? t.evidenceUrl : `https://${t.evidenceUrl}`}
                              target="_blank"
                              rel="noreferrer"
                              className="block mt-1 text-indigo-600 font-semibold hover:underline"
                            >
                              View Evidence Link ↗
                            </a>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-slate-700 text-xs font-medium">
                      {t.assignee?.fullName}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className={`inline-flex text-xs font-semibold px-2.5 py-0.5 rounded-full border ${pr}`}>
                        {t.priority}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600 text-xs tabular-nums">
                      {new Date(t.dueDate).toLocaleDateString()}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full ${st.pill}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                        {t.status}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        {(t.status === 'Pending' || t.status === 'Rework') && (
                          <button
                            onClick={() => handleStatusChange(t.taskId, 'In Progress')}
                            className="inline-flex items-center gap-1 text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 px-2.5 py-1.5 rounded-lg hover:bg-amber-100 transition cursor-pointer"
                          >
                            <Play className="w-3 h-3" /> Start
                          </button>
                        )}
                        {t.status === 'In Progress' && (
                            <button
                              onClick={() => {
                                setEvidenceTask(t);
                                setCompletionNote(t.completionNote || '');
                                setEvidenceUrl(t.evidenceUrl || '');
                              }}
                              className="inline-flex items-center gap-1 text-xs font-semibold bg-sky-50 text-sky-700 border border-sky-200 px-2.5 py-1.5 rounded-lg hover:bg-sky-100 transition cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" /> Mark Completed
                            </button>
                          )}
                        {isLeader && t.status === 'Completed' && (
                          <>
                            <button
                              onClick={() => handleStatusChange(t.taskId, 'Approved')}
                              className="inline-flex items-center gap-1 text-xs font-semibold bg-emerald-600 text-white px-2.5 py-1.5 rounded-lg hover:bg-emerald-700 transition cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" /> Approve
                            </button>
                            <button
                              onClick={() => handleStatusChange(t.taskId, 'Rework')}
                              className="inline-flex items-center gap-1 text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 px-2.5 py-1.5 rounded-lg hover:bg-rose-100 transition cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" /> Rework
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {tasks.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-slate-500 text-sm">
                    No tasks found yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      {/* Task Completion Evidence Modal */}
{evidenceTask && (
  <div
    className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
    onClick={() => setEvidenceTask(null)}
  >
    <form
      onSubmit={handleSubmitEvidence}
      onClick={(e) => e.stopPropagation()}
      className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md p-6 space-y-4"
    >
      <div>
        <h4 className="font-semibold text-slate-900">Submit Completion Evidence</h4>
        <p className="text-xs text-slate-500 mt-0.5">{evidenceTask.title}</p>
      </div>

      <div className="space-y-1">
        <label className="text-xs font-semibold text-slate-600">Completion Note (Required)</label>
        <textarea
          required
          rows={3}
          placeholder="Briefly describe what you completed..."
          value={completionNote}
          onChange={(e) => setCompletionNote(e.target.value)}
          className={inputClass}
        />
      </div>

      <div className="space-y-1">
        <label className="text-xs font-semibold text-slate-600">Evidence Link (Optional)</label>
        <input
          type="text"
          placeholder="GitHub PR / Drive / Demo link..."
          value={evidenceUrl}
          onChange={(e) => setEvidenceUrl(e.target.value)}
          className={inputClass}
        />
      </div>

      <div className="flex items-center justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={() => setEvidenceTask(null)}
          className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="px-4 py-2 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-xl cursor-pointer"
        >
          Submit & Mark Completed
        </button>
      </div>
    </form>
  </div>
)}
    </div>
  );
}