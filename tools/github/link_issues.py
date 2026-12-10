"""Link GitHub issues to each other and to the docs: story <-> epic <-> build task <-> test cases.
Usage: GH_TOKEN=... python tools/github/link_issues.py   (idempotent: rewrites a marked "Links" section)
Sources: docs/03-engineering/plan.md (task -> stories), docs/05-testing/test-cases.md (story -> TCs),
docs/01-business-analysis/user-stories.md (story -> epic)."""
import json, re, subprocess, sys
GH = r"C:\Program Files\GitHub CLI\gh.exe"; R = "asyadko/mapassets-a-elmahdi"
MARK = "<!-- links:auto -->"

def gh(*a):
    r = subprocess.run([GH, *a], capture_output=True, text=True, encoding="utf-8")
    if r.returncode: sys.exit(f"gh {' '.join(a[:3])} failed: {r.stderr}")
    return r.stdout.strip()

def rng(spec):  # "US-009…US-015, US-037" -> ["US-009", ...]
    out = []
    for part in re.findall(r"US-\d+(?:…US-\d+)?", spec):
        a, _, b = part.partition("…")
        lo, hi = int(a[3:]), int(b[3:]) if b else int(a[3:])
        out += [f"US-{i:03d}" for i in range(lo, hi + 1)]
    return out

issues = json.loads(gh("issue", "list", "-R", R, "--state", "all", "--limit", "500", "--json", "number,title,body"))
by_id = {i["title"].split(" · ")[0]: i for i in issues}

stories = open("docs/01-business-analysis/user-stories.md", encoding="utf-8").read()
epic_of = dict(re.findall(r"### (US-\d+) · .+\nEpic: (EP-\d+)", stories))

tc_of, cur = {}, None
for line in open("docs/05-testing/test-cases.md", encoding="utf-8"):
    m = re.match(r"### (US-\d+) ", line)
    if m: cur = m[1]; continue
    if line.startswith("## "): cur = None
    m = re.match(r"\| (TC-\d+) \|", line)
    if m and cur: tc_of.setdefault(cur, []).append(m[1])

plan = open("docs/03-engineering/plan.md", encoding="utf-8").read()
tasks = {}
for m in re.finditer(r"^\| (TASK-0(?:0[6-9]|1[0-4])) \|[^|]+\| ([^|]+) \| ([^|]+) \|", plan, re.M):
    deps = [f"TASK-{int(d):03d}" for d in re.findall(r"\b(0\d\d)\b", m[3])]
    tasks[m[1]] = (rng(m[2]), deps, m[3].strip())
built_by = {}
for t, (us, _, _) in tasks.items():
    for u in us: built_by.setdefault(u, []).append(t)

def ref(i): return f"#{by_id[i]['number']}" if i in by_id else i
def setlinks(iid, text):
    body = by_id[iid]["body"].split(MARK)[0].rstrip()
    new = f"{body}\n\n{MARK}\n## Links\n{text}"
    if new != by_id[iid]["body"]:
        gh("issue", "edit", str(by_id[iid]["number"]), "-R", R, "--body", new); print("updated", iid)

for t, (us, deps, depstxt) in tasks.items():
    lines = "\n".join(f"- [ ] {ref(u)} {by_id[u]['title'] if u in by_id else u}" for u in us) or "- (foundation, no story)"
    setlinks(t, f"**Stories built:**\n{lines}\n\n**Depends on:** {', '.join(ref(d) for d in deps) or '—'} ({depstxt})\n"
                f"**Plan:** `docs/03-engineering/plan.md` · **Tests:** `docs/05-testing/test-cases.md`")
missing = []
for u in sorted(epic_of):
    if u not in by_id: continue
    tcs = tc_of.get(u, [])
    if not built_by.get(u): missing.append(u)
    setlinks(u, f"**Epic:** {ref(epic_of[u])} · **Build task:** {', '.join(ref(t) for t in built_by.get(u, [])) or 'not planned'}\n"
                f"**Test cases ({len(tcs)}):** {', '.join(tcs) or 'none'} (`docs/05-testing/test-cases.md`)\n"
                f"**Requirements:** see \"Traces to\" above and `docs/01-business-analysis/traceability.md`")
print("stories without a build task:", missing or "none")
print("stories without test cases:", [u for u in epic_of if not tc_of.get(u)] or "none")
