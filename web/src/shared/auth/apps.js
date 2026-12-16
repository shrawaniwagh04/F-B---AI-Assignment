// The four apps a user can log in to (IAM design Section 4). The server refuses a role on
// the wrong app (IAM-RL-01); this list only fills the login screen.

export const APPS = [
  { app: 'CUSTOMER', area: 'customer', label: 'Customer' },
  { app: 'COOK', area: 'cook', label: 'Cook' },
  { app: 'RIDER', area: 'rider', label: 'Rider' },
  { app: 'OPS', area: 'ops', label: 'Ops / Finance' },
];

/** The app for a path such as "/cook/menu", or CUSTOMER. */
export function appForPath(path = '') {
  const area = /^\/([a-z]+)/.exec(path)?.[1];
  return APPS.find((a) => a.area === area)?.app ?? 'CUSTOMER';
}

/** Show the phone the way the user typed it would be read: "+91 98000 00030". */
export function displayPhone(phone = '') {
  const m = /^\+91(\d{5})(\d{5})$/.exec(phone);
  return m ? `+91 ${m[1]} ${m[2]}` : phone;
}
