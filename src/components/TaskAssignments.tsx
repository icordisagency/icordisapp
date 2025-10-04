import { useState, useEffect } from 'react';
import { User, Plus, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Profile } from '../types/database';

interface TaskAssignmentsProps {
  taskId: string;
  organizationId: string;
}

interface Assignment {
  id: string;
  user_id: string;
  profiles: Profile;
}

export function TaskAssignments({ taskId, organizationId }: TaskAssignmentsProps) {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [availableMembers, setAvailableMembers] = useState<Profile[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAssignments();
    fetchAvailableMembers();
  }, [taskId, organizationId]);

  const fetchAssignments = async () => {
    try {
      const { data, error } = await supabase
        .from('task_assignments')
        .select('id, user_id, profiles(id, email, full_name, avatar_url)')
        .eq('task_id', taskId);

      if (error) throw error;
      setAssignments(data as Assignment[]);
    } catch (error) {
      console.error('Error fetching assignments:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchAvailableMembers = async () => {
    try {
      const { data, error } = await supabase
        .from('organization_members')
        .select('profiles(id, email, full_name, avatar_url)')
        .eq('organization_id', organizationId);

      if (error) throw error;

      const members = data
        .map(m => m.profiles as Profile)
        .filter(Boolean);

      setAvailableMembers(members);
    } catch (error) {
      console.error('Error fetching members:', error);
    }
  };

  const handleAssign = async (userId: string) => {
    try {
      const { error } = await supabase
        .from('task_assignments')
        .insert({
          task_id: taskId,
          user_id: userId,
          assigned_by: (await supabase.auth.getUser()).data.user?.id,
        });

      if (error) throw error;

      await fetchAssignments();
      setShowAddModal(false);
    } catch (error) {
      console.error('Error assigning user:', error);
    }
  };

  const handleUnassign = async (assignmentId: string) => {
    try {
      const { error } = await supabase
        .from('task_assignments')
        .delete()
        .eq('id', assignmentId);

      if (error) throw error;

      await fetchAssignments();
    } catch (error) {
      console.error('Error unassigning user:', error);
    }
  };

  const unassignedMembers = availableMembers.filter(
    member => !assignments.some(a => a.profiles.id === member.id)
  );

  if (loading) {
    return <div className="text-sm text-gray-500">Chargement des affectations...</div>;
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <label className="text-sm font-medium text-gray-700 flex items-center gap-2">
          <User className="w-4 h-4" />
          Assigné à
        </label>
        <button
          onClick={() => setShowAddModal(true)}
          className="text-sm text-blue-600 hover:text-blue-700 flex items-center gap-1"
        >
          <Plus className="w-4 h-4" />
          Ajouter
        </button>
      </div>

      <div className="space-y-2">
        {assignments.length === 0 ? (
          <p className="text-sm text-gray-500">Personne assigné pour l'instant</p>
        ) : (
          assignments.map((assignment) => (
            <div
              key={assignment.id}
              className="flex items-center justify-between p-2 bg-gray-50 rounded-lg"
            >
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white text-sm font-medium">
                  {assignment.profiles.full_name?.[0] || assignment.profiles.email[0].toUpperCase()}
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    {assignment.profiles.full_name || assignment.profiles.email}
                  </p>
                  {assignment.profiles.full_name && (
                    <p className="text-xs text-gray-500">{assignment.profiles.email}</p>
                  )}
                </div>
              </div>
              <button
                onClick={() => handleUnassign(assignment.id)}
                className="text-gray-400 hover:text-red-600 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))
        )}
      </div>

      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-900">Assigner un membre de l'équipe</h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2 max-h-96 overflow-y-auto">
              {unassignedMembers.length === 0 ? (
                <p className="text-sm text-gray-500 text-center py-4">
                  Tous les membres de l'équipe sont déjà assignés
                </p>
              ) : (
                unassignedMembers.map((member) => (
                  <button
                    key={member.id}
                    onClick={() => handleAssign(member.id)}
                    className="w-full flex items-center gap-3 p-3 hover:bg-gray-50 rounded-lg transition-colors text-left"
                  >
                    <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center text-white font-medium">
                      {member.full_name?.[0] || member.email[0].toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {member.full_name || member.email}
                      </p>
                      {member.full_name && (
                        <p className="text-xs text-gray-500">{member.email}</p>
                      )}
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
