# Crowd Control
A complete local party game for 3–12 players. Requires Node.js 20.19+ (Node 22 or 24 recommended).

## Play tonight

In Terminal, open this folder and run:

```sh
npm install
npm start
```

On subsequent nights, just run `npm start`. Open **http://localhost:3000** on the Mac and put that browser on your TV using HDMI or screen mirroring. Choose a humor category and create a room. Each person joins on their own phone by scanning the TV’s QR code, entering a nickname, and tapping **Let me in**. The host is a separate screen; to play yourself, join on your phone too.

All devices must use the **same WiFi network**. The terminal and TV display the Mac’s LAN address, such as `http://192.168.1.20:3000`. Phones must use that address, not localhost. The QR code includes the room code. If several network adapters are available, use the address dropdown below the QR code to select your WiFi address. Allow Node incoming connections if macOS Firewall asks. Guest networks, VPNs, and router client isolation can block device-to-device traffic; use the main home network. Keep the Mac awake and this Terminal running.

No runtime internet connection, APIs, accounts, database, or paid services are needed after installing dependencies. All artwork uses local CSS and text; no remote fonts or assets.

## How to play

- Rounds 1 and 2: each player gets two prompts, each shared with another player. Write answers on your phone within 90 seconds. Submitted answers can be edited until writing ends; when all are submitted the game moves on.
- Each anonymous matchup gets 25 seconds of voting. Its two authors sit out. Other players pick a favorite; you can’t vote for your own answer.
- Round 3, **Triple Trouble**: everyone gets one shared three-part prompt. Write three lines (up to 80 characters each) in two minutes. The crowd votes for each complete set, with 45 seconds for voting. No self-votes.
- Each vote earns **100 × round** points. Every answer tied for the most votes earns **300 × round** bonus points if it received at least one vote. No votes means no bonus. Missing answers cannot receive votes or points. Crowd Sweep adds another 500 × round when its unanimous-vote rules are met. Overall ties share the crown.
- Results stay up for 7 seconds. The host can skip the current stage, pause/resume timers, or restart with the same players and reset scores. At least 3 players are required to start; at most 12 can join.
- 220 original prompts across Family and Adult categories (adult means dating, work, drinking, and relationship humor). Mixed uses both. Prompts never repeat within a game.

Disconnected players retain their assignments, answers, votes, and score. Refresh/reopen the same browser to reconnect automatically using a local token. Connected eligible players and audience members determine early voting completion; otherwise the timer ends voting. Missing writers wait until the writing timer expires. New players can join after the host restarts. Nicknames and answers render as text, never HTML. Sound can be toggled in the header; browsers may require an interaction before playing it.

Rooms are held in memory and survive browser reloads, but **restarting the Node process resets rooms**. Tokens are stored in browser local storage. Use one controller tab per player; opening a second with the same token replaces the first. A different browser/private tab can be used for another player on one device. Do not expose this local party server to the public internet. Inactive rooms are removed after 12 hours.

## Development and verification

```sh
npm test
npm run build
```

`npm test` uses real Socket.IO clients to play complete games with 3, 5, and 12 players, verifies assignment counts and anonymous answers, rejects self-votes, checks reconnects, pause, timer expiry, missing answers, and restart. For frontend development, run `npm start` in one terminal and `npm run dev` in another; Vite proxies multiplayer traffic to port 3000. The production server binds **0.0.0.0**. Set `PORT=3001 npm start` to change its port.

## Talking host

The TV has an original announcer, **Max Volume**, using the approved Kokoro Fenrir voice at a conversational pace. Instructions, rotating voting and result quips, tie reactions, pause and final announcements are prerecorded and bundled in `public/voice`. Click **Enable voice** once; use **Mute** or **Replay** any time. Phones stay silent. Captions match the recordings. Player names, prompts, and scores remain on screen rather than switching to a different synthetic voice. Speech stops when stages change. Timers continue during narration. Header sound controls game sound effects separately.

