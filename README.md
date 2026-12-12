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
