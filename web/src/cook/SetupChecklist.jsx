// COOK-S01 Setup checklist (COOK-T-15; COOK design 5.2): steps left before going live.
// Going live needs location, kitchen address, area, capacity and price; the menu is a separate
// step that subscribers need to see dishes, but it does not block going live.
import { Link } from 'react-router-dom';
import { formatRupees } from '../shared/format.js';
import { useCookProfile } from './useCookProfile.js';

const STEPS = [
  { key: 'LOCATION', label: 'Pin your kitchen on the map', to: 'profile' },
  { key: 'KITCHEN_ADDRESS', label: 'Add your kitchen address', to: 'profile' },
  { key: 'AREA_NAME', label: 'Add your area name', to: 'profile' },
  { key: 'CAPACITY', label: 'Say how many meals you can make a day', to: 'capacity' },
  { key: 'PRICE', label: 'Set your price per meal', to: 'price' },
];

export function SetupChecklist() {
  const { profile, error } = useCookProfile();
  if (!profile) return <section>{error ? <p className="error">{error}</p> : <p className="muted">Loading…</p>}</section>;
  const missing = new Set(profile.activationMissing);
  const live = profile.status === 'ACTIVE';
  const nextMenu = profile.menus.nextWeek.status;

  return (
    <section className="stack">
      <h1>Hello, {profile.displayName}</h1>
      <div className="card">
        {live ? (
          <p>
            <strong>You are live.</strong> Subscribers near you can find you.
          </p>
        ) : missing.size ? (
          <p>
            <strong>Not live yet.</strong> Finish these steps and subscribers can find you.
          </p>
        ) : (
          <p>
            <strong>Hidden from search.</strong> Dabba operations has hidden your kitchen. Your current meals are not
            affected.
          </p>
        )}
        <ul className="checklist">
          {STEPS.map((s) => (
            <li key={s.key} className={missing.has(s.key) ? 'todo' : 'done'}>
              <span aria-hidden="true">{missing.has(s.key) ? '○' : '✓'}</span>{' '}
              {missing.has(s.key) ? <Link to={s.to}>{s.label}</Link> : s.label}
            </li>
          ))}
          <li className={nextMenu === 'PUBLISHED' ? 'done' : 'todo'}>
            <span aria-hidden="true">{nextMenu === 'PUBLISHED' ? '✓' : '○'}</span>{' '}
            <Link to={`menu?week=${profile.menus.nextWeek.weekStart}`}>
              {nextMenu === 'PUBLISHED' ? "Next week's menu is published" : "Publish next week's menu"}
            </Link>{' '}
            <span className="muted small">(due Friday 18:00)</span>
          </li>
        </ul>
      </div>
      {profile.price && profile.capacity && (
        <p className="muted">
          {profile.capacity.mealsPerDay} meals a day · your price {formatRupees(profile.price.cookPricePaise)} · customers
          pay {formatRupees(profile.price.mealPricePaise)}
        </p>
      )}
    </section>
  );
}