No speech model or internet is required to play: `npm start` serves the bundled WAV files. To regenerate them after editing `src/voice-lines.json`, install the optional voice tool and download its model as described below, then run `node tools/voice/generate-game.mjs`. Generation requires the cached model and runs offline. Each clip’s text and measured duration are recorded in `public/voice/manifest.json`.

## Free local AI voice sample (Kokoro)

The optional generator lives separately in `tools/voice`; it is not loaded by the game server. Sample generation does not replace the bundled game recordings. It uses the Apache-2.0 Kokoro model locally on the Mac CPU, with no API key, account, subscription, or usage charge. First-time installation and model download need internet access. The model cache stays in `tools/voice/.cache`.

```sh
npm install --prefix tools/voice
node tools/voice/sample.mjs
# After the first download, require cached files only:
node tools/voice/sample.mjs --offline
```

The sample is saved to `samples/max-volume-kokoro-am_puck.wav`, with text, settings, and duration in the matching JSON file. To audition another included voice, use `CROWD_VOICE=am_fenrir node tools/voice/sample.mjs --offline`. The script uses original game copy; it does not clone anyone's voice. Kokoro supports voice choice and speed, but has no game-show acting-direction control. Audition the sample before replacing the game’s current voice.

The optional package currently inherits npm advisories from its image-processing dependency, `sharp`; this audio-only script does not decode images. Keep it separate from the game’s production dependencies and do not extend it to process untrusted images without updating that dependency.

## Player-name roasts

Max now teases players by nickname after selected results and names a sole champion. Missing answers get a playful jab; vote winners get a gentle ego check. Roasts alternate with the regular quips, and answer authors remain anonymous until results. Nicknames are inserted into fixed original lines, never treated as code or instructions.

With the optional Kokoro tool/model already installed, `npm start` prepares named recordings in the background as players join. They use the same Fenrir voice and stay in `.voice-cache` for reuse. Names are processed only on this Mac; no voice API or internet call is used. New nicknames may take a little time to prepare, especially with 12 players. Until a recording is ready, the TV shows the named roast as text and plays a bundled line. Generation never delays voting or scoring. Without the optional model, this text-plus-bundled-audio fallback still works. Spoken nickname pronunciation varies; choose a phonetic nickname if needed.

## Crowd reactions and refreshed prompts

After each vote reveal and at the finale, phone controllers can send **Laugh**, **Gasp**, or **Groan**. Reactions float onto the TV, never affect points, and are limited by the server to one per player per reveal. Reconnecting does not reset that limit. Reactions are closed during writing, voting, and pauses so they cannot signal votes or interrupt answers.

The 220-prompt bank now includes 80 refreshed setups (60 family, 20 adult) focused on recognizable everyday situations and easy-to-complete blanks. Categories and the no-repeat rule still apply.

## Secret player prompts

In the lobby, players may submit up to two original prompts (10–180 characters) on their phones. This is optional. Only the submitting player and host receive the text before play; other players see no submissions. Players can edit or remove their own prompts while in the lobby. Editing resets approval, and reconnecting retains submissions and review status. Duplicates are rejected.

The host opens **Review submissions** to approve or reject each prompt. This reveals text on the host screen, so review privately before displaying it on the TV, or temporarily hide the TV output. The review panel starts collapsed and does not name submitters. Custom text is not automatically checked against the chosen humor category; the host reviews its suitability. Pending and rejected prompts never enter play, and the host can start without custom prompts.

Rounds 1 and 2 mix one approved custom prompt into every three matchups, with built-in prompts between them. A 3-player game has up to 2 custom slots, a 5-player game up to 3, and a 12-player game up to 8. The lobby shows the current slot count. The final round uses a built-in prompt. Custom prompts never repeat in a game. Restarting keeps submissions and their review status so unused approved prompts remain available for the next game; restarting the Node process clears them along with the room. Player submissions are rendered as text, never HTML, and are not sent to any external service.

