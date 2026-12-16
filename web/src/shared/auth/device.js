// Device id sent with sign-up and login (IAM design 5.1, 5.2). The server stores only its
// SHA-256 hash, as a trial identity key (Q-07 default, IAM-SEC-08). Made once per browser.

const KEY = 'dabba.deviceId';

export function deviceId() {
  let id = localStorage.getItem(KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(KEY, id);
  }
  return id;
}
