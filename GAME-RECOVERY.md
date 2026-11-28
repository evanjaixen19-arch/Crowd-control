# Durable game recovery (optional, free Neon Postgres)

Local play still works without a database. To preserve public rooms across Render restarts, create a Neon project on the Free plan, copy its PostgreSQL connection string, and add it to **Render → Environment** as **DATABASE_URL**. Use the same database for subsequent deployments. Never put the string in source files, GitHub, chat, or frontend environment variables. The server creates its checkpoint table automatically; players need no accounts. Keep one Render instance and use a separate database for development.

## What is recovered

Room codes, private host/player/audience reconnect tokens, scores, submitted answers, finale drafts saved to the server, locked votes, practice votes, settings, approved and pending custom prompts, Safety Answer usage, awards, recap, and evening prompt history are checkpointed. Regular unsent drafts stay on the phone as before. Browser refresh in the same browser restores the saved controller session; a new browser without its token cannot claim an old player.

Checkpoint writes finish before successful socket acknowledgements and state broadcasts. Writes and game transitions are serialized. During a database failure, games pause and new mutations are refused; the server retries every five seconds. A failed request may already have changed the paused in-memory state, so inspect the screen before retrying. If the server crashes before that failed checkpoint can be retried, recovery uses the last successful checkpoint. No promise is made to recover requests that were not successfully acknowledged.

After a restart, active stages return **paused** with their saved remaining time. All controllers start disconnected; the host waits for the group to reconnect and clicks **Resume**. Lobby and completed games remain in their existing stage. A results-screen recovery does not award scores again. The checkpoint does not advance timers during an outage. The writer role is fenced in Postgres so a superseded Render deployment cannot overwrite a new process's save.

Rooms with no connected controllers expire after 30 minutes while the server is running. On startup, snapshots older than 24 hours are discarded. Expired rooms are removed from subsequent checkpoints; Neon may retain its own backups under its plan. The database contains player-written text and bearer session credentials, so restrict its connection string to the server. There is no public checkpoint endpoint.

## Verify activation

Open `/api/health` on the public game. It should return `recovery.enabled: true` and `recovery.unavailable: false`. If `enabled` is false, the service has no DATABASE_URL and remains in-memory only. If initial database setup fails, the new server fails startup rather than silently discarding saved rooms; inspect Render logs and the database connection. Health returns 503 while a running server cannot save.

Test in a private room: connect three controllers, submit an answer, pause, and restart the Render service. Reopen the same host/controller browsers, verify the code and submitted answer, then resume. This needs one real restart to validate your actual database and hosting configuration. Automated tests use an injected store and simulate restarts and database failures without paid resources or credentials.

## Neon CLI setup in this workspace

`neon.ts` declares the existing Postgres-only setup and leaves existing branch settings unchanged. The local, Git-ignored `.neon` link selects project `rapid-brook-27531221`, branch `production`. Run `neon deploy` to reconcile config and pull variables into `.env.local`. The server loads `.env.local` and then `.env`, without overriding values already supplied by the hosting environment. Vite does not expose DATABASE_URL to browser code.

Neon CLI env pulling configures this Mac; it does **not** change Render's Environment settings. Copy the production branch's pooled connection string from the Neon console to Render as server-only `DATABASE_URL`, then save and deploy. The public health endpoint confirms activation without exposing the string. Never run a second production app instance as a connectivity check: starting it claims the single-writer role. Use a temporary Neon branch for local restart tests; restore the production link and remove the test branch afterward.