## Staged answer reveals

Each matchup now starts with the prompt alone for 2.2 seconds. Answers appear anonymously, one at a time, with a 2.6-second beat after each (including the last) in rounds 1 and 2. Only then does the full 25-second voting timer start. The shared finale spotlights each complete three-line set for 4.8 seconds, then opens its 45-second vote. All sets appear together for voting. Missing answers still get a reveal slot. Hidden answer text is withheld by the server, not simply hidden with CSS, and authors are withheld until voting ends.

Phones follow the same reveal and show a wait message until voting opens. The host’s **Skip** advances one reveal beat at a time. **Pause** freezes the current reveal timer; reconnecting resumes at the server’s current reveal count. Max stays quiet during the reveal so the room can read and laugh. Sound effects respect the header sound toggle and reveal animations respect reduced-motion settings.

## Triple Trouble finale

Round 3 uses a separate bank of 40 original three-part prompts (24 family, 16 adult), selected to match the room category. Everyone answers the same prompt using three separate fields. The two-minute timer starts after the round begins; locking all complete sets advances early. Each field allows 80 characters. The same triple point values apply to each whole set: 300 per vote and a 900 bonus for each set tied for the most votes with at least one vote. Incomplete sets cannot receive votes or points.

Drafts save to the server as you type, with a local phone copy as backup. Reconnecting in the same browser restores the fields. Use **Lock in all three** to submit early. If time expires or the host skips writing, complete saved drafts are automatically submitted; incomplete drafts stay private and display as missing. Already locked sets keep their submitted version unless explicitly updated. The server reveals complete sets anonymously, rejects early votes and self-votes, and reveals authors only in results. Max’s offline instructions have been updated for Triple Trouble.

## Crowd Sweep

A clean sweep earns **500 × round** extra points (500 in round 1, 1,000 in round 2, 1,500 in Triple Trouble), in addition to vote points and the normal top-answer bonus. Results show a gold celebration, the winner’s name, an eligible-vote count, the extra bonus, and an itemized point breakdown. Max has a new prerecorded sweep reaction; the TV plays a short fanfare when sound effects are enabled. Reduced-motion settings disable confetti.

A sweep requires at least **two valid competing answers** and **two eligible voters**, all of whom must actually choose the winning answer. In rounds 1 and 2, both authors sit out, so a three-player matchup cannot earn a sweep. In Triple Trouble, every other player must choose the winning set; the winning author’s vote for another set is excluded from that candidate’s sweep count because self-voting is forbidden. Disconnected eligible players still count, so disconnecting or skipping before a missing vote cannot manufacture unanimity. Ties, zero-vote results, and single-answer walkovers do not qualify. Missing votes never count as votes. The bonus is calculated once on the server at the end of voting; reconnecting, replaying Max’s audio, or pausing results never awards it again.

### Player mascots
Each player gets a different original animated mascot. In the lobby, choose a free sidekick on your phone; taken mascots show their owner's name. Your pick survives reconnection and game restarts. Mascots appear in the lobby, scoreboard, author reveals and finale, celebrating wins and sulking after losses. They never identify anonymous answers before voting ends. Reduced-motion preferences are respected.


## Audience Mode

Choose **Audience** on the join screen to vote and react without writing answers. Up to 100 audience seats are separate from the 3–12 player roster; audience members may join during any round, including when all player slots are full. Scan the same QR code and use the same room code. A nickname and reconnect token keep your audience session and locked vote when you refresh. Audience members have no score, mascot selection, writing assignments, private drafts, or prompt submissions.

Each audience member can pick one valid answer or complete finale set per matchup. The audience's unique favorite contributes **one collective ballot**, worth 100 × round and included when deciding the 300 × round winner bonus. Fifty audience picks still count as just one ballot. An audience tie or no audience votes contributes no ballot. Results show the audience pick totals and mark the audience favorite; tallies stay hidden until voting closes. A Crowd Sweep also requires the audience favorite to agree if any audience votes were cast; tied or dissenting audience votes block a sweep. The existing minimum of two eligible player voters still applies.

