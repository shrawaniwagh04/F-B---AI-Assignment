// /rider route area. Each module adds its screens here in its build slot.
import { useEffect } from 'react';
import { Route } from 'react-router-dom';
import { AreaLayout } from '../shared/AreaLayout.jsx';
import { RequireArea } from '../shared/RequireArea.jsx';
import { registerRiderPwa } from './pwa.js';

// Registers the service worker only once a rider is inside /rider.
function RiderShell() {
  useEffect(() => registerRiderPwa(), []);
  return <AreaLayout title="Rider" />;
}

function Home() {
  return (
    <section>
      <h1>Rider</h1>
      <p className="muted">Screens for this app are added module by module.</p>
      <p className="muted small">Installable: works offline once opened.</p>
    </section>
  );
}

export const riderRoutes = (
  <Route
    path="/rider"
    element={
      <RequireArea area="rider">
        <RiderShell />
      </RequireArea>
    }
  >
    <Route index element={<Home />} />
  </Route>
);
