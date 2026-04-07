import React from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';
import { 
  CheckCircle2, 
  Clock, 
  ListTodo, 
  TrendingUp,
  Loader2
} from 'lucide-react';
import { collection, query, where, onSnapshot, orderBy, limit } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { Task, ProductivityStats } from '../types';

export function Dashboard() {
  const [tasks, setTasks] = React.useState<Task[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [stats, setStats] = React.useState<ProductivityStats>({
    totalTasks: 0,
    completedTasks: 0,
    totalHours: 0,
    performanceStatus: 'Good'
  });

  React.useEffect(() => {
    if (!auth.currentUser) return;

    const q = query(
      collection(db, 'tasks'),
      where('userId', '==', auth.currentUser.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const taskList = snapshot.docs.map(doc => {
        const data = doc.data() as Task;
        const today = new Date().toISOString().split('T')[0];
        let effectiveStatus = data.status;
        
        if (data.status !== 'completed' && data.date < today) {
          effectiveStatus = 'incomplete';
        }

        return {
          id: doc.id,
          ...data,
          status: effectiveStatus
        };
      }) as Task[];
      
      setTasks(taskList.slice(0, 5)); // Only show 5 most recent

      const totalHours = taskList.reduce((acc, task) => acc + task.hoursSpent, 0);
      const completed = taskList.filter(t => t.status === 'completed').length;
      
      setStats({
        totalTasks: taskList.length,
        completedTasks: completed,
        totalHours: parseFloat(totalHours.toFixed(1)),
        performanceStatus: totalHours > 30 ? 'Excellent' : totalHours > 15 ? 'Good' : 'Needs Focus'
      });
      
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const chartData = [
    { name: 'Mon', hours: 6 },
    { name: 'Tue', hours: 8 },
    { name: 'Wed', hours: 7 },
    { name: 'Thu', hours: 9 },
    { name: 'Fri', hours: 5 },
    { name: 'Sat', hours: 2 },
    { name: 'Sun', hours: 0 },
  ];

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3">
        <Loader2 className="animate-spin text-emerald-600" size={32} />
        <p className="text-slate-500 font-medium">Loading your dashboard...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="Total Tasks" 
          value={stats.totalTasks} 
          icon={<ListTodo className="text-blue-600" />} 
          trend="Lifetime tasks"
          color="bg-blue-50"
        />
        <StatCard 
          title="Completed" 
          value={stats.completedTasks} 
          icon={<CheckCircle2 className="text-emerald-600" />} 
          trend={`${stats.totalTasks > 0 ? Math.round((stats.completedTasks / stats.totalTasks) * 100) : 0}% rate`}
          color="bg-emerald-50"
        />
        <StatCard 
          title="Hours Worked" 
          value={stats.totalHours} 
          icon={<Clock className="text-amber-600" />} 
          trend="Total recorded"
          color="bg-amber-50"
        />
        <StatCard 
          title="Performance" 
          value={stats.performanceStatus} 
          icon={<TrendingUp className="text-purple-600" />} 
          trend="Based on hours"
          color="bg-purple-50"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Productivity Chart */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-slate-800">Productivity Overview</h3>
            <select className="text-sm border-slate-200 rounded-lg focus:ring-emerald-500 focus:border-emerald-500">
              <option>Last 7 Days</option>
            </select>
          </div>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorHours" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#fff', borderRadius: '8px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                />
                <Area 
                  type="monotone" 
                  dataKey="hours" 
                  stroke="#10b981" 
                  strokeWidth={3}
                  fillOpacity={1} 
                  fill="url(#colorHours)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Tasks */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-800 mb-6">Recent Tasks</h3>
          <div className="space-y-4">
            {tasks.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-10">No recent tasks</p>
            ) : tasks.map((task) => (
              <div key={task.id} className="flex items-start gap-4 p-3 hover:bg-slate-50 rounded-xl transition-colors">
                <div className={`mt-1 w-2 h-2 rounded-full shrink-0 ${
                  task.status === 'completed' ? 'bg-emerald-500' : 
                  task.status === 'incomplete' ? 'bg-red-500' :
                  'bg-amber-500'
                }`} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-900 truncate">{task.taskName}</p>
                  <p className="text-xs text-slate-500">{task.hoursSpent} hours • {task.date}</p>
                </div>
                <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-md ${
                  task.status === 'completed' ? 'bg-emerald-100 text-emerald-700' : 
                  task.status === 'incomplete' ? 'bg-red-100 text-red-700' :
                  'bg-amber-100 text-amber-700'
                }`}>
                  {task.status}
                </span>
              </div>
            ))}
          </div>
          <button className="w-full mt-6 py-2 text-sm font-medium text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors">
            View All Tasks
          </button>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon, trend, color }: { title: string, value: string | number, icon: React.ReactNode, trend: string, color: string }) {
  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between mb-4">
        <div className={`p-3 rounded-xl ${color}`}>
          {icon}
        </div>
        <span className="text-xs font-medium text-slate-400">{trend}</span>
      </div>
      <div>
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <p className="text-2xl font-bold text-slate-900">{value}</p>
      </div>
    </div>
  );
}
