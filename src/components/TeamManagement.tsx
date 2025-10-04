import { useState, useEffect } from 'react';
import { Users, Mail, Shield, Trash2, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Profile, OrganizationMember } from '../types/database';
import { useAuth } from '../contexts/AuthContext';

interface TeamManagementProps {
  organizationId: string;
  organizationName: string;
}

interface MemberWithProfile extends OrganizationMember {
  profiles: Profile;
}

const roleLabels = {
  owner: 'Propriétaire',
  admin: 'Administrateur',
  member: 'Membre',
  viewer: 'Observateur',
};

const roleDescriptions = {
  owner: 'Contrôle total de l\'organisation',
  admin: 'Peut gérer l\'équipe et les paramètres',
  member: 'Peut créer et gérer des contenus',
  viewer: 'Peut uniquement consulter',
};

export function TeamManagement({ organizationId, organizationName }: TeamManagementProps) {
  const { user } = useAuth();
  const [members, setMembers] = useState<MemberWithProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'admin' | 'member' | 'viewer'>('member');
  const [inviting, setInviting] = useState(false);
  const [addEmail, setAddEmail] = useState('');
  const [addPassword, setAddPassword] = useState('');
  const [addFullName, setAddFullName] = useState('');
  const [addRole, setAddRole] = useState<'admin' | 'member' | 'viewer'>('member');
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');
  const [currentUserRole, setCurrentUserRole] = useState<string | null>(null);

  useEffect(() => {
    fetchMembers();
  }, [organizationId]);

  const fetchMembers = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('organization_members')
        .select('*, profiles!organization_members_user_id_fkey(id, email, full_name, avatar_url)')
        .eq('organization_id', organizationId)
        .order('joined_at', { ascending: false });

      if (error) throw error;

      setMembers(data as MemberWithProfile[]);

      const currentMember = (data as MemberWithProfile[]).find(m => m.user_id === user?.id);
      setCurrentUserRole(currentMember?.role || null);
    } catch (error) {
      console.error('Erreur lors du chargement des membres:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleInviteMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInviting(true);

    try {
      const { data: existingUser } = await supabase
        .from('profiles')
        .select('id')
        .eq('email', inviteEmail.toLowerCase())
        .maybeSingle();

      if (!existingUser) {
        setError('Cet email n\'est pas associé à un compte utilisateur. Utilisez "Ajouter un membre" pour créer un nouveau compte.');
        return;
      }

      const { data: existingMember } = await supabase
        .from('organization_members')
        .select('id')
        .eq('organization_id', organizationId)
        .eq('user_id', existingUser.id)
        .maybeSingle();

      if (existingMember) {
        setError('Cet utilisateur est déjà membre de l\'organisation.');
        return;
      }

      const { error: insertError } = await supabase
        .from('organization_members')
        .insert({
          organization_id: organizationId,
          user_id: existingUser.id,
          role: inviteRole,
          invited_by: user?.id,
        });

      if (insertError) throw insertError;

      setInviteEmail('');
      setInviteRole('member');
      setShowInviteModal(false);
      await fetchMembers();
    } catch (error) {
      console.error('Erreur lors de l\'invitation:', error);
      setError('Échec de l\'invitation du membre. Veuillez réessayer.');
    } finally {
      setInviting(false);
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setAdding(true);

    try {
      const { data: existingProfile } = await supabase
        .from('profiles')
        .select('id')
        .eq('email', addEmail.toLowerCase())
        .maybeSingle();

      if (existingProfile) {
        setError('Un compte avec cet email existe déjà. Utilisez "Inviter" pour ajouter cet utilisateur.');
        return;
      }

      const { data: authData, error: signUpError } = await supabase.auth.signUp({
        email: addEmail.toLowerCase(),
        password: addPassword,
        options: {
          data: {
            full_name: addFullName,
          },
        },
      });

      if (signUpError) throw signUpError;
      if (!authData.user) {
        setError('Échec de la création du compte utilisateur.');
        return;
      }

      const { error: insertError } = await supabase
        .from('organization_members')
        .insert({
          organization_id: organizationId,
          user_id: authData.user.id,
          role: addRole,
          invited_by: user?.id,
        });

      if (insertError) throw insertError;

      setAddEmail('');
      setAddPassword('');
      setAddFullName('');
      setAddRole('member');
      setShowAddModal(false);
      await fetchMembers();
    } catch (error: any) {
      console.error('Erreur lors de l\'ajout du membre:', error);
      setError(error.message || 'Échec de l\'ajout du membre. Veuillez réessayer.');
    } finally {
      setAdding(false);
    }
  };

  const handleUpdateRole = async (memberId: string, newRole: 'admin' | 'member' | 'viewer') => {
    try {
      const { error } = await supabase
        .from('organization_members')
        .update({ role: newRole })
        .eq('id', memberId);

      if (error) throw error;

      await fetchMembers();
    } catch (error) {
      console.error('Erreur lors de la mise à jour du rôle:', error);
    }
  };

  const handleRemoveMember = async (memberId: string, memberName: string) => {
    if (!confirm(`Êtes-vous sûr de vouloir retirer ${memberName} de l'organisation ?`)) {
      return;
    }

    try {
      const { error } = await supabase
        .from('organization_members')
        .delete()
        .eq('id', memberId);

      if (error) throw error;

      await fetchMembers();
    } catch (error) {
      console.error('Erreur lors de la suppression du membre:', error);
    }
  };

  const canManageTeam = currentUserRole === 'owner' || currentUserRole === 'admin';

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-gray-600">Chargement de l'équipe...</div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
                <Users className="w-7 h-7 text-blue-600" />
                Équipe - {organizationName}
              </h2>
              <p className="text-gray-600 mt-1">
                Gérez les membres et leurs permissions
              </p>
            </div>
            {canManageTeam && (
              <div className="flex gap-2">
                <button
                  onClick={() => setShowAddModal(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <Users className="w-4 h-4" />
                  Ajouter un membre
                </button>
                <button
                  onClick={() => setShowInviteModal(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-white text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <Mail className="w-4 h-4" />
                  Inviter
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="divide-y divide-gray-200">
          {members.map((member) => {
            const isCurrentUser = member.user_id === user?.id;
            const canModify = canManageTeam && !isCurrentUser && member.role !== 'owner';

            return (
              <div
                key={member.id}
                className="p-6 hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4 flex-1">
                    <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center text-white text-lg font-semibold">
                      {member.profiles.full_name?.[0] || member.profiles.email[0].toUpperCase()}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-gray-900">
                          {member.profiles.full_name || member.profiles.email}
                        </h3>
                        {isCurrentUser && (
                          <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">
                            Vous
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-gray-600">{member.profiles.email}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <Shield className="w-3 h-3 text-gray-400" />
                        <span className="text-xs text-gray-500">
                          {roleDescriptions[member.role]}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    {canModify ? (
                      <select
                        value={member.role}
                        onChange={(e) => handleUpdateRole(member.id, e.target.value as any)}
                        className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      >
                        <option value="admin">{roleLabels.admin}</option>
                        <option value="member">{roleLabels.member}</option>
                        <option value="viewer">{roleLabels.viewer}</option>
                      </select>
                    ) : (
                      <span className="px-3 py-1.5 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium">
                        {roleLabels[member.role]}
                      </span>
                    )}

                    {canModify && (
                      <button
                        onClick={() => handleRemoveMember(member.id, member.profiles.full_name || member.profiles.email)}
                        className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Retirer de l'organisation"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {members.length === 0 && (
          <div className="p-12 text-center">
            <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600">Aucun membre dans cette organisation</p>
          </div>
        )}
      </div>

      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-900">Ajouter un membre</h3>
              <button
                onClick={() => {
                  setShowAddModal(false);
                  setError('');
                  setAddEmail('');
                  setAddPassword('');
                  setAddFullName('');
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleAddMember} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nom complet
                </label>
                <input
                  type="text"
                  value={addFullName}
                  onChange={(e) => setAddFullName(e.target.value)}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Jean Dupont"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Adresse email
                </label>
                <input
                  type="email"
                  value={addEmail}
                  onChange={(e) => setAddEmail(e.target.value)}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="jean@exemple.com"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Mot de passe
                </label>
                <input
                  type="password"
                  value={addPassword}
                  onChange={(e) => setAddPassword(e.target.value)}
                  required
                  minLength={6}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Minimum 6 caractères"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Minimum 6 caractères
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Rôle
                </label>
                <select
                  value={addRole}
                  onChange={(e) => setAddRole(e.target.value as any)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="admin">{roleLabels.admin}</option>
                  <option value="member">{roleLabels.member}</option>
                  <option value="viewer">{roleLabels.viewer}</option>
                </select>
                <p className="text-xs text-gray-500 mt-1">
                  {roleDescriptions[addRole]}
                </p>
              </div>

              <div className="flex gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddModal(false);
                    setError('');
                    setAddEmail('');
                    setAddPassword('');
                    setAddFullName('');
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium transition-colors"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={adding}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 font-medium transition-colors"
                >
                  {adding ? 'Ajout...' : 'Ajouter'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showInviteModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-900">Inviter un membre</h3>
              <button
                onClick={() => {
                  setShowInviteModal(false);
                  setError('');
                  setInviteEmail('');
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleInviteMember} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Adresse email
                </label>
                <input
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="membre@exemple.com"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Pour les utilisateurs qui ont déjà un compte
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Rôle
                </label>
                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value as any)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="admin">{roleLabels.admin}</option>
                  <option value="member">{roleLabels.member}</option>
                  <option value="viewer">{roleLabels.viewer}</option>
                </select>
                <p className="text-xs text-gray-500 mt-1">
                  {roleDescriptions[inviteRole]}
                </p>
              </div>

              <div className="flex gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => {
                    setShowInviteModal(false);
                    setError('');
                    setInviteEmail('');
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium transition-colors"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={inviting}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 font-medium transition-colors"
                >
                  {inviting ? 'Invitation...' : 'Inviter'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
