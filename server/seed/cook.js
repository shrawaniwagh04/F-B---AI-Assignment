// Seed step for MOD-02 COOK (COOK-T-14): the 3 seeded cooks get a kitchen location, price,
// capacity, diet capabilities and published menus for this and next week. Running it again
// adds nothing. Kitchens are in Pune (one launch city, Q-01 default).

import { tx } from '../src/core/db.js';
import { nowIso } from '../src/core/clock.js';
import * as calendar from '../src/core/calendar.js';
import * as iamRepo from '../src/modules/iam/repo.js';
import * as repo from '../src/modules/cook/repo.js';
import { ensureProfile } from '../src/modules/cook/service.js';
import { SEED_USERS } from './iam.js';

const DISHES = [
  ['Dal tadka, jeera rice, phulka', 'Yellow dal with cumin rice and three phulkas'],
  ['Rajma chawal', 'Kidney bean curry with steamed rice and salad'],
  ['Paneer bhurji, chapati', 'Scrambled paneer with onions and two chapatis'],
  ['Veg pulao, raita', 'Mixed vegetable pulao with cucumber raita'],
  ['Chole, jeera rice', 'Chickpea curry with cumin rice'],
  ['Aloo gobi, dal, rice', 'Potato and cauliflower sabzi with dal and rice'],
  ['Palak paneer, phulka', 'Spinach and paneer curry with three phulkas'],
];

export const SEED_COOKS = [
  { areaName: 'Kothrud', kitchenAddress: 'Flat 4, Shanti Apartments, Kothrud, Pune', lat: 18.5074, lng: 73.8077, start: '09:00', priceRupees: 120, meals: 10, diet: ['JAIN', 'VEG'], bio: 'Simple Jain and vegetarian home food.' },
  { areaName: 'Baner', kitchenAddress: '12 Pancard Club Road, Baner, Pune', lat: 18.559, lng: 73.7868, start: '08:30', priceRupees: 100, meals: 15, diet: ['VEG', 'NO_EGG'], bio: 'Maharashtrian thali, light on oil.' },
  { areaName: 'Viman Nagar', kitchenAddress: 'B-203, Lunkad Gardens, Viman Nagar, Pune', lat: 18.5679, lng: 73.9143, start: '10:00', priceRupees: 150, meals: 8, diet: ['NO_PEANUT'], bio: 'North Indian lunches, no peanuts.' },
];

function seedMenu(cookId, weekStart, offset, conn) {
  if (repo.menuOf(cookId, weekStart, conn)) return false;
  const menuId = repo.insertMenu(cookId, weekStart, conn);
  const at = nowIso();
  for (let i = 0; i < 5; i++) {
    const [dishName, description] = DISHES[(i + offset) % DISHES.length];
    repo.upsertDay(menuId, { date: calendar.addDays(weekStart, i), dishName, description, at }, conn);
  }
  repo.publishMenu(menuId, at, conn);
  return true;
}

export function seedCook() {
  const thisWeek = calendar.mondayOf(calendar.today());
  const nextWeek = calendar.addDays(thisWeek, 7);
  const cooks = SEED_USERS.staff.filter((u) => u.role === 'COOK');
  let done = 0;
  cooks.forEach((u, i) => {
    const user = iamRepo.userByPhone(u.phone);
    if (!user) return;
    ensureProfile(user.id);
    const c = SEED_COOKS[i];
    tx.immediate((conn) => {
      const p = repo.profileOf(user.id, conn);
      const at = nowIso();
      if (!p.kitchen_address) {
        repo.updateProfile(
          user.id,
          { displayName: p.display_name, bio: c.bio, kitchenAddress: c.kitchenAddress, areaName: c.areaName, lat: c.lat, lng: c.lng, cookingStartTime: c.start, at },
          conn,
        );
        repo.replaceCapabilities(user.id, c.diet, conn);
      }
      if (!repo.hasCapacity(user.id, conn)) {
        repo.insertCapacity({ cookId: user.id, mealsPerDay: c.meals, effectiveFrom: thisWeek, at, by: user.id }, conn);
      }
      if (!repo.hasPrice(user.id, conn)) repo.insertPrice({ cookId: user.id, pricePaise: c.priceRupees * 100, at, by: user.id }, conn);
      seedMenu(user.id, thisWeek, i, conn);
      seedMenu(user.id, nextWeek, i + 2, conn);
      if (p.status !== 'ACTIVE') repo.setStatus(user.id, 'ACTIVE', at, conn);
    });
    done++;
  });
  return `${done} cook(s) set up with menus for ${thisWeek} and ${nextWeek}`;
}
