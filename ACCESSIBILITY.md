# Accessibility review — November 28, 2026

Status: partial source and local-browser audit, with fixes. **No claim of complete WCAG conformance or ADA compliance.** The live deployment must be checked separately after publishing.

## Implemented

- A keyboard-accessible skip link targets the current main landmark. Phase, round, matchup, and pause changes move focus to the main content; host/join wizard steps focus their heading. Focus outlines cover links, buttons, inputs, selects, textareas, and disclosure summaries.
- A polite status region announces phase changes and 30/10/5-second warnings without reading every timer tick. Existing input errors and saved-state feedback use alert/status semantics. Voice instructions also have text captions; voice is opt-in and can be stopped.
- The blocking visual pause overlay is now an inline status banner, leaving host Resume and other controls visible and reachable.
- Host Settings includes **Untimed play** for writing, voting, and the tutorial, including the finale. Completed submissions/votes still advance; the host can Skip. Reveals and result screens still advance automatically, so this is not a fully manually paced game. Pause remains available.
- Focusable controls have a 44-pixel minimum height; input font sizing avoids small mobile text. Selected low-contrast text colors and generic button backgrounds were corrected. This does not establish contrast compliance for every component/state.
- Narrow viewport rules reflow lobby/cards/forms and long names. Reduced motion is honored in CSS before JavaScript initializes, with the existing per-device setting retained.
- The automatic winner-to-awards transition has an explicit pause button; existing tabs allow returning to scores.

## Verification performed

- Browser at 320×720: host lobby/settings had no measured horizontal overflow. This is a reflow sample, not a complete 400% zoom audit.
- Keyboard: Enter opens Host Settings, Space toggles Untimed play, Enter saves it. DOM inspection confirmed main focus, a valid skip target, one main landmark, and no visible controls below 44 pixels tall on the sampled entry screen.
- Contrast calculations for selected opaque pairs: body text/panel 9.04:1; generic button text/background 13.31:1; primary button text/yellow 13.07:1; focus cyan/purple 10.97:1; input border/background 3.08:1. Gradients, translucent surfaces, every component, hover states, and disabled states have not all been measured.
- Automated multiplayer suite covers untimed writing/voting, pause/resume, normal early advancement, settings persistence, and ordinary gameplay. Gameplay tests do not establish accessibility.

## Still required

1. Full keyboard-only playthrough for host, player, and audience, including removal, errors, reconnection, finale navigation, and exports; check focus order and obscuration at every stage.
2. Actual VoiceOver/Safari and TalkBack/Chrome playthroughs. Accessibility-tree inspection is not screen-reader testing. Assess overlapping announcer, reaction, and phase live regions and focus changes while typing.
3. 200% text resize, 400% browser zoom, text-spacing overrides, forced colors, landscape phone layouts, and all game stages at narrow widths.
4. Comprehensive automated scanner plus manual contrast/name/role/state checks. No axe/Lighthouse audit was run in this pass.
5. Review automatic reveal/results pacing, all animation/flashing, and applicability of WCAG timing exceptions with an accessibility specialist. Untimed answer/vote stages alone do not resolve every timing requirement.
6. Assess generated recap PNG accessibility and provide an equivalent text export where needed; in-page recap text remains available.
7. Publish a factual accessibility statement and working feedback contact once the operator has a monitored email. Do not claim certification or complete conformance without evidence.

Technical reference: https://www.w3.org/TR/WCAG22/
DOJ guidance: https://www.ada.gov/resources/web-guidance/

## Follow-up: host-paced reveals

Host Settings now also offers **Host-paced reveals**. Enabling it removes automatic deadlines for prompt/answer reveals and results. Combine it with Untimed play to hold writing, voting, reveals, and results until participant completion or host advancement. The finale presentation still has its separately controllable awards transition. The stage Next control stays mounted between answer reveals to preserve keyboard focus. Automatic pacing remains available by leaving the setting off. Automated tests cover all seven matchups, hidden author information, pause/resume, host reconnection, stale requests, scores, and rematch persistence.
