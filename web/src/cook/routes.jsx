// /cook route area. Each module adds its screens here in its build slot.
// MOD-02 COOK: COOK-S01 checklist (home), S02 profile, S03 menu, S04 capacity, S05 price.
// MOD-06 ORD: ORD-S01 today (and any day), S02 coming days. MOD-13 FIN: FIN-S03 payouts and bank.
// MOD-07 BKP: BKP-S01 can't cook, S02 my days off.
import { Route } from 'react-router-dom';
import { AreaLayout } from '../shared/AreaLayout.jsx';
import { RequireArea } from '../shared/RequireArea.jsx';
import { SetupChecklist } from './SetupChecklist.jsx';
import { ProfilePage } from './ProfilePage.jsx';
import { MenuPage } from './MenuPage.jsx';
import { CapacityPage } from './CapacityPage.jsx';
import { PricePage } from './PricePage.jsx';
import { TodayPage } from './days/TodayPage.jsx';
import { UpcomingPage } from './days/UpcomingPage.jsx';
import { PayoutsPage, PayoutDetail } from './payouts/PayoutsPage.jsx';
import { DaysOffPage } from './unavailability/DaysOffPage.jsx';

const NAV = [
  { to: '/cook/today', label: 'Today' }, // ORD-S01
  { to: '/cook/days', label: 'Coming days' }, // ORD-S02
  { to: '/cook/days-off', label: "Can't cook" }, // BKP-S01, S02
  { to: '/cook/menu', label: 'Menu' },
  { to: '/cook/capacity', label: 'Meals a day' },
  { to: '/cook/price', label: 'Price' },
  { to: '/cook/profile', label: 'Kitchen' },
  { to: '/cook/payouts', label: 'Payouts' }, // FIN-S03
];

export const cookRoutes = (
  <Route
    path="/cook"
    element={
      <RequireArea area="cook">
        <AreaLayout title="Cook" nav={NAV} />
      </RequireArea>
    }
  >
    <Route index element={<SetupChecklist />} />
    <Route path="profile" element={<ProfilePage />} />
    <Route path="menu" element={<MenuPage />} />
    <Route path="capacity" element={<CapacityPage />} />
    <Route path="price" element={<PricePage />} />
    <Route path="today" element={<TodayPage />} />
    <Route path="days" element={<UpcomingPage />} />
    <Route path="days/:date" element={<TodayPage />} />
    <Route path="days-off" element={<DaysOffPage />} />
    <Route path="payouts" element={<PayoutsPage />} />
    <Route path="payouts/:id" element={<PayoutDetail />} />
  </Route>
);
