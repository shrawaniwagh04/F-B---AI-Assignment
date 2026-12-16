// /ops route area. Each module adds its screens here in its build slot.
// FINANCE uses this app too, finance screens only (Q-30 default); the server's guard() is the control.
import { Route } from 'react-router-dom';
import { AreaLayout } from '../shared/AreaLayout.jsx';
import { RequireArea } from '../shared/RequireArea.jsx';
import { UsersList } from './users/UsersList.jsx';
import { AddUser } from './users/AddUser.jsx';
import { UserDetail } from './users/UserDetail.jsx';
import { CooksList } from './cooks/CooksList.jsx';
import { SubscriptionsList } from './subscriptions/SubscriptionsList.jsx';
import { MealChanges } from './meals/MealChanges.jsx';
import { CapacityBoard } from './meals/CapacityBoard.jsx';
import { MealsList, MealDetail } from './meals/MealDetail.jsx';

function Home() {
  return (
    <section>
      <h1>Ops</h1>
      <p className="muted">Screens for this app are added module by module.</p>
    </section>
  );
}

const NAV = [
  { to: '/ops/users', label: 'Users' }, // IAM-S04 (OPS and FINANCE)
  { to: '/ops/cooks', label: 'Cooks' }, // COOK-S07 (OPS and FINANCE)
  { to: '/ops/subscriptions', label: 'Subscriptions' }, // SUB-S09 (OPS and FINANCE)
  { to: '/ops/meal-changes', label: 'Changes' }, // CHG-S05 (OPS and FINANCE)
  { to: '/ops/meals', label: 'Meals' }, // ORD-S04 (OPS)
  { to: '/ops/capacity', label: 'Capacity' }, // ORD-S03 (OPS)
];

export const opsRoutes = (
  <Route
    path="/ops"
    element={
      <RequireArea area="ops">
        <AreaLayout title="Ops" nav={NAV} />
      </RequireArea>
    }
  >
    <Route index element={<Home />} />
    <Route path="users" element={<UsersList />} />
    <Route path="users/new" element={<AddUser />} />
    <Route path="users/:id" element={<UserDetail />} />
    <Route path="cooks" element={<CooksList />} />
    <Route path="subscriptions" element={<SubscriptionsList />} />
    <Route path="meal-changes" element={<MealChanges />} />
    <Route path="meals" element={<MealsList />} />
    <Route path="meals/:id" element={<MealDetail />} />
    <Route path="capacity" element={<CapacityBoard />} />
  </Route>
);
