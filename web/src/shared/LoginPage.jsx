// Login and sign-up page (IAM-T-17, screens IAM-S01 – S03). After login a user is sent to
// their role's area. The app to log in to comes from the page the user tried to open,
// or ?app=COOK, else Customer; ?mode=signup opens sign-up.
import { Navigate, useLocation, useSearchParams } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import { areaFor } from './roles.js';
import { AuthFlow } from './auth/AuthFlow.jsx';
import { APPS, appForPath } from './auth/apps.js';

export function LoginPage() {
  const { user } = useAuth();
  const location = useLocation();
  const [params] = useSearchParams();
  if (user) return <Navigate to={`/${areaFor(user.role)}`} replace />;
  const fromQuery = APPS.find((a) => a.app === params.get('app'))?.app;
  const initialApp = fromQuery ?? appForPath(location.state?.from);
  return (
    <main className="content narrow stack">
      <div>
        <h1 className="brand">Dabba</h1>
        <p className="muted">Home-cooked lunch, delivered to your office.</p>
      </div>
      <AuthFlow initialApp={initialApp} initialMode={params.get('mode') === 'signup' ? 'signup' : 'login'} />
    </main>
  );
}
