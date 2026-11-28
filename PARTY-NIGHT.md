# Crowd Control: tonight's setup

1. Open Terminal in this folder and run `npm start`. Keep Terminal open and the Mac awake.
2. Open `http://localhost:3000` on the Mac and create a room. Put that browser on the TV, then use **TV Full Screen**.
3. Select the humor mix, review host settings, and use **TV Sound Check**. Enable the announcer and test game effects.
4. Connect phones to the same WiFi as the Mac. Scan the QR code or share **Copy Room Link**. Guests enter nicknames; extra guests can choose Audience.
5. If a phone cannot connect, try the other WiFi address in the selector. Confirm the phone is on the same network, not a guest network or cellular connection. Allow Node's incoming connections if macOS asks. A guest network may isolate devices even when its name looks similar.
6. Remove abandoned seats through **Manage Players**. At least three players are needed. Everyone can choose reduced motion from the header on their own device.
7. Start the warm-up, try the practice vote, and let the game begin. The host can pause or skip stages. Players should keep their controllers open; refreshing restores their session in the same browser.
8. At the finale, browse Awards and Best of the Night. Save answer cards before restarting. **One More Game** keeps the room, roster, settings, custom prompts, and evening prompt history; scores and recap reset.

## Verified automatically

The multiplayer suite runs a full tutorial and three-round game at every player count from 3 through 12. It checks two distinct authors per regular prompt, two assignments per player, the shared finale, anonymous voting, self-vote rejection, scoring, awards, recap, reconnect, and restart. Additional tests cover audience ballots, missing answers, timers, pause, Safety Answers, custom prompt privacy, removal permissions, category changes, and prompt exhaustion across rematches.

Run `npm test` to repeat the suite and `npm run build` to check the production build. Simulated controllers do not replace a quick test on your actual WiFi and phones. Before guests arrive, join one real iPhone or Android phone, submit an answer, and confirm TV audio. There are no external runtime services or accounts to configure.
