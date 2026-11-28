# Free public hosting on Render

This uses one free Node web service for the React frontend and Socket.IO server. No separate frontend host, database, paid voice service, or custom domain is required. Render assigns a free HTTPS address ending in `.onrender.com`; the final name depends on availability. Guests can play from different networks.

## Deploy

1. Create a free Render account and put the game source in a GitHub repository you control. Include `package-lock.json`, `render.yaml`, `server/`, `src/`, `public/`, `test/`, and the root build files. Exclude `node_modules`, `.voice-cache`, local environment files, and preview screenshots. Never upload session credentials.
2. In Render, create a Blueprint from that repository. Review the service: **Free** plan, Node runtime, build `npm ci && npm run build`, start `node server/index.js`, health check `/api/health`. Do not add a paid database or disk.
3. Deploy and open the HTTPS address Render assigns. It automatically supplies `RENDER_EXTERNAL_URL`; the game uses it for room QR codes and links. If using another provider, set `PUBLIC_URL` to your public HTTPS origin.
4. Create a room and test with two or more phones. Check that the QR code contains the public address and that the practice vote works from a phone on cellular data.

## Free-tier behavior

Render free services sleep after 15 minutes without inbound HTTP or WebSocket messages. The next visit may take around a minute to wake the server. Free plans have usage limits and may restart; rooms are held in memory and are lost on sleep, restart, or redeploy. Deploy updates between games. Keep one server instance: this version does not share rooms between instances. Open the game before guests arrive.

Bundled announcer recordings and effects work online. Dynamic player-name voice generation needs the optional local voice worker, so public hosting uses the existing bundled narration and text-quips fallback. No paid voice API is required.

The free address is a subdomain, not ownership of a custom `.com` domain. A Render hosting account is needed, but guests need no accounts. Choose only the Free service plan; review current provider limits at https://render.com/docs/free before publishing.
