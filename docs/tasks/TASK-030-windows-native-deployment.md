# TASK-030: Backup deployment path for a Windows Server without Docker

| Field | Value |
|---|---|
| Phase | 06 Release & Delivery |
| Assignee | Technical Lead (written in a separate Lead session; no agent relaunched, D-085) |
| Depends on | TASK-021 (release package and install test), release 1.2.0 |
| Status | APPROVED by the BO (D-099); not yet run on a real Windows Server |
| Time spent | ~1.5 h (plan and scripts ~1 h, review, README and logs ~0.5 h) |

## Goal
BO request: the target server may be a Windows Server with no Docker, so GeoAssets needs a second, native way to
install and start, next to the Docker path (`start.ps1`). Docker files stay unchanged.

## Approved inputs
- Current Docker setup: `start.ps1`, `app/docker/compose.yml`, `app/docker/Caddyfile`, `docs/06-release/install-guide.md`
- Architecture: `docs/03-engineering/architecture.md`; decisions D-090 (push), D-095 (GitHub linking)

## Outputs
- `docs/06-release/deployment-windows-native.md`: decision rule (Docker or native), installs and versions, database,
  config and ports, services and startup order, HTTPS, logs, backup/restore, update/removal, why not IIS,
  go-live checklist (section 12), risks
- `app/scripts/windows/`: `setup-database.ps1`, `install-services.ps1`, `backup.ps1`, `restore.ps1`, `_common.ps1`, `Caddyfile`
- `README.md`: section "Run it without Docker (Windows Server)"; `install-guide.md` link
- D-099 in the decision log; approval log entry

## Acceptance checklist
- [x] Decision rule: `docker info --format '{{.OSType}}'` = `linux` → Docker path, otherwise native path
- [x] Same versions as the Docker images: PostgreSQL 16 + PostGIS 3.4, Node.js 22, Caddy 2
- [x] Services start in order on reboot (database → API → web), through NSSM
- [x] Database only on localhost; firewall opens 80/443 only
- [x] Nightly backup in the same format as Docker: a backup restores on either path
- [x] Docker setup unchanged
- [x] Scripts pass a PowerShell syntax check
- [ ] Go-live checklist (section 12) run on the real target server by IT
- Bilingual and RTL: not affected (no user-facing change; the app is the same build)
- Mobile: same HTTPS setup as Docker (`tls internal`), so the phone steps in the install guide still apply
- Permissions: app roles unchanged; the database owner is not a superuser on the native path, PostGIS extensions are created once with the `postgres` account

## Review notes
Lead review: plan and scripts accepted; IIS left out unless IT requires it (separate task); API binding to
localhost only listed as a follow-up if IT policy asks for it. BO approved in chat: "go ahead" (D-099).
Commits: 029199a (plan and scripts), c058279 (approval), 392ce18 (README and task records). GitHub: issue #105, sub-issue of TASK-021 #84, milestone Release 1.2.0.
