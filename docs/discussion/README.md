# BO discussion pack: all phases

Prepared by the Technical Lead on 2026-12-15 for the BO review session. There is one file per phase. Each one says **what we understood from you** (with the decision IDs), **the defaults the Lead chose for you** (please confirm or change them), **what is still open**, and **points to discuss**.

| Phase | File | Status | Needs your answer |
|---|---|---|---|
| 01 Business Analysis | [phase-01-business-analysis.md](phase-01-business-analysis.md) | Approved 2026-12-11 | Eastern Province vs all of KSA; 20 users at the same time (A-04); A-01…A-06; DEF-003 owner |
| 02 Product Design | [phase-02-product-design.md](phase-02-product-design.md) | Approved 2026-12-11 | Nothing blocking; confirm the Lead's design defaults |
| 03 Engineering | [phase-03-engineering.md](phase-03-engineering.md) | Approved (D-085) | Q-058 reference PC; target server; internet access for the base map |
| 04 Implementation | [phase-04-implementation.md](phase-04-implementation.md) | 1.0.0 and 1.1.0 signed off; 1.2.0 and 1.2.1 built | Retest 1.2.0 + 1.2.1; dashboard filter by one or several municipalities |
| 05 Testing & QA | [phase-05-testing.md](phase-05-testing.md) | Accepted (D-090) | Real phones and an iPhone; which not-run cases matter |
| 06 Release & Delivery | [phase-06-release.md](phase-06-release.md) | 1.0.0 and 1.1.0 signed off | 1.2.1 sign-off, tag and package; IT contact and server |

## The questions that matter most tonight

1. **Scope:** does v1 stay in the **Eastern Province** (D-062), or do you want all of KSA next? Your request for test data across the whole Kingdom suggests the latter. That would be a change request with boundary data from your map service.
2. **Sign-off of 1.2.0 + 1.2.1** after your retest.
3. **Q-058:** the reference office PC for the speed targets, and a real iPhone and Android phone for one hour.
4. **Target server and IT contact:** Docker or the native Windows Server path (D-099).
5. **Next release priorities** from the Future list: export to Excel, changing one's own password, extra asset fields, all-KSA coverage.

The only question still marked OPEN in `docs/questions/open-questions.md` is **Q-058**. Everything else above is either a default the Lead set for you to confirm, or an item that only comes up when the scope changes.
