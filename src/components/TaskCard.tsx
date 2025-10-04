import { Calendar, AlertCircle } from 'lucide-react';
import { Task } from '../types/database';

interface TaskCardProps {
  task: Task;
  onClick: () => void;
}

const priorityColors = {
  urgent: 'bg-red-100 text-red-700 border-red-200',
  high: 'bg-orange-100 text-orange-700 border-orange-200',
  medium: 'bg-yellow-100 text-yellow-700 border-yellow-200',
  low: 'bg-green-100 text-green-700 border-green-200',
};

const priorityIcons = {
  urgent: '🔴',
  high: '🟠',
  medium: '🟡',
  low: '🟢',
};

export function TaskCard({ task, onClick }: TaskCardProps) {
  const isOverdue = task.due_date && new Date(task.due_date) < new Date();

  return (
    <div
      onClick={onClick}
      className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm hover:shadow-md hover:-translate-y-0.5 hover:border-blue-300 transition-all duration-200 cursor-pointer group"
    >
      <div className="flex items-start justify-between mb-2">
        <h3 className="font-medium text-gray-900 group-hover:text-blue-600 transition-colors duration-200 flex-1">
          {task.title}
        </h3>
        <span className="text-lg ml-2 transition-transform duration-200 group-hover:scale-110">{priorityIcons[task.priority]}</span>
      </div>

      {task.description && (
        <p className="text-sm text-gray-600 mb-3 line-clamp-2">
          {task.description}
        </p>
      )}

      <div className="flex items-center gap-2 flex-wrap">
        <span className={`text-xs px-2 py-1 rounded-full border ${priorityColors[task.priority]}`}>
          {task.priority.charAt(0).toUpperCase() + task.priority.slice(1)}
        </span>

        {task.due_date && (
          <div className={`flex items-center gap-1 text-xs px-2 py-1 rounded-full ${
            isOverdue
              ? 'bg-red-100 text-red-700 border border-red-200'
              : 'bg-gray-100 text-gray-700 border border-gray-200'
          }`}>
            {isOverdue ? (
              <AlertCircle className="w-3 h-3" />
            ) : (
              <Calendar className="w-3 h-3" />
            )}
            {new Date(task.due_date).toLocaleDateString('fr-FR', {
              month: 'short',
              day: 'numeric'
            })}
          </div>
        )}
      </div>
    </div>
  );
}
