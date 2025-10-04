import { TrendingUp, CheckCircle2, Clock, AlertCircle } from 'lucide-react';
import { Task } from '../types/database';

interface DashboardStatsProps {
  tasks: Task[];
}

export function DashboardStats({ tasks }: DashboardStatsProps) {
  const totalTasks = tasks.length;

  const completedTasks = tasks.filter(task => {
    return task.column_id && tasks.find(t => t.id === task.id)?.column_id;
  }).length;

  const urgentTasks = tasks.filter(task => task.priority === 'urgent').length;

  const overdueTasks = tasks.filter(task => {
    if (!task.due_date) return false;
    return new Date(task.due_date) < new Date();
  }).length;

  const stats = [
    {
      label: 'Total des tâches',
      value: totalTasks,
      icon: TrendingUp,
      color: 'bg-blue-500',
      bgColor: 'bg-blue-50',
      textColor: 'text-blue-700',
    },
    {
      label: 'En cours',
      value: tasks.filter(t => t.priority !== 'low').length,
      icon: Clock,
      color: 'bg-yellow-500',
      bgColor: 'bg-yellow-50',
      textColor: 'text-yellow-700',
    },
    {
      label: 'Urgent',
      value: urgentTasks,
      icon: AlertCircle,
      color: 'bg-red-500',
      bgColor: 'bg-red-50',
      textColor: 'text-red-700',
    },
    {
      label: 'Terminé',
      value: completedTasks,
      icon: CheckCircle2,
      color: 'bg-green-500',
      bgColor: 'bg-green-50',
      textColor: 'text-green-700',
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      {stats.map((stat) => {
        const Icon = stat.icon;
        return (
          <div
            key={stat.label}
            className={`${stat.bgColor} rounded-xl p-6 border border-gray-200 hover:shadow-md transition-shadow`}
          >
            <div className="flex items-center justify-between mb-3">
              <div className={`w-12 h-12 ${stat.color} rounded-lg flex items-center justify-center`}>
                <Icon className="w-6 h-6 text-white" />
              </div>
              <span className={`text-3xl font-bold ${stat.textColor}`}>
                {stat.value}
              </span>
            </div>
            <p className="text-sm font-medium text-gray-600">{stat.label}</p>
          </div>
        );
      })}
    </div>
  );
}
