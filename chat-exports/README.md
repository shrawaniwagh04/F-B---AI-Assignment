# Session exports

This folder holds one export for each completed development session. The rules are in [CLAUDE.md](../CLAUDE.md#session-exports-required-at-the-end-of-every-development-session).

| File | What it holds |
|---|---|
| `<module>-<YYYY-MM-DD>.md` | Session summary: scope, implementation decisions, files changed, tests, progress, next steps |
| `<module>-<YYYY-MM-DD>.txt` | Full transcript from `/export` |

- **`<module>`:** the module folder prefix and code, such as `MOD-07-bkp` or `MOD-13-fin`. Work not tied to a module uses `core`, `docs` or `tooling`.
- **Date:** the IST date of the session.
- **Same name twice:** if a name is already taken, add `-2`, `-3` and so on. Never overwrite an export.
