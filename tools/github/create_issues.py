"""Create GitHub issues (epics, stories, phase tasks) from the approved Phase 01 docs.
Usage: GH_TOKEN=... python tools/github/create_issues.py   (idempotent: skips titles that already exist)"""
import json, re, subprocess, sys
GH = r"C:\Program Files\GitHub CLI\gh.exe"; R = "asyadko/mapassets-a-elmahdi"; OWNER = "asyadko"; PROJECT = "35"

def gh(*a):
    r = subprocess.run([GH, *a], capture_output=True, text=True, encoding="utf-8")
    if r.returncode: sys.exit(f"gh {' '.join(a[:3])} failed: {r.stderr}")
    return r.stdout.strip()

existing = {i["title"]: i["url"] for i in json.loads(gh("issue", "list", "-R", R, "--state", "all", "--limit", "500", "--json", "title,url"))}

def issue(title, body, labels, milestone):
    if title in existing: return existing[title]
    url = gh("issue", "create", "-R", R, "--title", title, "--body", body, "--label", ",".join(labels), "--milestone", milestone)
    gh("project", "item-add", PROJECT, "--owner", OWNER, "--url", url)
    existing[title] = url; print(url, title); return url

s = open("docs/01-business-analysis/user-stories.md", encoding="utf-8").read()
blocks = re.split(r"^(?=### US-\d+ · )", s, flags=re.M)
stories = {}
for b in blocks[1:]:
    m = re.match(r"### (US-\d+) · (.+)\nEpic: (EP-\d+) · Role: ([^·]+)· Priority: (\w+)", b)
    body = re.split(r"^## ", b, flags=re.M)[0].strip()
    stories[m[1]] = dict(title=m[2], epic=m[3], roles=[r.strip() for r in m[4].split(",")], prio=m[5].lower(), body=body)
ROLE = {"admin": "role:admin", "data_entry": "role:data-entry", "viewer": "role:viewer"}
src = "\n\n---\nSource: `docs/01-business-analysis/user-stories.md` (approved by BO 2026-12-10, revision 3)."
story_urls = {}
for us, d in stories.items():
    labels = ["type:story", "phase:04", f"priority:{d['prio']}"] + [ROLE[r] for r in d["roles"] if r in ROLE]
    story_urls[us] = issue(f"{us} · {d['title']}", d["body"] + src, labels, "P04 Implementation")
for ep, name in re.findall(r"^## (EP-\d+) · (.+)$", s, re.M):
    items = "\n".join(f"- [ ] {story_urls[u]} {u} · {d['title']} ({d['prio'].title()})" for u, d in stories.items() if d["epic"] == ep)
    issue(f"{ep} · {name}", f"Epic {ep}: {name}\n\n### Stories\n{items}{src}", ["type:epic", "phase:04"], "P04 Implementation")
TASKS = [("TASK-001", "Requirements specification, user stories, glossary, traceability", "phase:01", "P01 Business Analysis", True),
         ("TASK-002", "Personas, key user flows and sitemap (draft)", "phase:01", "P01 Business Analysis", True),
         ("TASK-003", "Testability review of the Phase 01 requirements", "phase:01", "P01 Business Analysis", True),
         ("TASK-004", "Phase 02 screen designs, design system, final flows", "phase:02", "P02 Product Design", False),
         ("TASK-005", "Phase 03 technical spike (map, map service, PostGIS, HTTPS)", "phase:03", "P03 Engineering Planning", True),
         ("TASK-015", "Test plan and test cases from the approved stories", "phase:05", "P05 Testing & QA", True)]
# Phase 04 build tasks, taken from docs/03-engineering/plan.md (open until built and approved)
for m in re.finditer(r"^\| (TASK-0(?:0[6-9]|1[0-4])) \| ([^|]+?) \|", open("docs/03-engineering/plan.md", encoding="utf-8").read(), re.M):
    t = m[2].replace("`", "").split(": ")[0] if len(m[2]) > 90 else m[2].replace("`", "")
    TASKS.append((m[1], t[:90].rstrip(" ,;"), "phase:04", "P04 Implementation", False))
for t, title, ph, ms, done in TASKS:
    u = issue(f"{t} · {title}", f"Brief: `docs/tasks/{t}-*.md`. Status and review notes are kept in the brief; approvals in `docs/approvals/approval-log.md`.", ["type:subtask", ph], ms)
    if done and "closed" not in gh("issue", "view", u, "--json", "state").lower():
        gh("issue", "close", u, "--comment", f"Approved by the Lead; see docs/approvals/approval-log.md ({t}).")
print("stories", len(story_urls))
