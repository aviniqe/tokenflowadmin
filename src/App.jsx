import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './AuthContext.jsx';
import Layout from './Layout.jsx';
import LoginPage from './pages/LoginPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import UsersPage from './pages/UsersPage.jsx';
import LoadsPage from './pages/LoadsPage.jsx';
import WithdrawalsPage from './pages/WithdrawalsPage.jsx';
import TreasuryPage from './pages/TreasuryPage.jsx';
import SettingsPage from './pages/SettingsPage.jsx';

function Shell() {
  const { user, ready } = useAuth();
  if (!ready) return <div className="auth-wrap"><div className="muted">Loading console…</div></div>;
  if (!user) return <LoginPage />;

  return (
    <Layout>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/users" element={<UsersPage />} />
        <Route path="/loads" element={<LoadsPage />} />
        <Route path="/withdrawals" element={<WithdrawalsPage />} />
        <Route path="/treasury" element={<TreasuryPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Shell />
    </AuthProvider>
  );
}
