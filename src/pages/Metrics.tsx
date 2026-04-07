import React from 'react';
import { Plus, Search, Edit2, Trash2, Filter, Loader2, CheckCircle2 } from 'lucide-react';
import { collection, query, where, onSnapshot, addDoc, deleteDoc, doc, orderBy, updateDoc } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { Task } from '../types';

export function Metrics() {
  const [tasks, setTasks] = React.useState<Task[]>([]);
  const [isAdding, setIsAdding] = React.useState(false);
  const [editingTask, setEditingTask] = React.useState<Task | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [newTaskName, setNewTaskName] = React.useState('');
  const [newHours, setNewHours] = React.useState('');
  const [newDate, setNewDate] = React.useState(new Date().toISOString().split('T')[0]);

  React.useEffect(() => {
    if (!auth.currentUser) return;

    const q = query(
      collection(db, 'tasks'),
      where('userId', '==', auth.currentUser.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const taskList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Task[];
      setTasks(taskList);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching tasks:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser || !newTaskName || !newHours) return;

    try {
      await addDoc(collection(db, 'tasks'), {
        userId: auth.currentUser.uid,
        taskName: newTaskName,
        hoursSpent: parseFloat(newHours),
        status: 'in-progress',
        date: newDate,
        createdAt: Date.now()
      });
      setNewTaskName('');
      setNewHours('');
      setNewDate(new Date().toISOString().split('T')[0]);
      setIsAdding(false);
    } catch (error) {
      console.error("Error adding task:", error);
    }
  };

  const handleUpdateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTask) return;

    try {
      await updateDoc(doc(db, 'tasks', editingTask.id), {
        taskName: editingTask.taskName,
        hoursSpent: editingTask.hoursSpent,
        status: editingTask.status,
        date: editingTask.date
      });
      setEditingTask(null);
    } catch (error) {
      console.error("Error updating task:", error);
    }
  };

  const handleUpdateStatus = async (id: string, newStatus: Task['status']) => {
    try {
      await updateDoc(doc(db, 'tasks', id), {
        status: newStatus
      });
    } catch (error) {
      console.error("Error updating task status:", error);
    }
  };

  const getEffectiveStatus = (task: Task) => {
    if (task.status === 'completed') return 'completed';
    
    const today = new Date().toISOString().split('T')[0];
    if (task.date < today) return 'incomplete';
    
    return task.status;
  };

  const handleDeleteTask = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'tasks', id));
    } catch (error) {
      console.error("Error deleting task:", error);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input 
            type="text" 
            placeholder="Search tasks..." 
            className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all outline-none"
          />
        </div>
        <div className="flex items-center gap-3">
          <button className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 transition-colors">
            <Filter size={18} />
            <span>Filter</span>
          </button>
          <button 
            onClick={() => setIsAdding(true)}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition-colors shadow-lg shadow-emerald-900/10"
          >
            <Plus size={18} />
            <span>Add Task</span>
          </button>
        </div>
      </div>

      {isAdding && (
        <div className="bg-white p-6 rounded-2xl border border-emerald-100 shadow-sm animate-in fade-in slide-in-from-top-4 duration-300">
          <h3 className="text-lg font-semibold text-slate-800 mb-4">Record New Task</h3>
          <form className="grid grid-cols-1 md:grid-cols-3 gap-4" onSubmit={handleAddTask}>
            <div className="space-y-1">
              <label className="text-sm font-medium text-slate-700">Task Name</label>
              <input 
                type="text" 
                required
                value={newTaskName}
                onChange={(e) => setNewTaskName(e.target.value)}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-emerald-500 focus:border-emerald-500" 
                placeholder="What did you work on?" 
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-slate-700">Hours Spent</label>
              <input 
                type="number" 
                step="0.5" 
                required
                value={newHours}
                onChange={(e) => setNewHours(e.target.value)}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-emerald-500 focus:border-emerald-500" 
                placeholder="0.0" 
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-slate-700">Date</label>
              <input 
                type="date" 
                required
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-emerald-500 focus:border-emerald-500" 
              />
            </div>
            <div className="flex items-end gap-2 md:col-span-3 lg:col-span-1">
              <button type="submit" className="flex-1 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors">Save Task</button>
              <button type="button" onClick={() => setIsAdding(false)} className="px-4 py-2 bg-slate-100 text-slate-600 rounded-lg hover:bg-slate-200 transition-colors">Cancel</button>
            </div>
          </form>
        </div>
      )}

      {editingTask && (
        <div className="bg-white p-6 rounded-2xl border border-blue-100 shadow-sm animate-in fade-in slide-in-from-top-4 duration-300">
          <h3 className="text-lg font-semibold text-slate-800 mb-4">Edit Task</h3>
          <form className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4" onSubmit={handleUpdateTask}>
            <div className="space-y-1">
              <label className="text-sm font-medium text-slate-700">Task Name</label>
              <input 
                type="text" 
                required
                value={editingTask.taskName}
                onChange={(e) => setEditingTask({...editingTask, taskName: e.target.value})}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-emerald-500 focus:border-emerald-500" 
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-slate-700">Hours Spent</label>
              <input 
                type="number" 
                step="0.5" 
                required
                value={editingTask.hoursSpent}
                onChange={(e) => setEditingTask({...editingTask, hoursSpent: parseFloat(e.target.value) || 0})}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-emerald-500 focus:border-emerald-500" 
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-slate-700">Status</label>
              <select 
                value={editingTask.status}
                onChange={(e) => setEditingTask({...editingTask, status: e.target.value as Task['status']})}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-emerald-500 focus:border-emerald-500"
              >
                <option value="in-progress">In Progress</option>
                <option value="completed">Completed</option>
                <option value="incomplete">Incomplete</option>
                <option value="pending">Pending</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-slate-700">Date</label>
              <input 
                type="date" 
                required
                value={editingTask.date}
                onChange={(e) => setEditingTask({...editingTask, date: e.target.value})}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-emerald-500 focus:border-emerald-500" 
              />
            </div>
            <div className="flex items-end gap-2 md:col-span-2 lg:col-span-4">
              <button type="submit" className="px-8 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">Update Task</button>
              <button type="button" onClick={() => setEditingTask(null)} className="px-4 py-2 bg-slate-100 text-slate-600 rounded-lg hover:bg-slate-200 transition-colors">Cancel</button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 gap-3">
              <Loader2 className="animate-spin text-emerald-600" size={32} />
              <p className="text-slate-500 font-medium">Fetching your tasks...</p>
            </div>
          ) : tasks.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 gap-3">
              <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center text-slate-300">
                <Plus size={32} />
              </div>
              <p className="text-slate-500 font-medium">No tasks found. Start by adding one!</p>
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Task Name</th>
                  <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Hours</th>
                  <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Date</th>
                  <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tasks.map((task) => (
                  <tr key={task.id} className="hover:bg-slate-50/50 transition-colors group">
                    <td className="px-6 py-4">
                      <span className="text-sm font-medium text-slate-900">{task.taskName}</span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm text-slate-600">{task.hoursSpent}h</span>
                    </td>
                    <td className="px-6 py-4">
                      {(() => {
                        const status = getEffectiveStatus(task);
                        return (
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            status === 'completed' ? 'bg-emerald-100 text-emerald-700' : 
                            status === 'in-progress' ? 'bg-amber-100 text-amber-700' : 
                            status === 'incomplete' ? 'bg-red-100 text-red-700' :
                            'bg-slate-100 text-slate-700'
                          }`}>
                            {status}
                          </span>
                        );
                      })()}
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm text-slate-500">{task.date}</span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        {getEffectiveStatus(task) !== 'completed' && (
                          <button 
                            onClick={() => handleUpdateStatus(task.id, 'completed')}
                            className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                            title="Mark as Completed"
                          >
                            <CheckCircle2 size={16} />
                          </button>
                        )}
                        <button 
                          onClick={() => setEditingTask(task)}
                          className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button 
                          onClick={() => handleDeleteTask(task.id)}
                          className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
