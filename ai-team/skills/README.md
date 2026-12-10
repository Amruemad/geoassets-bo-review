# GeoAssets — Agent skills

The skills the GeoAssets agents use, chosen and reviewed by the Technical Lead and approved by the BO on 2026-12-10 (D-024).
The working copies are in `.claude/skills/`, where Claude Code loads them. This folder is the copy handed in as a deliverable, and the two are kept identical.
Each agent lists its skills in the `skills:` field of its frontmatter (`ai-team/agents/*.md`), so they're loaded when the agent starts.

## Which agent uses which skill

| Skill | Source | BA | Designer | Developer | QA |
|---|---|:-:|:-:|:-:|:-:|
| `user-stories-ac` | Project (adapted ideas from 45ck) | ✅ | | | ✅ |
| `role-permissions` | Project | ✅ | ✅ | ✅ | ✅ |
| `bilingual-rtl` | Project | ✅ | ✅ | ✅ | ✅ |
| `geo-postgis` | Project | ✅ | | ✅ | ✅ |
| `frontend-design` | Anthropic | | ✅ | ✅ | |
| `apple-design-interaction` | s1gmamale1 | | ✅ | | |
| `liquid-glass-design` | affaan-m/ECC (added 2026-12-10, D-074) | | ✅ | | |
| `ui-ux-pro-max` | nextlevelbuilder (added 2026-12-10, D-072) | | ✅ | | |
| `test-driven-development` | obra/superpowers | | | ✅ | |
| `systematic-debugging` | obra/superpowers | | | ✅ | |
| `webapp-testing` | Anthropic | | | | ✅ |

## Where the outside skills come from

Each was copied unmodified from a shallow clone, after the Lead read every file. Its licence is kept in the skill's folder.

| Skill | Repository @ commit | Licence | Notes |
|---|---|---|---|
| `frontend-design` | github.com/anthropics/skills @ c82f95b | Apache-2.0 (`LICENSE.txt`) | Adjusted in the agent files: a calm utility app, not a marketing page |
| `webapp-testing` | github.com/anthropics/skills @ c82f95b | Apache-2.0 (`LICENSE.txt`) | Needs Python and Playwright. Evidence goes to `docs/05-testing/evidence/` |
| `test-driven-development` | github.com/obra/superpowers @ 22f0b46 | MIT (`LICENSE`) | Required for server-side rules only |
| `systematic-debugging` | github.com/obra/superpowers @ 22f0b46 | MIT (`LICENSE`) | Its links to other superpowers skills are not installed |
| `apple-design-interaction` | github.com/s1gmamale1/apple-design-skills @ 8a3fbea | MIT (`LICENSE`) | 1 of 9 skills in the family. Links to the others are not installed |
| `liquid-glass-design` | github.com/affaan-m/ECC @ 4adeee6, `pi/core/skills/liquid-glass-design` | MIT (`LICENSE`) | BO replaced `apple-design-materials` with it (D-074). iOS/SwiftUI skill: the Designer applies its principles; the CSS translation lives in `design-system.md` |
| ~~`apple-design-materials`~~ | s1gmamale1 @ 8a3fbea | MIT | **Removed 2026-12-10** at the BO's request (D-074) |
| `ui-ux-pro-max` | github.com/nextlevelbuilder/ui-ux-pro-max-skill @ 95b29e8 | MIT (`LICENSE`) | Added at the BO's request for a minimalist design (D-072). Reviewed: stdlib-only Python, no network calls. Overridden where it conflicts: its glass opacity (10–30 %) and Google Fonts links |
| `user-stories-ac` (ideas only) | github.com/45ck/business-analysis-skills | MIT (`LICENSE-45ck`) | Quality gate and MoSCoW steps rewritten for this project |

## Considered and not used

| Candidate | Why not |
|---|---|
| VoltAgent `business-analyst.md` | It's an agent definition, not a skill, and would compete with our BA agent. Its traceability idea is in `user-stories-ac` |
| sickn33 `business-analyst` | Market sizing and KPI storytelling, which an asset register doesn't need |
| deanpeters Product-Manager-Skills | A full product-management lifecycle pack. Discovery and stakeholder work were already done through the BO's answers |
| 45ck skills as-is | Generic, and the files have no frontmatter, so Claude Code couldn't load them |
| clamp-sh analytics-skills | SQL and product analytics are out of scope, and it installs with `npx`, which runs outside code |
| Jeffallan claude-skills | Depends on the framework, so it's revisited after the stack is chosen in Phase 03 |
| obra/superpowers as a full plugin | Its own planning and coordination of subagents would clash with the Lead-driven process |
| Other 7 apple-design skills | Apple's visual style, Liquid Glass, platform-specific styling, scroll effects and marketing (about 17k lines), with nothing on Arabic or RTL |

## How skills were installed

They were copied into the project, not into the user's folder (`~/.claude/skills`) and not as plugins. That way they're versioned in Git, handed in, and identical for everyone who opens the repo.
