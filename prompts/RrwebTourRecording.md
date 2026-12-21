# rrweb tour recording prompt

Use this prompt to record the requested Smart Madrasa module and its tour steps for the existing [DemoPlayer](../components/tour/DemoPlayer.tsx).

## Inputs

Use the role, module, starting route, ordered tour steps, and expected outcome of each step supplied with the request. Inspect the actual frontend and existing tour definitions to resolve routes, selectors, labels, and required fixtures.

## Record the real application

- Use the installed rrweb recorder/replayer version and automate the actual Smart Madrasa frontend with Playwright. The sibling `smart-madrasa-teacher-demo/capture.mjs` and `workflows.mjs` provide existing capture and interaction examples. Adapt their output to the in-app recording format below.
- Use a fresh demo browser context with fictional records and isolated fixtures. Keep production accounts, real student information, secrets, and session tokens out of the recording. Mask password inputs.
- Use a portrait viewport of 412 × 812 CSS pixels by default, matching the Students tour. Honor a different specified viewport when the workflow requires it.
- Wait for the page, fonts, assets, and required data to load. Start rrweb before the first demonstrated action. Capture the metadata, full DOM snapshot, and subsequent incremental events, including styles, DOM mutations, scroll, mouse movement, clicks, focus, blur, and input values.
- Inline stylesheets with rrweb and keep the assets required for replay available. Wait for visible UI results and settled dialogs or page transitions before ending each chapter.

## Cursor and typing requirements

For every demonstrated action, use these rules.

1. Scroll the actual target into view. Move the mouse smoothly to the visible target, briefly settle the cursor, then click. Record genuine mouse events with the matching node ID and coordinates.
2. Before typing into a textbox, move the cursor to that field, click or focus it, and allow the viewer to see where the input will be entered.
3. Type through real keyboard interactions, one character at a time. Use Playwright's `pressSequentially` with a short delay of approximately 50–90 ms between characters. For existing values, record the actual selection, deletion, or replacement as well.
4. Record focus, every changed input value, and blur when moving to another field. Keep node IDs consistent with their serialized DOM elements. Each typed field should have a visible highlight throughout typing and a brief hold after the last character.
5. Continue to the next action only after the entered value and resulting UI are visible. Enter names, search queries, admission numbers, phone numbers, passwords, and other text fields with the same cursor and typing behavior.

The current DemoPlayer reconstructs these highlights, animates cursor approaches, and expands instant input fills into individual character updates using the recorded focus/input events. Preserve the original rrweb events and timestamps so its playback pacing can work. If an atomic fill is necessary, ensure the field receives focus and its final value is captured. Initialization of prefilled values, checkboxes, radio buttons, selects, and file pickers should retain their normal rrweb events.

## Chapters and subtitles

- Make each requested tour step one named chapter, using the module's existing stable step ID (for example, `students/search`).
- DemoPlayer displays a three-second animated step heading before each chapter. Begin the source recording with the actual starting view and action timings.
- Chapter `start` and `end` values are milliseconds relative to the first event's timestamp in the source recording. Start before the first action of that step and end after its visible result. Keep the chapter boundaries ordered and within the recording.
- Ensure every chapter can be opened directly in DemoPlayer. Include a full snapshot and all earlier events needed to reconstruct its starting state. Use a separate recording for a step if it requires independent initial data.
- Supply short, action-oriented subtitles in English and Malayalam. Subtitle `atMs` values are relative to the original chapter start. Place each instruction immediately before its associated action and include important confirmation/results when useful. Keep subtitles sorted by timestamp and short enough to read comfortably over a portrait recording.
- Keep subtitle definitions in the tour's TypeScript subtitle file, following [studentTourSubtitles.ts](../components/admin/tour/studentTourSubtitles.ts). DemoPlayer handles subtitle display, the subtitle toggle, transcript listing, and playback timing.

## Output

Save the recording as JSON under `public/tour/<role>/<module>.json`, or use the existing step-specific filename where appropriate. Use the exact in-app format expected by DemoPlayer:

```ts
type Recording = {
  viewport: { width: number; height: number };
  chapters: Record<string, { start: number; end: number }>;
  events: eventWithTime[];
};
```

Here `eventWithTime` is the rrweb event type from `@rrweb/types`. Include the complete chronological rrweb event array. Reference each recording URL and chapter ID from the module's tour definition, following [adminTours.ts](../components/admin/tour/adminTours.ts). Existing examples are [students.json](../public/tour/admin/students.json) and [students-edit.json](../public/tour/admin/students-edit.json).

## Verify before finishing

- Open the new recording through the actual in-app DemoPlayer and replay every chapter, including direct navigation to later chapters.
- Confirm the replay shows the real workflow, with cursor movement before clicks and before typing. Check that every typed textbox is highlighted and every character appears in order, including rapid fills and edits to existing values.
- Confirm that the recorded viewport fits the portrait player, instructions appear at the right time, the subtitle toggle and transcript checkbox work, and guided click-along targets are reachable.
- Verify that each step displays its heading for three seconds before the recording plays.
- Verify that playback moves automatically to the next step when a chapter finishes, and that the last chapter stops with replay available.
- Report the saved recording path, chapter IDs, subtitle file, and playback checks.