Voting can end early once every connected eligible player and audience member has voted. Otherwise the normal voting timer resolves missing votes. Disconnected audience members do not hold up early completion, and their submitted votes still count. Audience members can send one Laugh, Gasp, or Groan after each result and at the finale. Pausing blocks votes and reactions for everyone. Restarting keeps audience sessions for the next game.

## Safety Answers

Stuck on a built-in prompt? Tap **Save me · Safety Answer** on your phone. It fills that answer's draft with an original, prompt-specific backup. Edit it if you like, then **Lock it in**. In rounds 1 and 2 you still need to submit the answer yourself; requesting a backup never counts as submitting. Safety Answers score normally and stay anonymous like every other answer.

You get **one Safety Answer per round**, shared across your two assignments. Using, discarding, or editing the draft uses that lifeline. Reconnecting keeps both the backup and the limit. Request retries return the same backup, never reroll it. A new round or game resets the limit. Already submitted answers cannot request a new backup. Pauses and disconnects disable the button.

Every one of the 220 normal prompts has two authored choices. The 40 Triple Trouble prompts each have seven fitting lines, combined into distinct three-line sets; all 12 players can request different sets. Safety drafting in the finale follows the normal draft rule: complete saved sets submit when writing expires or the host skips writing. The button is unavailable for custom group prompts, which stay player-written; those prompts do not consume a lifeline. Everything runs locally without an API or model.

## End-of-game awards

The finale now shows three **Afterparty Awards** on the TV and phones. The TV presents them automatically 12 seconds after the winner celebration. Use **Winner & Scores** and **Afterparty Awards** to switch screens; phone viewers use the same tabs. They add bragging rights, not points:

- **Most Divisive:** most head-to-head results in rounds 1–2 with votes for both answers and a margin of one or less. Both writers receive credit for each qualifying matchup.
- **Comeback Kid:** biggest positive gain in leaderboard rank between the end of round 1 and the final scoreboard. Tied scores use competition ranking: 1, 1, 3.
- **Crowd Favorite:** most ballots earned across all three rounds. Each audience favorite contributes one ballot, just as in normal scoring; raw audience headcounts do not inflate this award.

Tied winners share an award. If nobody qualifies, the card stays unclaimed with a quip. Disconnected players retain earned awards. Stats are accumulated by the server only after voting closes, awards are revealed only at the finale, reconnecting restores them, and restarting clears them. Open **How it’s earned** on a card for its rule. No extra service or account is required.

## Best of the Night recap

Choose **Best of the Night** in the finale to replay the highest-scoring answers from each round. Each card shows the original prompt, submitted answer (all three lines in Triple Trouble), author and mascot, vote total, earned points, and any Crowd Sweep or audience-favorite badge. Points include the bonuses awarded during play. Every answer tied for its round's top score is included, in the order played; zero-point and unvoted answers are excluded.

Use **Previous**, **Next**, or the round buttons on the TV or your phone. Everyone browses independently. The TV still automatically presents Afterparty Awards after the winner celebration; the recap opens when selected. No points are added for replaying an answer. An all-zero game gets an empty recap message. The server records only completed, scored answers, exposes the recap at the finale, restores it on reconnect, and clears it on restart. Private drafts, session tokens, and unused safety answers never enter the recap. Like the rest of the room, the recap is held in memory and clears when the Node process stops.

## Host settings

Open **Host Settings** in the lobby to choose **Quick**, **Classic**, or **Relaxed**, or set the four timers individually. Save before starting. Rounds 1–2 allow 60/90/120/180 seconds for writing and 15/25/40/60 for voting; the finale allows 90/120/180/240 seconds for writing and 30/45/60/90 for voting. Classic preserves the original 90/25/120/45 timings. Reveals and result pacing stay the same, and everyone finishing early still advances the game. Phones show the saved rules in the lobby.

