# GeoAssets — Geographic Asset Management System

A bilingual (Arabic/English) web application for registering public-utility field assets, locating them on an interactive map, tracking their status, and viewing simple indicators.

Built through a six-phase AI-assisted lifecycle, run by an AI Technical Lead with four specialist AI agents.

## Run it (Docker, one command)

On a Windows PC with Docker Desktop, from this folder in PowerShell:

```powershell
.\start.ps1      # builds and starts everything, then opens on https://localhost
.\drop.ps1       # removes everything start.ps1 made (asks you to type DROP; -Force skips the question)
```

The first start takes about 3 minutes: it makes `app\.env` with random passwords if there is none, starts the four services (database, app, HTTPS, backup), asks for the first administrator and loads the boundaries. Later starts take seconds and keep the data. `.\start.ps1 -SiteAddress 192.168.1.50` serves phones and other PCs on the network. Full guide: [docs/06-release/install-guide.md](docs/06-release/install-guide.md).

## Run it without Docker (Windows Server)

Most Windows Servers can't run our Linux Docker images. Check first on the server:

```powershell
docker info --format '{{.OSType}}'   # "linux" → use start.ps1 above; anything else or an error → native path below
```

The native path installs PostgreSQL 16 + PostGIS 3.4, Node.js 22, Caddy 2 and NSSM once, then, as Administrator:

```powershell
cd app\scripts\windows
.\setup-database.ps1     # once: database, owner, PostGIS extensions
.\install-services.ps1   # install and every update: build, migrations, Windows services, firewall (80/443), nightly backup
```

The database, API and web start as Windows services on every reboot. Backups have the same format as the Docker path, so either can restore the other (`backup.ps1`, `restore.ps1`). Full plan and the go-live checklist IT runs once: [docs/06-release/deployment-windows-native.md](docs/06-release/deployment-windows-native.md) (D-099, TASK-030).

## Repository layout

| Path | Contents |
|---|---|
| `CLAUDE.md` | Technical Lead instructions: team, workflow, approval gates, communication protocol |
| `.claude/agents/` | The four specialist agents: Business Analyst, Product Designer, Developer, QA Engineer |
| `docs/01-business-analysis/` … `docs/06-release/` | Outputs of each phase |
| `docs/tasks/` | Task briefs given to agents |
| `docs/handoffs/` | Agent-to-agent and agent-to-Lead handoff notes |
| `docs/questions/open-questions.md` | Open questions for the Lead and Business Owner |
| `docs/decisions/decision-log.md` | Approved business and technical decisions |
| `docs/approvals/approval-log.md` | Review and phase-gate approval history |
| `app/` | Application source code (from Phase 04) |
