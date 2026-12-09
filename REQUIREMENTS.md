# Reference mapping

All four supplied PDFs were inspected. The user’s latest implementation restrictions supersede the proposal's original technology and storage choices.

- **Project proposal (12 pages, 30 September 2026):** central academic workspace, collaborative modules, original-note uploads, verified reviews, and contributor ranking. Weighted score is `(sum of provider ratings + 5 × campus average) / (review count + 5)`.
- **Usage scenario (13 pages, 11 November 2026):** §1 identity and verification; §2 protected notes, safe soft removal; §3 privacy-aware connections and lending; §§4–6 alternative bKash/manual payments, refunds, provider share and PDFs; §§7–8 reviews and periodic notifications; §10 queues and relevant course context; §11 staff operations. Database replication (§9) intentionally does not apply to the in-memory coursework edition.
- **Class diagram and DFD (7 pages, 25 November 2026):** account/verification/notes/purchase/review ownership; study, teammate and lending request state; moderation audit; purchase share, fee, reversal and withdrawal state. Context and Level 1 exchanges are implemented by the REST boundary and injected services, not by SQL.
- **Component diagram (8 pages, 2 December 2026):** V1 auth and collaboration, V2 notes/PDF/reviews, V3 independent payment adapters, V4 staff and provider finance, V5 notifications and simulated delivery. V6 storage is represented by an in-memory repository boundary in the coursework edition.

Deliberate demo substitutions are visible in the UI: local email codes, mock payment outcomes, no external SMS, accelerated PDF readiness, and synthetic accounts. Student provider status follows contributions, not a separate privileged role. Staff roles cannot be self-registered.