**Player-name roasts** can be **Gentle** (encouragement), **Playful** (the existing friendly jabs), or **Off**. Off removes personalized quips, while Max still gives instructions and general game-show commentary. This is separate from the TV’s Voice On/Mute button. Gentle uses the same optional local Fenrir voice generation and caption fallback; it never calls an external API. The room decides which script can be requested. The prerecorded instructions refer to the on-screen clock so they work with every timer choice.

Settings are server-authoritative and specific to each room. Players and audience members cannot change them. They lock once the game starts, even while paused, and survive reconnecting and restarting for a rematch. Restarting the Node process clears the room and its settings. **Restore defaults** changes the form; click **Save settings** to apply it.

## Host readiness indicators

During writing, the TV shows each player's mascot, name, locked-answer count (0/2, 1/2 or 2/2; one set in the finale), and connection status. Drafts and Safety Answer requests do not count as locked answers. Disconnected players retain their submitted progress, and their row updates when they rejoin.

Head-to-head voting uses **anonymous progress dots and aggregate counts**, plus an offline-player list. Named vote status or “sitting out” labels would reveal the two answer authors, so those are deliberately withheld. The finale can show individual vote status because everyone is an author; it never reveals which set anyone chose. Audience progress is always aggregate, without audience names or vote choices.

Voting totals count connected eligible players and connected audience members, so a voter disconnecting after submitting cannot produce misleading totals such as 3/2 ready. Already submitted votes still count in scoring. If the last pending voter disconnects, voting ends as soon as every connected eligible voter is done; while paused, that check waits until Resume. Offline voters do not need to vote for early completion; disconnected writers still wait for the writing timer unless their answers were already locked. The progress panel is sent only to the authenticated host, appears only during writing/voting, and never includes prompt assignments, drafts, answers, voter choices, or session tokens. Pauses retain progress. If the TV loses connection, the panel marks its information as last known until reconnection.

## Fresh rematches

The same room remembers assigned prompts across rematches, including an interrupted game. Unseen prompts are drawn first; after a category's pool is exhausted, the oldest eligible prompts return. A prompt never repeats within one game. Normal prompts, finales, and approved custom prompts each draw from their own eligible pool; custom text is remembered even if it is deleted and resubmitted. Unused approved custom prompts get priority over previously played ones. The TV lobby shows remaining unseen built-in prompts and finales. Restart keeps this history, players, settings, and custom submissions. Creating a new room or stopping the Node server clears the evening's history. No files or external services store it.

## Save a laugh

At the finale, open **Best of the Night**, select an answer, and tap **Save this laugh**. A preview appears with a **Download card** link. Phones can also touch and hold the preview image to save it. Each PNG contains the revealed prompt, answer (including all three finale lines), player name, votes, points, and earned badges. Long answers expand the card rather than being cut off. Only the selected public recap entry is exported; no room code, private drafts, or session tokens are included. Cards are generated in your browser without uploading anything. Save before restarting the game, which clears the recap.

## TV sound check

Before starting, open **TV Sound Check** below the announcer in the host lobby. **Test announcer** plays the bundled welcome and enables the announcer for the game. **Stop voice** stops the current recording without disabling future announcements. **Test game effect** plays the same short sound used for game transitions. If game effects are muted, use the header's **♪ OFF** button to enable them. Voice and game effects have separate mute controls. Set the Mac's audio output to your TV or speakers and adjust their volume. The check changes no game state, scores, timers, or phone audio.

## Regular answer draft recovery

In rounds 1–2, typing saves a draft immediately on that phone. Refreshing or reconnecting in the same browser restores it, including edits to an already submitted answer. You can keep typing while disconnected, then reconnect and **Lock it in**. Drafts never submit automatically and do not count toward the host's ready total. A locked answer stays in play until you successfully submit an update. Drafts are specific to the assignment, expire after 24 hours, and clear from browser storage on a later visit after expiry. A changed Safety Answer or server submission takes precedence over an outdated saved draft. If browser storage is unavailable, the phone shows that recovery is unavailable. Draft recovery does not transfer an unsent draft to a different phone or browser.

