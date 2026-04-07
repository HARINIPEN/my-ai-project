export interface User {
  uid: string;
  email: string;
  displayName: string;
  joinedDate: string;
  role: 'employee' | 'manager';
}

export interface Task {
  id: string;
  userId: string;
  taskName: string;
  hoursSpent: number;
  status: 'completed' | 'in-progress' | 'pending' | 'incomplete';
  date: string;
  createdAt: number;
}

export interface ProductivityStats {
  totalTasks: number;
  completedTasks: number;
  totalHours: number;
  performanceStatus: string;
}
