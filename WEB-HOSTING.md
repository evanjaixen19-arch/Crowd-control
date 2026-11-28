# Free public hosting on Render

This uses one free Node web service for the React frontend and Socket.IO server. No separate frontend host, database, paid voice service, or custom domain is required. Render assigns a free HTTPS address ending in `.onrender.com`; the final name depends on availability. Guests can play from different networks.

## Deploy

1. Create a free Render account and put the game source in a GitHub repository you control. Include `package-lock.json`, `render.yaml`, `server/`, `src/`, `public/`, `test/`, and the root build files. Exclude `node_modules`, `.voice-cache`, local environment files, and preview screenshots. Never upload session credentials.
2. In Render, create a Blueprint from that repository. Review the service: **Free** plan, Node runtime, build `npm ci --include=dev && npm run build`, start `node server/index.js`, health check `/api/health`. Do not add a paid database or disk.
3. Deploy and open the HTTPS address Render assigns. It automatically supplies `RENDER_EXTERNAL_URL`; the game uses it for room QR codes and links. If using another provider, set `PUBLIC_URL` to your public HTTPS origin.
4. Create a room and test with two or more phones. Check that the QR code contains the public address and that the practice vote works from a phone on cellular data.

## Free-tier behavior

Render free services sleep after 15 minutes without inbound HTTP or WebSocket messages. The next visit may take around a minute to wake the server. Free plans have usage limits and may restart; rooms are held in memory and are lost on sleep, restart, or redeploy. Deploy updates between games. Keep one server instance: this version does not share rooms between instances. Open the game before guests arrive.

Bundled announcer recordings and effects work online. Dynamic player-name voice generation needs the optional local voice worker, so public hosting uses the existing bundled narration and text-quips fallback. No paid voice API is required.

The free address is a subdomain, not ownership of a custom `.com` domain. A Render hosting account is needed, but guests need no accounts. Choose only the Free service plan; review current provider limits at https://render.com/docs/free before publishing.

## Public-server protections

The server caps rooms at 100 and creation at a burst of 30 per transport address, refilling one slot per 10 seconds. It does not trust client-supplied forwarding headers; shared proxies or networks may share this allowance. Socket requests have a burst allowance of 80 per connection, refilling 25 per second; reconnecting starts a new connection allowance. Messages are capped at 16 KB. These are basic resource guards, not comprehensive protection against coordinated abuse. Room creation always generates a cryptographically random host token.

A room expires after 30 minutes with no connected controllers or host. Connected rooms do not expire merely because they have been open for hours. Reconnect messages explain server wake-up delays and missing rooms. Room state still does not survive a server restart. Deploy between games.

## Automatic checks before deployment

GitHub's **Game checks** workflow runs the multiplayer suite and production build on pushes to `main`, pull requests targeting `main`, and manual runs from Actions. It uses Node 22 on Linux, locked dependencies, read-only repository permissions, and no deployment secrets. Superseded runs are canceled.

After the first check succeeds, change the existing Render service's **Settings → Deploy → Auto-Deploy** from **On Commit** to **After CI Checks Pass**, then save. Until this dashboard setting is changed, Render can deploy before tests finish. A failed check blocks automatic deployment in the new mode; manual deployment remains a manual override. The workflow itself does not start a public game or modify live rooms. Service deployments still clear rooms, so publish between games.

## Durable recovery

Set server-only `DATABASE_URL` to a free Neon Postgres connection string to enable recovery. See `GAME-RECOVERY.md` for setup, retention, failure behavior, and a restart verification checklist. Without this optional setting, the original in-memory behavior remains. Recovery-enabled deployments restore active games paused; the host reconnects and resumes instead of creating a new room.
