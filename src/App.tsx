import { AuthProvider, useAuth } from './contexts/AuthContext';
import { OrganizationProvider } from './contexts/OrganizationContext';
import { BoardProvider } from './contexts/BoardContext';
import { AuthPage } from './pages/AuthPage';
import { Dashboard } from './pages/Dashboard';

function AppContent() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center">
        <div className="text-slate-600">Chargement...</div>
      </div>
    );
  }

  return user ? <Dashboard /> : <AuthPage />;
}

function App() {
  return (
    <AuthProvider>
      <OrganizationProvider>
        <BoardProvider>
          <AppContent />
        </BoardProvider>
      </OrganizationProvider>
    </AuthProvider>
  );
}

export default App;
