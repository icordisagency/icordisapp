import { useState, useMemo } from 'react';
import { Plus } from 'lucide-react';
import { useBoard } from '../contexts/BoardContext';
import { TaskCard } from './TaskCard';
import { TaskDetailModal } from './TaskDetailModal';
import { TaskFilters } from './TaskFilters';
import { DashboardStats } from './DashboardStats';
import { Task, TaskPriority } from '../types/database';

interface BoardViewProps {
  organizationId?: string;
}

export function BoardView({ organizationId }: BoardViewProps = {}) {
  const { columns, tasks, createTask, updateTask, deleteTask, moveTask, currentBoard } = useBoard();
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [newTaskColumnId, setNewTaskColumnId] = useState<string | null>(null);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [draggedTask, setDraggedTask] = useState<Task | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPriority, setSelectedPriority] = useState<TaskPriority | 'all'>('all');
  const [showOverdue, setShowOverdue] = useState(false);

  const filteredTasks = useMemo(() => {
    return tasks.filter(task => {
      const matchesSearch = task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                           (task.description?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false);

      const matchesPriority = selectedPriority === 'all' || task.priority === selectedPriority;

      const matchesOverdue = !showOverdue ||
                            (task.due_date && new Date(task.due_date) < new Date());

      return matchesSearch && matchesPriority && matchesOverdue;
    });
  }, [tasks, searchQuery, selectedPriority, showOverdue]);

  const handleAddTask = async (columnId: string) => {
    if (!newTaskTitle.trim()) return;

    await createTask(columnId, newTaskTitle);
    setNewTaskTitle('');
    setNewTaskColumnId(null);
  };

  const handleTaskClick = (task: Task) => {
    setSelectedTask(task);
    setShowTaskModal(true);
  };

  const getTasksForColumn = (columnId: string) => {
    return filteredTasks.filter(task => task.column_id === columnId);
  };

  const handleDragStart = (task: Task) => {
    setDraggedTask(task);
  };

  const handleDragOver = (e: React.DragEvent, columnId: string) => {
    e.preventDefault();
    setDragOverColumn(columnId);
  };

  const handleDragLeave = () => {
    setDragOverColumn(null);
  };

  const handleDrop = async (e: React.DragEvent, columnId: string) => {
    e.preventDefault();
    setDragOverColumn(null);

    if (!draggedTask || draggedTask.column_id === columnId) {
      setDraggedTask(null);
      return;
    }

    const columnTasks = getTasksForColumn(columnId);
    const newPosition = columnTasks.length;

    await moveTask(draggedTask.id, columnId, newPosition);
    setDraggedTask(null);
  };

  if (!currentBoard) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-500">
        Sélectionnez un tableau pour commencer
      </div>
    );
  }

  return (
    <>
      <DashboardStats tasks={tasks} />

      <TaskFilters
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        selectedPriority={selectedPriority}
        onPriorityChange={setSelectedPriority}
        showOverdue={showOverdue}
        onShowOverdueChange={setShowOverdue}
      />

      <div className="flex gap-4 overflow-x-auto pb-4">
        {columns.map((column) => (
          <div
            key={column.id}
            onDragOver={(e) => handleDragOver(e, column.id)}
            onDragLeave={handleDragLeave}
            onDrop={(e) => handleDrop(e, column.id)}
            className={`flex-shrink-0 w-80 rounded-lg p-4 transition-colors ${
              dragOverColumn === column.id
                ? 'bg-blue-50 border-2 border-blue-300'
                : 'bg-gray-50 border-2 border-transparent'
            }`}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: column.color }}
                />
                <h3 className="font-semibold text-gray-900">{column.name}</h3>
                <span className="text-sm text-gray-500">
                  {getTasksForColumn(column.id).length}
                </span>
              </div>
            </div>

            <div className="space-y-3 mb-3 min-h-[100px]">
              {getTasksForColumn(column.id).map((task) => (
                <div
                  key={task.id}
                  draggable
                  onDragStart={() => handleDragStart(task)}
                  className="cursor-move"
                >
                  <TaskCard
                    task={task}
                    onClick={() => handleTaskClick(task)}
                  />
                </div>
              ))}
            </div>

            {newTaskColumnId === column.id ? (
              <div className="bg-white rounded-lg border border-gray-300 p-3">
                <input
                  type="text"
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      handleAddTask(column.id);
                    } else if (e.key === 'Escape') {
                      setNewTaskColumnId(null);
                      setNewTaskTitle('');
                    }
                  }}
                  placeholder="Titre de la tâche..."
                  className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent mb-2"
                  autoFocus
                />
                <div className="flex gap-2">
                  <button
                    onClick={() => handleAddTask(column.id)}
                    className="flex-1 px-3 py-1.5 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 transition-colors"
                  >
                    Ajouter
                  </button>
                  <button
                    onClick={() => {
                      setNewTaskColumnId(null);
                      setNewTaskTitle('');
                    }}
                    className="flex-1 px-3 py-1.5 border border-gray-300 text-gray-700 text-sm rounded hover:bg-gray-50 transition-colors"
                  >
                    Annuler
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => setNewTaskColumnId(column.id)}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 text-gray-600 hover:bg-white hover:text-gray-900 rounded-lg transition-colors border-2 border-dashed border-gray-300 hover:border-gray-400"
              >
                <Plus className="w-4 h-4" />
                Ajouter une tâche
              </button>
            )}
          </div>
        ))}
      </div>

      <TaskDetailModal
        task={selectedTask}
        isOpen={showTaskModal}
        onClose={() => {
          setShowTaskModal(false);
          setSelectedTask(null);
        }}
        onUpdate={updateTask}
        onDelete={deleteTask}
        organizationId={organizationId}
      />
    </>
  );
}
