# Session 16 — Routes.jsx customer UI text

**About:** Asked why `/customer` showed a placeholder; login comes with MOD-01, which was not built yet.

| | |
|---|---|
| Date (IST) | 2026-12-16 22:28 → 2026-12-16 22:28 (0h 00m) |
| Session ID | `9a5dcdf2-ab2a-4c71-9f92-be59cb2920a3` |
| Git branch | main |
| User messages | 1 |
| Tool calls | 2 (Bash 2) |

> Exported from the Claude Code transcript. Tool results are cut to 25 lines; Claude's hidden reasoning, system reminders and loaded skill instructions are left out.

---

### 👤 User · 22:28

_(IDE selection attached)_

_Pasted text:_

```
Dabba
Home-cooked lunch, delivered to your office.

Phone and one-time-code login arrives with MOD-01 (Identity & Accounts).
```

why it is showing like this on UI

🔧 **Bash**

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/web/src" && cat customer/routes.jsx && grep -rn "arrives with MOD-01" . ; ls -R shared | head -50; grep -n "MOD-01\|IAM" ../../modules/TASKS.md | head -20
```

<details><summary>Result</summary>

```
// /customer route area. Each module adds its screens here in its build slot.
import { Route } from 'react-router-dom';
import { AreaLayout } from '../shared/AreaLayout.jsx';
import { RequireArea } from '../shared/RequireArea.jsx';

function Home() {
  return (
    <section>
      <h1>Customer</h1>
      <p className="muted">Screens for this app are added module by module.</p>
    </section>
  );
}

export const customerRoutes = (
  <Route
    path="/customer"
    element={
      <RequireArea area="customer">
        <AreaLayout title="Customer" />
      </RequireArea>
    }
  >
    <Route index element={<Home />} />
  </Route>
… (cut; 39 lines in full)
```

</details>

🔧 **Bash**

```bash
cd "/Users/coditas/Desktop/AI Assignment/Assignment 1/web/src" && cat shared/LoginPage.jsx shared/RequireArea.jsx
```

<details><summary>Result</summary>

```
// Placeholder until IAM-T-17 builds phone + OTP login (IAM-S01 – S03).
// After login a user is sent to their role's area.
import { Navigate } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import { areaFor } from './roles.js';

export function LoginPage() {
  const { user } = useAuth();
  if (user) return <Navigate to={`/${areaFor(user.role)}`} replace />;
  return (
    <main className="content narrow">
      <h1>Dabba</h1>
      <p>Home-cooked lunch, delivered to your office.</p>
      <p className="muted">Phone and one-time-code login arrives with MOD-01 (Identity &amp; Accounts).</p>
    </main>
  );
}
// Route guard for an area. This only steers the UI: the server's guard() is the control (SEC-B02).
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import { AREA_ROLES, areaFor } from './roles.js';

export function RequireArea({ area, children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
… (cut; 30 lines in full)
```

</details>

**🤖 Claude:**

That page is a placeholder for login, not a bug. Only the core foundation (slot 0) has been built so far. Login, which comes with MOD-01, hasn't been started yet: [TASKS.md](modules/TASKS.md) shows it at **0 / 20** tasks.

**What happens when you open `/customer`:**

1. [RequireArea.jsx](web/src/shared/RequireArea.jsx) checks whether anyone is logged in. Nobody is, so it sends you to `/login`.
2. Nobody can be logged in yet, because MOD-01 isn't built. Until task IAM-T-06 adds real sessions, the server's `core/auth.js` answers every request with **401**.
3. `/login` shows [LoginPage.jsx](web/src/shared/LoginPage.jsx). It's a placeholder that just shows the heading, the tagline and the note "Phone and one-time-code login arrives with MOD-01". The comment at the top says this file gets replaced by IAM-T-17 (the phone + OTP login screens).

Even if you got past the login check, the Customer home screen ([routes.jsx](web/src/customer/routes.jsx)) only says "Screens for this app are added module by module." The other modules add the real screens when they're built.

**To get a working login,** build MOD-01 next (say "build MOD-01"). That adds phone + OTP login, real sessions and the login screens. After that, logging in takes you to the area that matches your role (`/customer`, `/cook`, `/rider` or `/ops`).
