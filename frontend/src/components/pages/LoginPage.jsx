import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { USE_MOCK } from '../../services/api';
import { MOCK_DEMO_HINT_EMAIL, MOCK_DEMO_PASSWORD, MOCK_USERS } from '../../services/mockData';
import { LoginForm } from '../organisms';
import { AuthLayout } from '../templates';

export function LoginPage() {
  const { isAuthenticated, authLoading, login } = useAuth();
  const [error, setError] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const from = location.state?.from?.pathname || '/';

  async function handleLogin(credentials) {
    setError(null);
    try {
      await login(credentials);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message || 'Gagal masuk. Periksa kembali kredensial Anda.');
    }
  }

  return (
    <AuthLayout>
      <LoginForm
        onSubmit={handleLogin}
        loading={authLoading}
        serverError={error}
        demoHint={
          USE_MOCK
            ? {
                email: MOCK_DEMO_HINT_EMAIL,
                password: MOCK_DEMO_PASSWORD,
                users: MOCK_USERS,
              }
            : null
        }
      />
    </AuthLayout>
  );
}
