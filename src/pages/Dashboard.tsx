import { useState, useEffect } from 'react';
import { Plus, LogOut, Building2, FolderKanban, LayoutGrid, ChevronLeft, Users } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useOrganization } from '../contexts/OrganizationContext';
import { useBoard } from '../contexts/BoardContext';
import { CreateOrganizationModal } from '../components/CreateOrganizationModal';
import { CreateWorkspaceModal } from '../components/CreateWorkspaceModal';
import { CreateBoardModal } from '../components/CreateBoardModal';
import { BoardView } from '../components/BoardView';
import { TeamManagement } from '../components/TeamManagement';
import { Workspace } from '../types/database';

export function Dashboard() {
  const { user, signOut } = useAuth();
  const {
    organizations,
    currentOrganization,
    workspaces,
    loading,
    setCurrentOrganization,
    createOrganization,
    createWorkspace,
  } = useOrganization();

  const {
    boards,
    currentBoard,
    setCurrentBoard,
    createBoard,
    refreshBoards,
  } = useBoard();

  const [showOrgModal, setShowOrgModal] = useState(false);
  const [showWorkspaceModal, setShowWorkspaceModal] = useState(false);
  const [showBoardModal, setShowBoardModal] = useState(false);
  const [selectedWorkspace, setSelectedWorkspace] = useState<Workspace | null>(null);
  const [view, setView] = useState<'workspaces' | 'boards' | 'team'>('workspaces');

  useEffect(() => {
    if (selectedWorkspace) {
      refreshBoards(selectedWorkspace.id);
    }
  }, [selectedWorkspace]);

  const handleCreateOrganization = async (name: string, slug: string) => {
    await createOrganization(name, slug);
  };

  const handleCreateWorkspace = async (name: string, description: string) => {
    if (!currentOrganization) return;
    await createWorkspace(currentOrganization.id, name, description);
  };

  const handleCreateBoard = async (name: string, description: string) => {
    if (!selectedWorkspace) return;
    await createBoard(selectedWorkspace.id, name, description);
  };

  const handleWorkspaceClick = (workspace: Workspace) => {
    setSelectedWorkspace(workspace);
    setView('boards');
  };

  const handleBackToWorkspaces = () => {
    setView('workspaces');
    setSelectedWorkspace(null);
    setCurrentBoard(null);
  };

  const handleShowTeam = () => {
    setView('team');
    setSelectedWorkspace(null);
    setCurrentBoard(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center">
        <div className="text-gray-600">Chargement...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <header className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
                <Building2 className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">WorkOS</h1>
                <p className="text-sm text-gray-500">{user?.email}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {currentOrganization && (
                <button
                  onClick={handleShowTeam}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                    view === 'team'
                      ? 'bg-blue-50 text-blue-700 font-medium'
                      : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <Users className="w-4 h-4" />
                  Équipe
                </button>
              )}
              <button
                onClick={signOut}
                className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Déconnexion
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-bold text-gray-900">Organisations</h2>
            <button
              onClick={() => setShowOrgModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Plus className="w-4 h-4" />
              Nouvelle organisation
            </button>
          </div>

          {organizations.length === 0 ? (
            <div className="bg-white rounded-xl border-2 border-dashed border-gray-300 p-12 text-center">
              <Building2 className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Aucune organisation</h3>
              <p className="text-gray-600 mb-4">
                Créez votre première organisation pour commencer
              </p>
              <button
                onClick={() => setShowOrgModal(true)}
                className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
              >
                <Plus className="w-5 h-5" />
                Créer une organisation
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {organizations.map((org) => (
                <button
                  key={org.id}
                  onClick={() => setCurrentOrganization(org)}
                  className={`bg-white p-6 rounded-xl border-2 transition-all text-left ${
                    currentOrganization?.id === org.id
                      ? 'border-blue-500 shadow-lg'
                      : 'border-gray-200 hover:border-gray-300 hover:shadow-md'
                  }`}
                >
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center">
                      <Building2 className="w-6 h-6 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-gray-900 truncate">{org.name}</h3>
                      <p className="text-sm text-gray-500 truncate">{org.slug}</p>
                    </div>
                  </div>
                  {currentOrganization?.id === org.id && (
                    <div className="text-xs text-blue-600 font-medium">Active</div>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {currentOrganization && view === 'workspaces' && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold text-gray-900">
                Espaces de travail - {currentOrganization.name}
              </h2>
              <button
                onClick={() => setShowWorkspaceModal(true)}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Plus className="w-4 h-4" />
                Nouvel espace
              </button>
            </div>

            {workspaces.length === 0 ? (
              <div className="bg-white rounded-xl border-2 border-dashed border-gray-300 p-12 text-center">
                <FolderKanban className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Aucun espace de travail</h3>
                <p className="text-gray-600 mb-4">
                  Créez votre premier espace pour organiser votre travail
                </p>
                <button
                  onClick={() => setShowWorkspaceModal(true)}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                >
                  <Plus className="w-5 h-5" />
                  Créer un espace
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {workspaces.map((workspace) => (
                  <button
                    key={workspace.id}
                    onClick={() => handleWorkspaceClick(workspace)}
                    className="bg-white p-6 rounded-xl border border-gray-200 hover:border-gray-300 hover:shadow-md transition-all text-left"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 bg-gradient-to-br from-slate-500 to-slate-600 rounded-lg flex items-center justify-center flex-shrink-0">
                        <FolderKanban className="w-5 h-5 text-white" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-gray-900 mb-1">{workspace.name}</h3>
                        {workspace.description && (
                          <p className="text-sm text-gray-600 line-clamp-2">
                            {workspace.description}
                          </p>
                        )}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {currentOrganization && view === 'team' && (
          <div>
            <div className="mb-6">
              <button
                onClick={handleBackToWorkspaces}
                className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors mb-4"
              >
                <ChevronLeft className="w-4 h-4" />
                Retour aux espaces
              </button>
            </div>

            <TeamManagement
              organizationId={currentOrganization.id}
              organizationName={currentOrganization.name}
            />
          </div>
        )}

        {currentOrganization && view === 'boards' && selectedWorkspace && (
          <div>
            <div className="mb-6">
              <button
                onClick={handleBackToWorkspaces}
                className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors mb-4"
              >
                <ChevronLeft className="w-4 h-4" />
                Retour aux espaces
              </button>

              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">{selectedWorkspace.name}</h2>
                  {selectedWorkspace.description && (
                    <p className="text-gray-600 mt-1">{selectedWorkspace.description}</p>
                  )}
                </div>
                <button
                  onClick={() => setShowBoardModal(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  Nouveau tableau
                </button>
              </div>
            </div>

            {boards.length === 0 ? (
              <div className="bg-white rounded-xl border-2 border-dashed border-gray-300 p-12 text-center">
                <LayoutGrid className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Aucun tableau</h3>
                <p className="text-gray-600 mb-4">
                  Créez votre premier tableau pour gérer vos tâches
                </p>
                <button
                  onClick={() => setShowBoardModal(true)}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                >
                  <Plus className="w-5 h-5" />
                  Créer un tableau
                </button>
              </div>
            ) : (
              <div>
                <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
                  {boards.map((board) => (
                    <button
                      key={board.id}
                      onClick={() => setCurrentBoard(board)}
                      className={`px-4 py-2 rounded-lg font-medium transition-all whitespace-nowrap ${
                        currentBoard?.id === board.id
                          ? 'bg-blue-600 text-white shadow-md'
                          : 'bg-white text-gray-700 border border-gray-200 hover:border-gray-300 hover:shadow'
                      }`}
                    >
                      {board.name}
                    </button>
                  ))}
                </div>

                <BoardView organizationId={currentOrganization?.id} />
              </div>
            )}
          </div>
        )}
      </main>

      <CreateOrganizationModal
        isOpen={showOrgModal}
        onClose={() => setShowOrgModal(false)}
        onSubmit={handleCreateOrganization}
      />

      <CreateWorkspaceModal
        isOpen={showWorkspaceModal}
        onClose={() => setShowWorkspaceModal(false)}
        onSubmit={handleCreateWorkspace}
      />

      <CreateBoardModal
        isOpen={showBoardModal}
        onClose={() => setShowBoardModal(false)}
        onSubmit={handleCreateBoard}
      />
    </div>
  );
}
