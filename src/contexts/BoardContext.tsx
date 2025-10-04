import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { supabase } from '../lib/supabase';
import { Board, BoardColumn, Task } from '../types/database';
import { useAuth } from './AuthContext';

interface BoardContextType {
  boards: Board[];
  currentBoard: Board | null;
  columns: BoardColumn[];
  tasks: Task[];
  loading: boolean;
  setCurrentBoard: (board: Board | null) => void;
  createBoard: (workspaceId: string, name: string, description?: string) => Promise<Board | null>;
  createTask: (columnId: string, title: string, description?: string) => Promise<Task | null>;
  updateTask: (taskId: string, updates: Partial<Task>) => Promise<void>;
  deleteTask: (taskId: string) => Promise<void>;
  moveTask: (taskId: string, newColumnId: string, newPosition: number) => Promise<void>;
  refreshBoards: (workspaceId: string) => Promise<void>;
}

const BoardContext = createContext<BoardContextType | undefined>(undefined);

export function BoardProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [boards, setBoards] = useState<Board[]>([]);
  const [currentBoard, setCurrentBoard] = useState<Board | null>(null);
  const [columns, setColumns] = useState<BoardColumn[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchBoards = async (workspaceId: string) => {
    if (!user) return;

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('boards')
        .select('*')
        .eq('workspace_id', workspaceId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setBoards(data || []);

      if (data && data.length > 0 && !currentBoard) {
        setCurrentBoard(data[0]);
      }
    } catch (error) {
      console.error('Error fetching boards:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchColumns = async (boardId: string) => {
    try {
      const { data, error } = await supabase
        .from('board_columns')
        .select('*')
        .eq('board_id', boardId)
        .order('position', { ascending: true });

      if (error) throw error;
      setColumns(data || []);
    } catch (error) {
      console.error('Error fetching columns:', error);
    }
  };

  const fetchTasks = async (boardId: string) => {
    try {
      const { data, error } = await supabase
        .from('tasks')
        .select('*')
        .eq('board_id', boardId)
        .order('position', { ascending: true });

      if (error) throw error;
      setTasks(data || []);
    } catch (error) {
      console.error('Error fetching tasks:', error);
    }
  };

  useEffect(() => {
    if (currentBoard) {
      fetchColumns(currentBoard.id);
      fetchTasks(currentBoard.id);
    } else {
      setColumns([]);
      setTasks([]);
    }
  }, [currentBoard]);

  const createBoard = async (
    workspaceId: string,
    name: string,
    description?: string
  ): Promise<Board | null> => {
    if (!user) return null;

    try {
      const { data: board, error: boardError } = await supabase
        .from('boards')
        .insert({
          workspace_id: workspaceId,
          name,
          description: description || '',
          created_by: user.id,
        })
        .select()
        .single();

      if (boardError) throw boardError;

      const defaultColumns = [
        { name: 'To Do', color: '#6b7280', position: 0 },
        { name: 'In Progress', color: '#3b82f6', position: 1 },
        { name: 'Review', color: '#f59e0b', position: 2 },
        { name: 'Done', color: '#10b981', position: 3 },
      ];

      const columnsToInsert = defaultColumns.map(col => ({
        board_id: board.id,
        name: col.name,
        color: col.color,
        position: col.position,
      }));

      const { error: columnsError } = await supabase
        .from('board_columns')
        .insert(columnsToInsert);

      if (columnsError) throw columnsError;

      await fetchBoards(workspaceId);
      return board;
    } catch (error) {
      console.error('Error creating board:', error);
      return null;
    }
  };

  const createTask = async (
    columnId: string,
    title: string,
    description?: string
  ): Promise<Task | null> => {
    if (!user || !currentBoard) return null;

    try {
      const columnTasks = tasks.filter(t => t.column_id === columnId);
      const maxPosition = columnTasks.length > 0
        ? Math.max(...columnTasks.map(t => t.position))
        : -1;

      const { data, error } = await supabase
        .from('tasks')
        .insert({
          board_id: currentBoard.id,
          column_id: columnId,
          title,
          description: description || '',
          priority: 'medium',
          position: maxPosition + 1,
          created_by: user.id,
        })
        .select()
        .single();

      if (error) throw error;

      await fetchTasks(currentBoard.id);
      return data;
    } catch (error) {
      console.error('Error creating task:', error);
      return null;
    }
  };

  const updateTask = async (taskId: string, updates: Partial<Task>) => {
    try {
      const { error } = await supabase
        .from('tasks')
        .update(updates)
        .eq('id', taskId);

      if (error) throw error;

      if (currentBoard) {
        await fetchTasks(currentBoard.id);
      }
    } catch (error) {
      console.error('Error updating task:', error);
    }
  };

  const deleteTask = async (taskId: string) => {
    try {
      const { error } = await supabase
        .from('tasks')
        .delete()
        .eq('id', taskId);

      if (error) throw error;

      if (currentBoard) {
        await fetchTasks(currentBoard.id);
      }
    } catch (error) {
      console.error('Error deleting task:', error);
    }
  };

  const moveTask = async (taskId: string, newColumnId: string, newPosition: number) => {
    try {
      const { error } = await supabase
        .from('tasks')
        .update({ column_id: newColumnId, position: newPosition })
        .eq('id', taskId);

      if (error) throw error;

      if (currentBoard) {
        await fetchTasks(currentBoard.id);
      }
    } catch (error) {
      console.error('Error moving task:', error);
    }
  };

  const value = {
    boards,
    currentBoard,
    columns,
    tasks,
    loading,
    setCurrentBoard,
    createBoard,
    createTask,
    updateTask,
    deleteTask,
    moveTask,
    refreshBoards: fetchBoards,
  };

  return <BoardContext.Provider value={value}>{children}</BoardContext.Provider>;
}

export function useBoard() {
  const context = useContext(BoardContext);
  if (context === undefined) {
    throw new Error('useBoard must be used within a BoardProvider');
  }
  return context;
}