## Tutorial and practice vote

**Everybody in? Let's go** starts a 30-second warm-up with three simple rules and a sample prompt. Players and audience members can each lock one practice vote on their phones; the host watches aggregate progress. Choices and tallies stay private until the 10-second practice results screen. The sample answers have no player authors, so everyone can vote. Practice adds no points, awards, highlights, or prompt-history entries. Round one begins automatically after the results; the host can Skip either screen or Pause to explain. Reconnecting retains a locked practice vote. Rematches start with a fresh practice vote. The host's **Know the rules? Skip warm-up** button in the lobby starts round one directly for an experienced group.

## Full-screen TV display

Click **TV Full Screen** in the host header to fill the display; click **Exit Full Screen** or press Escape to leave. The control follows changes made through the browser. If the browser or embedded preview blocks full screen, a message explains the fallback: use the browser's full-screen menu or **Control–Command–F** on the Mac. The button appears only on the host screen. Switching display mode does not pause or restart the game.

## Reduced motion

Open **Motion Auto / Low** in the header on any screen and choose **Reduce motion** to stop decorative animations, transitions, and confetti. Reactions appear as still icons. **Follow device setting** respects the operating system's reduced-motion preference, including changes made while the page is open. Your selection is saved in that browser and applies independently to the TV and each phone. Timers, staged reveals, voting, and audio keep their normal behavior. Sound has its own controls. If browser storage is blocked, the choice still applies for the current page and the menu explains that it could not be saved.

## Remove abandoned players

The host can open **Manage Players** in the lobby, choose **Remove**, then **Confirm remove**. This clears that player's seat and custom prompt submissions, releases their mascot and nickname, and returns their connected phone to the join screen with an explanation. Their old reconnect token no longer works. They may deliberately join again for a new seat; this is roster cleanup, not a permanent ban. Only the host can remove players, and removal is unavailable once the tutorial or game starts. Removing a seat may put the room below the three-player minimum. Audience seats are separate and are not managed by this control.

## Share the room link

Click **Copy Room Link** below the QR code in the host lobby, then paste it into your group's chat. Guests must still use the same WiFi network. The link opens the join screen with the room code filled in; it contains no host or player session credentials. Changing the WiFi address selector updates both the QR code and copied link. If clipboard access is blocked (common on local HTTP pages), a selectable link appears for manual copying. Copying does not send a message automatically.

## Change the humor mix

The host's lobby **Set the vibe** selector switches between Family, Adult, and Mixed built-in prompts immediately, including before a rematch. Phones display the saved mix. Changes are host-only and lock when the warm-up or game starts. Adult and Mixed may include drinking and suggestive humor. Custom submissions remain available in every mix, so review them for your group. Changing mixes preserves the room's prompt history, players, settings, and approved custom prompts; the fresh-prompt counters update to the selected pool. Restarting keeps the saved mix.

## Announcer variety

Max now has 15 additional bundled recordings for close votes, ties, comebacks, large leads, regular wins, and Crowd Sweeps. The server chooses a result category only after scoring. A close vote is a one-vote head-to-head margin with votes for both answers. A comeback means the winning player was third or lower and climbed at least one leaderboard position; tied scores use competition rank. A large-lead line requires the winner to lead every other player by at least 1,000 points. No-vote, tie, and sweep announcements take priority.

The host browser cycles through each category's lines before recycling, avoids an immediate repeat at the cycle boundary, and keeps its selections in session storage for the room. Refreshing, pausing/resuming, or replaying the same result keeps its selected line. Rematches in the same room retain the decks. A different browser starts fresh; blocked storage falls back to in-memory tracking. Captions match the bundled recording, all result clips fit the seven-second result screen, and playback needs no external voice service. Existing optional local player-name voice generation and public text-roast fallback remain available.

