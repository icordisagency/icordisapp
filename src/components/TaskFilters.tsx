import { Search, Filter, X } from 'lucide-react';
import { TaskPriority } from '../types/database';

interface TaskFiltersProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  selectedPriority: TaskPriority | 'all';
  onPriorityChange: (priority: TaskPriority | 'all') => void;
  showOverdue: boolean;
  onShowOverdueChange: (show: boolean) => void;
}

export function TaskFilters({
  searchQuery,
  onSearchChange,
  selectedPriority,
  onPriorityChange,
  showOverdue,
  onShowOverdueChange,
}: TaskFiltersProps) {
  const priorities: Array<TaskPriority | 'all'> = ['all', 'urgent', 'high', 'medium', 'low'];

  const hasActiveFilters = searchQuery || selectedPriority !== 'all' || showOverdue;

  const clearFilters = () => {
    onSearchChange('');
    onPriorityChange('all');
    onShowOverdueChange(false);
  };

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4 mb-6">
      <div className="flex flex-col md:flex-row gap-4">
        <div className="flex-1">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Rechercher des tâches..."
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        <div className="flex gap-2 items-center">
          <Filter className="w-5 h-5 text-gray-500" />
          <select
            value={selectedPriority}
            onChange={(e) => onPriorityChange(e.target.value as TaskPriority | 'all')}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            {priorities.map((priority) => (
              <option key={priority} value={priority}>
                {priority === 'all' ? 'Toutes les priorités' : priority.charAt(0).toUpperCase() + priority.slice(1)}
              </option>
            ))}
          </select>

          <label className="flex items-center gap-2 px-3 py-2 border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors">
            <input
              type="checkbox"
              checked={showOverdue}
              onChange={(e) => onShowOverdueChange(e.target.checked)}
              className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
            />
            <span className="text-sm font-medium text-gray-700">En retard uniquement</span>
          </label>

          {hasActiveFilters && (
            <button
              onClick={clearFilters}
              className="flex items-center gap-2 px-3 py-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
              title="Clear filters"
            >
              <X className="w-4 h-4" />
              <span className="text-sm font-medium">Effacer</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
