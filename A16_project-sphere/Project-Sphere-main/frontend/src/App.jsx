import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import HomePage from './pages/HomePage';
import Login from './pages/Login';
import Register from './pages/Register';
import RegisterGuide from './pages/RegisterGuide';
import RegisterAdmin from './pages/RegisterAdmin';
import StudentDashboard from './pages/student/StudentDashboard';
import GuideDashboard from './pages/guide/GuideDashboard';
import AdminDashboard from './pages/admin/AdminDashboard';
import Layout from './components/Layout';
import ErrorBoundary from './components/ErrorBoundary';
import AchievementCategory from './pages/AchievementCategory';

function RoleIndex() {
  const { user } = useAuth();

  if (!user) return <Navigate to="/home" replace />;

  switch (user.role) {
    case 'student':
      return <StudentDashboard />;
    case 'guide':
      return <GuideDashboard />;
    case 'admin':
      return <AdminDashboard />;
    default:
      return (
        <div style={{ padding: '24px' }}>
          <h2 style={{ marginBottom: '8px' }}>Unsupported role</h2>
          <div style={{ color: 'var(--text-muted)' }}>
            Your account role is <strong>{String(user.role)}</strong>. Please contact the administrator.
          </div>
        </div>
      );
  }
}

function App() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
        background: 'var(--bg-subtle)',
        color: 'var(--primary)',
        fontSize: '24px',
        fontWeight: 'bold'
      }}>
        <div className="spinner" style={{ marginBottom: '20px' }}>⏳</div>
        Loading Project Sphere...
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/home" element={<HomePage />} />
      <Route path="/achievements/:category" element={<AchievementCategory />} />
      <Route path="/login" element={!user ? <Login /> : <Navigate to="/" />} />
      <Route path="/register" element={<Navigate to="/register/guide" />} />
      <Route path="/register/guide" element={!user ? <RegisterGuide /> : <Navigate to="/" />} />
      <Route path="/register/admin" element={!user ? <RegisterAdmin /> : <Navigate to="/" />} />

      <Route
        path="/"
        element={
          user ? (
            <ErrorBoundary>
              <Layout />
            </ErrorBoundary>
          ) : (
            <Navigate to="/home" />
          )
        }
      >
        <Route index element={<RoleIndex />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Route>
    </Routes>
  );
}

export default App;

