# HO-020b · BA → Lead · TASK-020 Arabic install guide

From: Business Analyst   To: Lead   Ref: TASK-020 (depends on TASK-014b)
Type: Handoff
Status: SUBMITTED

Synced with English after TASK-021 fixes (2026-12-13): the Arabic guide now mirrors the Developer's changes to `install-guide.md` (release zip and `.gitattributes` note in section 1; `DB_HOST_PORT` vs `DATABASE_URL`, PowerShell copy form and "any password generator" in section 2; `:<HTTPS_PORT>` in the health URL and about 10 more seconds for `caddy` in section 3; harmless `../.env not found` lines and 4 skipped districts in section 4; status line "Tested on a clean clone 2026-12-13"). Commands and paths are unchanged from English.

## What was produced

- `docs/06-release/install-guide-ar.md`: the Arabic install guide. Sections 1 to 10, same order as the English file. Commands, code blocks, file names, paths, environment variable names, ports, URLs and the health-check JSON are copied exactly from English, in backticks or code blocks. Only prose and table text is translated.
- Cross-links: the Arabic file links to `install-guide.md` in its status line; the English file gets one new line under the title linking to `install-guide-ar.md`. No other English text was changed.

## English version translated

- Commit that last added `docs/06-release/install-guide.md`: **`c7afbae`** (full `c7afbae9a571c76e4e5c519024eace458a72f473`, message "p04: dashboard, import page, polish; packaging, HTTPS, backup, seed (TASK-014a, TASK-014b)").
- Caveat: I have no shell in this run, so I could not run `git log -1 -- docs/06-release/install-guide.md`. I took the hash from `.git/logs/HEAD`, where no later commit message mentions the install guide. Please confirm with git. The git status at the start of the session showed the file unmodified, so the working copy equalled HEAD.
- Re-synced after TASK-021 (TB-044): the Arabic file now follows the English file with the Developer's changes (status "Tested on a clean clone 2026-12-13", sections 1 to 4) and my link line. The English commit hash is not confirmed by me (no shell): the Lead should take it from `git log -1 -- docs/06-release/install-guide.md` after the Developer's commit.

## Terms I was not sure of (please check with the BO or a native reader)

1. **Windows network profile "Private"**: written as «الشبكة الخاصة (Private)». The Arabic Windows label may differ.
2. **"Local Machine" and "Trusted Root Certification Authorities"** (Windows certificate store): written as «الجهاز المحلي (Local Machine)» and «مراجع الشهادات الجذرية الموثوقة (Trusted Root Certification Authorities)». Check against an Arabic Windows.
3. **iPhone and Android menu labels** (Profile Downloaded, Certificate Trust Settings, Encryption and credentials, CA certificate): I used the English label in brackets next to the Arabic. The admin's phone may show Arabic labels, so the brackets help them find the item.
4. **"BO" / "the BO's map service"**: rendered as «خدمة الخرائط الخاصة بالجهة المالكة للمشروع». "BO" is an internal term and should not appear in a document for the System Administrator. Confirm the wording.
5. **Technical terms not in the glossary**: container (حاوية), volume (وحدة تخزين), certificate authority (جهة إصدار الشهادات), firewall (جدار الحماية), DHCP reservation (حجز عنوان DHCP), clean machine (جهاز جديد نظيف), seed data (بيانات تجريبية), scratch database (قاعدة بيانات تجريبية). These are not product terms, so I did not add them to `glossary.md`. Tell me if the BO wants them there.
6. **Product names and version numbers** (Windows 11, Docker Desktop 29, Compose v5, Node.js 22, PostgreSQL, PostGIS, Caddy, Chrome, iPhone, Android): kept in Latin letters, as names. Numbers in prose are Arabic-Indic (٠–٩), as D-025 requires. Numbers inside commands, paths, ports, URLs and defaults stay Latin.

## Glossary terms used (from `glossary.md` rev 4 and `glossary-additions.md`)

- Role names: مدير النظام، مستخدم إدخال البيانات، مستخدم الاستعراض (as the brief asks).
- المستخدمون، الأصل/الأصول، الصور، التصنيف، الحي، الخريطة، المنطقة الشرقية، المنطقة، البلدية، البلدية الفرعية، خدمة الخرائط، السياج الجغرافي (not used here), نسخة احتياطية، استعادة، سجل التغييرات، الإحداثيات (not used here), حفظ، حذف.
- Button and screen labels taken from the glossary: **المستخدمون**, **حفظ**, **حذف**.
- Glossary revision 5 is **not** in `glossary.md` yet (the file is still rev 4). The brief's "revision 5 appendix" is `glossary-additions.md`, which is a proposal. Q-073 (BO answer: add the 63 keys with app texts) is answered, but the revision has not been written. This guide uses no `msg.*` text, so no wording is affected by Q-071.

## Open questions

No new row was added to `docs/questions/open-questions.md`, because the brief allows no edits to other files. Items 1, 2, 3 and 4 above should go in as a question for the Lead, or be checked with the Lead on review. Suggested default for each: keep the English label in brackets next to the Arabic.

## Assumptions

- ASSUMPTION: the System Administrator reads Arabic, and the Arabic guide uses MSA with the same structure. A native-speaker check is needed before release (same rule as the glossary).
- ASSUMPTION: the commit hash `c7afbae` above is correct (see the caveat).

## Team board

Read `docs/team/team-board.md` at the start and before submitting. No entry is addressed to BA or All that is unanswered: TB-041 to TB-043 are addressed to Lead, QA or Developer. ACK by BA (2026-12-12) is not needed for this task.

## Not done (out of scope for TASK-020)

- No commit (as instructed).
- The one-page restore sheet (US-051 AC5) is not part of this task.
- The English version's own "Arabic version is Phase 06 work" status line was not changed.