### Practice Party

Create a room on the TV, choose **Add two practice bots** in the lobby, then scan the QR code and join as a player from your phone. Start normally to try the warm-up, all three rounds, voting, announcer, and final scores with one human. Bots are labeled and use bundled, prompt-specific answers; no paid service or API is involved. Practice uses built-in prompts. Pause, reconnection, and saved game recovery work as usual. After restarting to the lobby, choose **Remove bots · Back to real party** before inviting your group. Practice scores reset on restart, just like regular games.

### Guided player setup

Each phone is guided through room code, nickname, and mascot selection. QR codes and shared room links skip the room-code step. After choosing a mascot (or keeping the automatically assigned one), tap **Looking good · I’m ready**. The confirmation screen explains that the controller advances automatically when the host starts. Audience members go straight to their waiting screen. Rules and optional custom prompts are tucked below setup; no player accounts are needed.

### Guided hosting and ready checks

After creating a room, the host chooses Real Party or Practice Party, Family/Adult/Mixed prompts, and Quick/Classic/Relaxed pacing. Each choice saves before the next step. The final step displays the join QR code, roster, and live ready count. Players confirm readiness on their phones; bots are automatically ready. Offline players do not count as ready. The normal start button unlocks when at least three players are all ready; **Start anyway with current players** lets the host proceed with unfinished setup. Changing a mascot clears that player's readiness. Reconnecting preserves readiness; restarting clears human readiness for the next game. **Edit party setup** reopens the guided choices, and Host Settings retains individual timer and roast controls.

### Prompt writing

The bank contains 220 head-to-head setups and 40 three-line finales, split into Family and Adult categories. The latest editorial pass refreshes 56 setups and their matching safety/bot answers. Prompts use short, specific situations with an open punchline: suspicious product features, awkward announcements, invented names, and fill-in-the-blanks. Avoid trivia, required celebrity knowledge, supplied punchlines, and jokes aimed at a real player's identity. Finale setups should support three distinct short answers rather than one answer split into three lines. Keep prompt IDs stable when editing; update the matching entry in `server/safety-bank.json` at the same time. Room history tracks prompt text, so edited prompts can appear as fresh material while active matches retain their saved setup.

### Accessibility controls

Open **Host Settings**, enable **Untimed play**, and save before starting to remove writing, voting, and tutorial deadlines. Reveals and result screens still advance automatically; the host can Pause or Skip. The interface includes a skip link, focus indicators, phase announcements, reduced-motion support, and an option to pause the automatic awards transition. See `ACCESSIBILITY.md` for checks performed and remaining audit work; no ADA/WCAG compliance claim is made.

### Host-paced reveals

Before starting, open **Host Settings**, enable **Host-paced reveals**, and save. Each prompt, answer (or full three-line finale set), and result screen waits for the host. The stage button changes from **Reveal answer/set** to **Open voting**, then **Next** after scoring. Writing/voting keep their normal timers unless Untimed play is also enabled. Automatic pacing is the default. The setting stays with the room on rematches and recovery. Pause/Resume preserves the held screen; stale Next requests cannot skip the following reveal or score a match twice.

### Prompt feedback

After each matchup, players can optionally choose **Loved it** or **Replace it** to rate the prompt rather than the competing answers. A player can change their choice while the result screen remains open; repeat requests overwrite rather than add votes. Bots, audience, and the host screen do not submit ratings. Scores and prompt selection do not change. The host can open **Prompt feedback** on results/finale screens and download a JSON report containing prompt IDs/text, round/category, practice flag, and aggregate counts. It excludes the roster, individual rating records, and reconnect credentials, but custom prompt text itself may contain personal information—review it before sharing. There is no external analytics service or automatic upload. Feedback stays with room recovery checkpoints; **download before restarting**, which clears the report.
