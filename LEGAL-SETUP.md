# Legal pages and acknowledgement rollout

Status: **draft, not published**. The owner selected a 13+ minimum age, with Adult and Mixed rooms restricted to players and audience who separately confirm they are 18+. Operator identity, a monitored public contact email, and operating jurisdiction are still required. Do not invent these or publish placeholder policies.

## Configuration

Complete `shared/legal-config.json`. Keep `published: false` until the owner supplies the missing fields and reviews the text in `src/Legal.tsx`. Set `published: true` only for the completed rollout. Use a new `version` whenever material terms or notices change. The server fails new session acceptance if publication is enabled with incomplete configuration. No government-ID or birthdate collection is implemented; age confirmation is self-attestation, not verified age.

Privacy, Terms, and Contact are available at `/privacy`, `/terms`, and `/contact`, including before acknowledgement. Draft pages visibly identify themselves as unpublished on localhost. Public hosts hide the legal navigation and show only an unavailable page while publication is disabled. The published entry screen requires unchecked age and terms boxes; acknowledging a privacy notice is distinguished from agreeing to the terms. The optional 18+ confirmation controls Adult and Mixed access. No game socket connects before the gate is completed. This is a general audience design choice, not a conclusion about COPPA applicability or compliance.

## Enforcement and records

New rooms and joins (including audience and reconnection) must carry the current version and affirmative age/terms confirmations when publication is enabled. The server records its timestamp, version, and age-confirmation flags with each room's host or participant session; it does not trust a client timestamp. These records share room checkpoint retention and are **not a permanent legal audit archive**. They do not independently prove identity, age, or enforceability. Existing connected games should finish before activating policies so all controllers can reload and acknowledge the new version.

Only hosts with 18+ confirmation can create or select Adult/Mixed. Every human player and audience session already in the room must also have confirmed 18+ before the host can switch a Family room. Joining and reconnecting to Adult/Mixed without that confirmation is rejected. Bots do not count as human age confirmations.

## Scope and actual data behavior

The policy describes current game state, anonymous-stage disclosures, browser credentials/drafts/settings, Render/Neon processing, the 30-minute idle cleanup, and the distinction between ignoring old checkpoints and deleting them. There is no promise to delete all copies after 24 hours. Finale drafts and credentials can remain in browser storage. Provider backups and optional local voice caches have separate lifecycles. No ad or analytics SDK is intentionally included. A general mailto reporting channel is provided; there is no automated complaint inbox, deletion service, registered DMCA agent, or guaranteed response time.

Before publication, confirm provider settings and contracts, desired retention, regional privacy/consumer duties, children’s privacy applicability, trademark clearance, and licenses for bundled artwork/fonts/audio/model outputs. A lawyer should review the completed policies for the actual operator and audience. These pages do not establish compliance or guarantee liability protection. Contact reports will only be useful if the operator monitors and acts on them.

Guidance consulted:
- https://www.ftc.gov/business-guidance/privacy-security
- https://www.ftc.gov/business-guidance/resources/complying-coppa-frequently-asked-questions
- https://www.copyright.gov/register/tx-games.html
- https://copyright.gov/512/
