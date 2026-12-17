// /customer route area. Each module adds its screens here in its build slot.
// MOD-03 SUB: S01 find cooks (home), S02 cook page, S03 subscribe, S04 payment, S05 my
// subscriptions, S06 diet, S07 addresses, S08 group (+ join link). MOD-13 FIN: FIN-S02 my money.
import { Route } from 'react-router-dom';
import { AreaLayout } from '../shared/AreaLayout.jsx';
import { RequireArea } from '../shared/RequireArea.jsx';
import { FindCooks } from './sub/FindCooks.jsx';
import { CookPage } from './sub/CookPage.jsx';
import { SubscribePage } from './sub/SubscribePage.jsx';
import { PaymentPage } from './sub/PaymentPage.jsx';
import { SubscriptionsList, SubscriptionDetail } from './sub/SubscriptionsPage.jsx';
import { DietPage } from './sub/DietPage.jsx';
import { AddressesPage } from './sub/AddressesPage.jsx';
import { GroupPage, JoinPage } from './sub/GroupPage.jsx';
import { MoneyPage } from './money/MoneyPage.jsx';

const NAV = [
  { to: '/customer', label: 'Find cooks' },
  { to: '/customer/subscriptions', label: 'My lunches' },
  { to: '/customer/group', label: 'Group' },
  { to: '/customer/diet', label: 'Diet' },
  { to: '/customer/addresses', label: 'Addresses' },
  { to: '/customer/money', label: 'Money' }, // FIN-S02
];

export const customerRoutes = (
  <Route
    path="/customer"
    element={
      <RequireArea area="customer">
        <AreaLayout title="Dabba" nav={NAV} />
      </RequireArea>
    }
  >
    <Route index element={<FindCooks />} />
    <Route path="cooks/:id" element={<CookPage />} />
    <Route path="subscribe/:cookId" element={<SubscribePage />} />
    <Route path="payment/:id" element={<PaymentPage />} />
    <Route path="subscriptions" element={<SubscriptionsList />} />
    <Route path="subscriptions/:id" element={<SubscriptionDetail />} />
    <Route path="diet" element={<DietPage />} />
    <Route path="addresses" element={<AddressesPage />} />
    <Route path="group" element={<GroupPage />} />
    <Route path="join/:token" element={<JoinPage />} />
    <Route path="money" element={<MoneyPage />} />
  </Route>
);
