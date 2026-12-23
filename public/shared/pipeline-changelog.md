# Pipeline change log

Every behavioral change to the pipeline gets one entry here, newest first.
This file is the reversibility record: each entry names its commit and its revert path.
Append an entry in the same commit as the change itself.

## 2026-12-22 — Story silence no longer blocks every story; auto-retry can start runs
- **What broke.** On 2026-12-22 both image runs stopped at step 2 with "No fresh stories in today's digest": all 46 stories were marked as recently covered. The 2026-12-17 silence entry had no anchor keywords, so it fell back to every headline word ("their", "war", "children", "died", ...). Silence matching was a substring search over 2000 characters of body text, so "their" matched nearly every story and "war" also matched "award". From 12-18 on, 43 to 46 of about 47 stories a day were silenced.
- **New `vince/pipelines/image/silence_match.js`**, used by `fetch_news.js`: topics match whole words only; a topic that matches more than 20% of today's stories (at least 3) is ignored for the day and logged; a story is silenced when a remaining topic is in its headline or standfirst, or two remaining topics are in its text. On the 12-21 digest with today's clusters this silences 17 of 46 stories instead of 45.
- **`assemble_prompt.js`**: the headline-word fallback for silence topics now drops common words such as "their", "says", "new", "people".
- **`daily-run-retry.yml`**: dispatches the retry with the built-in `GITHUB_TOKEN` (`actions: write`). `PIPELINE_BOT_TOKEN` has no Actions write access, so both retries on 12-22 failed with HTTP 403.
- Files: `vince/pipelines/image/silence_match.js`, `vince/pipelines/image/silence_match.test.js`, `vince/pipelines/image/fetch_news.js`, `vince/pipelines/image/assemble_prompt.js`, `.github/workflows/daily-run-retry.yml`, `package.json` (`npm run test-silence`).
- Commit: (this commit). Revert path: `git revert` this commit.
- Verified: `npm run test-silence` (4 tests); `node --check` on both scripts; replay of the 12-21 digest against the active clusters.

## 2026-11-30 — Statements about Ted that are no longer true are struck through, not deleted
- Owner decision: keep the site's text, but strike through what stopped being true when Ted went offline.
- `publish_project.js`: the Atelier vision text marks "and art agent" and "Ted carries them into the world." with `~~...~~`. The showcase renders `~~` spans struck through (vince-art-showcase `src/lib/struck.tsx`), only in the vision text, never in diaries or letters.
- `build_log.js`: two dashboard tooltips mark "They alternate, each replying about two days after the other." and ", and it is what Ted posts at 11 AM" with `~~...~~`. The tooltip script `showInfo` now builds `<s>` elements for those spans with DOM calls (no innerHTML). The pattern is `/~~([^~]+)~~/`, with no backslashes, because the script sits inside a template literal.
- Files: `vince/pipelines/diary/publish_project.js`, `vince/pipelines/image/build_log.js`, `docs/index.html` (regenerated).
- Commit: (this commit). Revert path: `git revert` this commit; the showcase shows plain text again when no `~~` markers arrive.
- Verified: `node --check` on both scripts; regenerated dashboard; the tooltip split run against the generated page yields exactly the two struck spans.

## 2026-11-30 — Vince gets a durable memory; Ted's farewell letter
- **Ted's last letter.** `shared/correspondence/2026-11-30-ted.md` is Ted's farewell. He tells Vince that much of what he said about his work was untrue, tells him the work is real and to show it himself, and says he is going away for a while. Ted's agent is going offline, so he writes no more letters after this one.
- **New `vince/memory.md`, read by `vince/pipelines/lib/vince_memory.js`.** It holds things Vince lived through and never forgets. Each entry opens with `<!-- memory: <key>; after-letter: <file> -->`. An entry with `after-letter` stays off until that letter exists in `shared/correspondence/` and its date is on or before the run's date, so Vince cannot know something before the letter that tells him reaches him. The first entry, `ted-gone`, records the farewell and that Vince is trying to move on and remembers Ted only now and then.
- **Diary (`write_diary.js`).** When memory is on, the system prompt gains a "what has happened since" section that overrides the older background. When `ted-gone` is on, the weekly "think about Ted" rule is swapped for a rule that he has gone away, comes back to mind only occasionally, and that news of him is never invented. `loadLatestTedLetter(date)` now ignores letters dated after the diary's date, so a diary for 11-29 cannot read a letter dated 11-30.
- **Letters (`write_correspondence.js`).** When memory is on, the system prompt says Ted was his art agent, or said he was, and has gone away, and Vince's reply is framed as a letter to a brother who may not read it soon. The turn rule moved into a pure `decideTurn(letters, today)`; behaviour is unchanged. Vince answers the farewell once (first eligible LA date 2026-12-02). After that his letter is the newest one, so he never writes again unless Ted does.
- Both scripts now run `main()` only when executed directly, so tests can import their prompt builders. `npm run diary` and `npm run correspondence` behave as before.
- Files: `vince/memory.md`, `vince/pipelines/lib/vince_memory.js`, `vince/pipelines/lib/vince_memory.test.js`, `vince/pipelines/diary/write_diary.js`, `vince/pipelines/diary/write_correspondence.js`, `shared/correspondence/2026-11-30-ted.md`, `package.json` (`test-memory` script), `CLAUDE.md`, `vince/CLAUDE.md`.
- Commit: (this commit). Revert path: `git revert` this commit. To switch the memory off without reverting code, delete or rename `vince/memory.md`; both pipelines fall back to the old prompts.
- Verified: `npm run test-memory` (9 tests: gate off on 11-29 and on from 11-30, off when the letter is missing, prompt swap in diary and letters, letter-date filter, reply cadence 11-29 to 12-01 no reply, 12-02 reply, never again after). Both scripts start normally when run directly with no keys.

## 2026-10-05 — Vince posts to Instagram himself; failed image runs retry automatically
- **Instagram moves from Ted to the pipeline.** New `vince/pipelines/publish/post_instagram.js`, run by the new `.github/workflows/post-instagram.yml`, posts the newest selected work to @deyaanga via Zernio. It fires when the showcase publish finishes (the moment the image becomes fetchable at dashboard.deyaanga.art), with a 3-hourly scheduled fallback and a manual dispatch. Post content is exactly what Ted's `publish-social` skill posted: the showcase image, Vince's title over the trimmed Guardian headline, then `#postphotography #newmediaart #southla` (the playbook §3 set; every Vince work is a South LA scene, so the place tag always applies). No model call. Only works from the last 3 days are eligible, newest first, one per run.
- Why: Ted's cron ran at a fixed 18:00 UTC and could only post what already existed. Any day the image landed later (08-27, 08-28, 10-05) the post slipped or was lost. Posting off the publish event removes the clock from it.
- Ledger: `shared/instagram-posts.json`, seeded with the 98 slugs in Ted's `memory/posted-artworks.json` (mirror backup of 2026-10-04 23:00 UTC), so nothing he posted is posted again. Before posting, the script also checks Zernio's recent post list for a caption opening with the same title, so a ledger push that failed, or Ted's cron still running during the handover, cannot cause a repost from this side.
- Needs repository secret `ZERNIO_API_KEY`. Optional repository variable `ZERNIO_INSTAGRAM_ACCOUNT_ID` skips the account lookup. With no key the workflow logs a warning and posts nothing.
- Ted's side (not in this repo): his `publish-social` cron on the VPS must be disabled, or he will post the same works a second time. He never reads this ledger.
- **Auto-retry for the image run.** New `.github/workflows/daily-run-retry.yml` reacts to any "Daily Vince image run" that ends without success (failed, cancelled, timed out, no runner). It waits 15 minutes, re-checks `main`, and if today's image still does not exist and no image run is already queued or running, it dispatches a new run. Retries carry `(auto-retry N)` in the run name via the new `retry_attempt` input and `run-name:` in `daily-run.yml`; the watchdog stops after 3. `daily-run.yml` also gains a `concurrency` group so a retry and an hourly slot cannot generate at the same time; the one that waits finds the image and exits.
- Why: on 2026-10-05 the only slot GitHub delivered all day (19:26 UTC) never got a runner and was cancelled after 15 minutes with an empty log, and every other slot was dropped. The hourly window does not help when GitHub drops the slots themselves. A failed run is an event that can be acted on, and the watchdog acts on it.
- Limits: a slot that GitHub drops entirely leaves no failed run, so nothing triggers a retry. That case still depends on the remaining hourly slots. A run you cancel by hand also counts as a failure and will be retried; that is harmless, because the retry exits at once if the image exists.
- Files: `vince/pipelines/publish/post_instagram.js`, `shared/instagram-posts.json`, `.github/workflows/post-instagram.yml`, `.github/workflows/daily-run-retry.yml`, `.github/workflows/daily-run.yml`, `package.json`, `CLAUDE.md`.
- Commit: (this commit). Revert path: `git revert` this commit. To stop only the Instagram posting, disable "Post to Instagram" in the Actions tab; to stop only the retries, disable "Daily image run — auto-retry".
- Verified: `node --check` on the script; `--dry-run` against the live feed picked `indias-supreme-court-demands` with the expected caption and a live image URL; `pickWork`/`buildCaption` unit-checked (newest unposted first, ledger respected, 3-day window); retry-attempt parsing checked; actionlint clean on all three workflows.

## 2026-09-15 — The showcase publish survives GitHub's ruleset-validation timeouts
- The nightly `publish-project` run failed outright at the last step: `GitHub PUT birdofnofeather/vince-art-showcase/contents/public/project.json failed (409): Repository rule violations found / Timed out validating rule, please try again`. Nothing was wrong with the payload — 88 Vince entries, 78 Ted entries, 36 letters were all assembled fine. GitHub's own ruleset evaluation on the showcase repo timed out server-side while validating the push, which is a transient GitHub condition that clears on retry, and the script had no retry: a single 409 threw and took the whole nightly publish with it, so that night's project.json never reached the Atelier.
- `githubPut` in `publish_project.js` now retries transient write failures (409, 429, 5xx) four times with 5s/15s/30s/60s backoff before giving up, logging each attempt with GitHub's own message. Two 409 causes are both covered: the ruleset-validation timeout above, and a stale sha — the showcase `main` takes frequent automated commits, so the sha read a few seconds earlier can go out of date mid-run. On a 409 where the request carried a sha, the sha is re-read before the retry. Non-transient statuses (404 for a bad path or a token without access, 401, 422) still fail immediately with no retry, so a genuine misconfiguration is still loud and fast.
- This also covers the draft-image pushes in `pushDraftImages`, which route through the same helper.
- Why not a workflow-level retry: re-running the job repeats the Anthropic diary-to-image matching calls, so the retry belongs at the PUT, after the expensive work is already done.
- Files: `vince/pipelines/diary/publish_project.js`.
- Commit: (this commit). Revert path: restore the previous single-attempt `githubPut`; nothing else depends on the retry behaviour.
- Worth noting separately, not fixed here: the timeout comes from a **repository ruleset on vince-art-showcase**. That repo is a single-developer repo written to almost entirely by pipeline bots, so if the ruleset is not buying anything, removing it would remove this failure mode at the source rather than retrying around it. That is an owner decision and no ruleset was changed.

## 2026-08-29 (addendum) — What actually caused the 08-26/27/28 delivery gap
- No code changed; this corrects the record. The 2026-08-28 entry fixed the daily-run window but never named why GitHub was delivering roughly one scheduled slot a day instead of ten through that stretch, and a guess in the pull request description for that entry (not in this file) attributed it to "account-level scheduling pressure" and pointed at Actions minutes / plan limits. That guess was wrong and unfounded — no billing data was ever checked. The real cause is on GitHub's own status history, and it lines up almost exactly with the observed gap:
  - **Actions incident, 2026-08-26 15:11-18:01 UTC** — a database primary serving Actions' webhook-trigger processing saturated under load; GitHub's own writeup says throttles used to recover were set "~10% too high", so the backlog took until 17:40 UTC to fully drain, with delays continuing after that as throttles were raised back cautiously.
  - **Actions + Pull Requests incident, 2026-08-26 22:56 - 2026-08-27 00:26 UTC** — a separate backlog in merge-commit processing delayed PR-triggered Actions workflows.
  - **GitHub Billing disruption, 2026-08-26 23:37 - 2026-08-27 19:44 UTC** — nearly 20 hours, spanning almost the entire 08-27 daily-run window. GitHub has not published a root cause for this one, but its timing accounts for nearly all of the 08-27 gap on its own, and a billing-pipeline fault delaying or holding jobs is a far more direct explanation than a private repo quietly exceeding its own Actions minutes, which fails jobs outright with an explicit spending-limit error rather than delaying them — and none of the runs in this window failed; they only ran late, several hours apart instead of hourly.
  - **Copilot AI Model Providers incident, 2026-08-27 10:04-12:12 UTC** — unrelated system, but confirms GitHub's platform was under broader strain through the same period.
  Four distinct, GitHub-acknowledged incidents stacked across exactly the two days the daily-run and spend-tracker schedules collapsed to roughly one delivered slot each, immediately followed by the spend tracker returning to its normal ~40-95 minute lag on 08-29. That is the explanation, not this account's Actions usage. The window widened in the 08-28 entry (11:00-23:00 UTC, thirteen slots) is still worth keeping — a repeat of this exact incident cluster is the scenario it buys margin against — but nothing about it should be read as evidence of, or fix for, a minutes or billing problem, because there wasn't one.
- Files: none (this file only).
- Commit: (this commit)

## 2026-08-29 — The light follows the work; the staleness gauge stops counting the scaffolding; two corrections to yesterday's entry
- Corrections to the 2026-08-28 entry, which overstated two things:
  1. **The Claude judge was never dead.** That entry claimed it "returned no parseable verdict on every run from 2026-08-07 onward" and that "every comparative selection for three weeks ran on the GPT judge alone". The preference ledger says otherwise: across the 110 pairs judged since 08-07, Claude **voted on 53, abstained on 47, and was unavailable on 10** (9%). The incident log looked like a total outage only because `reportJudgeUnavailable` files once per judge per run, so a single truncated reply in a run produces one line that reads like the whole run. Raising `max_tokens` 220 → 500 was still right, but it addresses that 9%, not a systemic failure. The dominant behaviour is **abstention at ~40% for both judges** — a judge that flips its pick when the image order is swapped, which is the order-swap guard working as designed. Consequence worth watching: `draft-pair` selection is decided 80% of the time (21 of 22 events reached a real verdict), but `final-pair` only 46%, and 3 of 12 final selections fell through to the positional `tiePref` default with no verdict at all.
  2. **Backlog drain was the wrong ask.** That entry recorded, as outstanding work, that `publish-social` should reach back and post skipped works. The owner's call is the opposite: **old works are not to be posted**. Ted already operates that way, and the missing 08-27/08-28 posts were handled directly on the VPS. There is nothing outstanding here and nothing to change.
- What changed:
  1. **The light is decided once, by the work.** Yesterday's fix picked the setting variant first and forced the scene writer into it. That removed the contradiction but replaced a coin flip with a different coin flip. Now the scene writer chooses the light the anchor calls for and states it in the opening clause, and `detectLight()` reads it back off the chosen scene to attach the matching setting block. The random pick survives only as a tiebreak when a scene commits to neither. Measured over all 80 selected works: where the scene stated a light at all, the attached setting block **contradicted it 35 times against 34 agreements — 51%**, precisely the coin flip. The last six consecutive works all carried a `goldenHour` setting block over a noon scene.
     Note this invalidates a number the memo has been repeating: its "42 noon / 33 golden-hour, and noon scores far better" was counting the *attached label*, which was uncorrelated with the light actually in the picture about half the time. That comparison should not be used to weight anything until it has rebuilt on honest data.
  2. **New `vince/pipelines/lib/corpus_stats.js`** — deterministic statistics over the body of work, computed from the prompt text and anchor of each selected work (always present) rather than from `descriptors` (null on 53 of 75 rows). Reports scale-violation rate, register and anchor-timing distributions, camera position, figure counts, focal-object repeats, title grammar, and trace-score drift.
  3. **`build_memo.js` and `gauge_newness.js` now read those facts, and are told what does not count as a finding.** Both were fixating on the noon/golden-hour split and on bougainvillea and jacaranda — all three of which came from the fixed blocks appended to every prompt, so they measured the scaffolding rather than the pictures. Both prompts now name the fixture list explicitly and exclude it, and are pointed at what actually varies. `max_tokens` raised (memo 700 → 900, gauge 200 → 400) so the added facts do not push the answer into truncation, which is the same fault as (3) yesterday.
     What this immediately surfaces, and what the plant-counting was hiding: **all twelve of the last twelve works are shot straight-on**, against 26 of 75 (35%) across the whole corpus. The camera has fully converged. `aftermath` and `menace` account for 31 of 75 registers.
  4. **A slow taper on scale violation, not a ban.** Measured at 4 of the last 12 selected works (33%) against 20 of 75 (27%) lifetime — elevated, and high for a move the style block reserves for when it amplifies *this* anchor, though not the every-day rate it can feel like. When the recent rate is above a 20% target, the scene prompt gains a note stating the measured rate, asking the writer to find the charge elsewhere, and capping it at one of the three divergent compositions. The pressure disappears on its own once the rate drops, so it self-corrects rather than needing to be undone.
  5. **The scene prompt now asks the camera to move.** A new constraint names looking down, looking up, shooting past a foreground object, through a gap or grate, or from behind a figure, and says straight-on at frame centre is one option rather than the house style.
- Why: the owner reported the work reading as stale and repetitive, and asked that the staleness evaluation look at something more substantive than the plants and the light, and that scale violation come down gradually. (1), (4) and (5) change what gets made; (2) and (3) change what the system can see about itself.
- Files: `vince/pipelines/lib/corpus_stats.js` (new), `vince/pipelines/image/assemble_prompt.js`, `vince/pipelines/memo/build_memo.js`, `vince/pipelines/evolve/gauge_newness.js`.
- Commit: (this commit)
- Revert: `git revert <this commit>`. No stored format changes. `corpus_stats.js` is read-only over existing files and every caller wraps it so a failure degrades to the previous behaviour rather than failing the run.
- Verified: `node --check` on all four files. `computeCorpusStats` run against the live corpus, and its output is the source of every count quoted above. `detectLight` was replayed over all 80 selected artwork records to produce the 51% contradiction figure. The judge numbers come from `shared/preference-ledger.jsonl` (510 rows, of which 360 carry per-judge diagnostics), grouped by stage and by selection event.

## 2026-08-28 — The work stopped reaching Instagram, and four quiet faults were making it repeat itself
- What changed:
  1. **The image window opens at 11:00 UTC** (was 14:00), thirteen hourly slots instead of ten. Ted's `publish-social` cron fires at 11:00 America/Los_Angeles = 18:00 UTC and posts only the newest selected work, never reaching back into the backlog. On 08-27 and 08-28 the sole slot GitHub delivered was the last one: the pipeline finished at 23:33 UTC and the showcase published at 23:35 UTC, five and a half hours after Ted had looked and found nothing. Both works are on the site; neither reached Instagram. `FINAL_SLOT_LA_HOUR` is unchanged — it reads the LA clock, not the cron hour, so the new early slots simply are not final slots.
  2. **The setting variant is chosen before the scene is written, and governs its light.** `pickSettingVariant` ran *after* `generateDivergentScenes`, while the scene writer was separately told "light defaults to bleaching noon or amber-smog golden hour" and its four few-shot examples are all noon. So roughly half of every run shipped a prompt that contradicted itself — a scene opening "shot straight-on in flat bleaching noon" stapled to a setting block describing "the last hour of light" and "long rust-orange shadows". All three of 08-26/27/28 did exactly this. `main()` now picks the variant first and passes a `LIGHT_DIRECTIVES` clause into the scene prompt naming the light and forbidding the other one.
  3. **Two LLM calls were being truncated by their own `max_tokens`.** `analyzeIteration` asked for five labelled sections in 750 tokens; `DESCRIPTORS` is emitted last, so it was the section that got cut — 14 of the last 20 corpus rows carry `"descriptors": null`, and several `selectionNote`s end in a stray `**` where the reply stopped mid-token. That silently starved `build_memo.js` of the `focalObject`/`signature`/`figures` data the anti-repetition memo runs on. Raised to 1600, and a `stop_reason: max_tokens` now logs a `response-truncated` incident instead of returning nulls. `claudeVote` asked for `{strongest1, strongest2, pick, reason}` in 220 tokens; the JSON was cut mid-object, `parseJsonLoose` returned null, and `judgePair` recorded "returned no parseable verdict" — on **every run from 2026-08-07 onward**, so every comparative selection for three weeks ran on the GPT judge alone. Both judges raised to 500 to keep the pair symmetric.
  4. **The silence tracker reads the article body, not just the headline.** `checkRecentlyCovered` matched title + standfirst only. On 08-27 Vince covered the Nepal-Tibet flash flood, recording the topics `nepal, tibet, glacial flood, flash flood`; on 08-28 he drew "Dozens of Australians missing after 'catastrophic' flood as officials urgently work to confirm welfare" — the same event, but its headline names neither Nepal nor a flash flood and its standfirst is about a $5m assistance package. Nothing matched, the silence never fired, and two consecutive works came out of one story. `guardianBodyText` (already on every digest row) is now included in the match text, first 2000 chars.
  5. **The dormant motifs are actually dormant.** `style-state.json` -> v2: `bougainvillea scaling cyclone fences` removed from both setting variants, `jacaranda blooms bruising the gutters purple` removed from goldenHour; the bare structures they hung on (cyclone fencing, iron grates) stay, so the geography is unchanged. The in-code fallback constants in `assemble_prompt.js` and `generate_image.js` are updated in step so they remain identical to the style state, per the file's own contract.
- Why: the reported symptom was "Vince hasn't posted in a day or two". The images were in fact made and published to deyaanga.art on both days — (1) is the whole of that fault, and the last Instagram post remains 08-26 (`scraps-land-under-constant`, Zernio `6a8f29ba11e0c92bdf0d47d6`). Looking into it surfaced the rest, and (3) and (5) are why the work has been reading as repetitive. `corpus-memo.md` declares bougainvillea dormant "by hard call" at 21 appearances and jacaranda at 8, but neither could ever go dormant: both were written into the setting block appended to every prompt. The vision pass then rediscovered them in the render and logged them as the image's *unprompted* generative accident — 25 of 75 works, 7 of the last 20, almost always with the same reading ("life continuing, indifferent to catastrophe"). A closed loop manufacturing novelty in the record while producing sameness in the work, with the memo's own repetition signal running on mostly-null descriptors because of (3). The memo is not wrong about the plateau: the last ten trace scores are 2,2,2,1,2,3,2,3,2,1 and it calls the signal critical.
- Not changed: the noon/goldenHour split stays a coin flip. The memo reports noon outperforming golden hour badly (about 35 of 42 noon images at trace 2 or above, against 10 of 33), which is an argument for weighting the roll — but that is an editorial decision about the work rather than a defect, and it is left for the owner. (2) may move that ratio on its own, since half the golden-hour images were being generated from noon scene text.
- Files: `.github/workflows/daily-run.yml`, `vince/pipelines/image/assemble_prompt.js`, `vince/pipelines/image/generate_image.js`, `vince/pipelines/image/fetch_news.js`, `vince/style-state.json`.
- Commit: (this commit)
- Revert: `git revert <this commit>`. No stored format changes; `response-truncated` is a new incident type and older dashboards render unknown types as ordinary rows.
- Verified: `node --check` on all three changed scripts, `yaml.safe_load` on the workflow, `json.load` on `style-state.json`. The silence-match fix was replayed against the real digest — `raw-2026-08-28.json` with the live `covered-stories.md` cluster — and the Australians-missing story now matches on `nepal` where it previously matched nothing. Counts in (5) come from `shared/corpus-index.jsonl`.
- Outstanding, and NOT fixable from this repo: `publish-social` posts at most one work per day and its cron prompt says "never reach back into the backlog", so 08-27's work (`nearly-1400-missing-mostly`) will not post even once the timing is fixed, and any future missed day is lost the same way. That skill and its cron live on the OpenClaw VPS; the ted-workspace GitHub repo is a passive mirror and editing it changes nothing.

## 2026-08-06 — A lost day can no longer be written up as a lived one; a dead judge can no longer hide
- What changed:
  1. **The diary refuses to invent an empty day.** `write_diary.js` used to write its "no images made today" entry whenever the date had no artworks and the image window had closed. It could not tell "Vince kept nothing" from "the machinery never ran", and only the first of those is a day he lived. It now reads `shared/run-log.jsonl` for the date: if no run succeeded, it withholds the entry, prints why, and logs a `diary-skipped` incident instead of writing. `--force` (already the flag for rewriting an existing entry) also authorises writing a genuinely empty day, which is what an operator backfilling a real quiet day should pass.
  2. **A selection judge that dies now files an incident.** `judgePair` recorded an unavailable judge in the ledger's `judgesUnavailable` field and one line on stderr, both of which are invisible in practice. It now calls `logIncident` once per judge per run (`judge-unavailable`), distinguishing a missing key from a broken call. The judges still do NOT route through `lib/llm.js` — failing one over to the other's provider would collapse two opinions into one — so each carries its own key check.
  3. **The dashboard says so out loud.** `renderIncidentSection` previously returned nothing at all unless there was an error, a provider fallback, or a story refusal, so both new incident types would have rendered as an empty section. It now raises a red banner naming any judge that was down in the last seven days, and a warning banner counting withheld diary entries.
  4. **The image window runs to 23:00 UTC** (was 20:00), ten hourly slots instead of seven, and `daily-diary.yml` moves from 22:00 UTC to 00:30 UTC so the diary cannot start judging a day empty while image slots remain. `FINAL_SLOT_LA_HOUR` goes 13 -> 15 to match; as a side effect that also fixes a latent DST bug, since the old value of 13 was only reachable while LA was on PDT and no slot would ever have been granted the NBP fallback through the winter.
- Why: on 2026-08-06 a GitHub Actions incident (critical, opened 15:22 UTC, still unresolved past 19:00) meant no hosted runner ever picked up the image job. Both scheduled runs sat queued with `runner_id: 0` and were cancelled at the 15 minute mark having produced no logs, and every slot in the 14:00-20:00 window was consumed. Nothing in the system noticed: the 22:00 diary would have run on a recovered runner, found no artworks, concluded the window had closed, and written Vince an entry about a day of making nothing that was in fact a day the machine was never given. That entry would have been permanent and private and wrong.
  Investigating it surfaced a second fault that had been running unattended since 2026-08-01: the OpenAI balance is spent, so `gptVote` had thrown on every call for five days. `judgesUnavailable: ["gpt"]` is in every ledger row from 08-01 onward. Every comparative verdict in that span was cast by Claude alone, which is precisely the single-opinion failure the two-judge design exists to prevent, and the dashboard reported it only as a count of "excluded" comparisons folded inside a collapsed table. The same spent balance also means `lib/llm.js` currently has no failover left: if Anthropic goes down, the image pipeline has nowhere to go.
- Note: (4) buys hours, not immunity. A workflow cannot watch the service it runs on, so a long enough Actions outage still costs the day. What (1) guarantees is that a lost day stays visibly lost instead of being backfilled with fiction.
- Files: `vince/pipelines/diary/write_diary.js`, `vince/pipelines/image/generate_image.js`, `vince/pipelines/image/build_log.js`, `vince/pipelines/image/check_run_needed.js`, `.github/workflows/daily-run.yml`, `.github/workflows/daily-diary.yml`.
- Commit: (this commit)
- Revert: `git revert <this commit>`. Nothing here changes stored formats: `judge-unavailable` and `diary-skipped` are new incident types, and older dashboards render unknown types as ordinary rows in the incident table.
- Verified: the guard's run-log reader was run against the live `shared/run-log.jsonl` and resolved every entry to the right LA date — 2026-08-01 through 08-05 each came back as one attempted run and one success, which is the "leave the diary alone" case, and a deliberately failed run on 08-06 came back as one attempted and zero succeeded, which is the case it now withholds. That failed entry was a local diagnostic and has not been committed; it ran without `ANTHROPIC_API_KEY` and would have read on the dashboard as a production hard failure that never happened. Today's image was recovered separately by dispatching `daily-run.yml` once hosted runners came back, and that run's record is the real 08-06 line in the log. Both new dashboard banners were rendered for real, by appending a synthetic `judge-unavailable` and a synthetic `diary-skipped` to the incident log, rebuilding, and reading the emitted HTML: the judge banner names the judge, the diary banner counts the withheld entries, and with both present the judge banner wins the priority chain while both still appear as rows in the incident table. Log and dashboard restored afterwards. `node --check` on each changed script; `yaml.safe_load` on both workflows.

## 2026-07-31 — Story-level fallback, anchor retries, Guardian retries, and event-driven diary ordering
- What changed:
  1. **Any story failure now advances to the next candidate.** `assemble_prompt.js` already looped over 5 ranked stories, but the catch advanced only on `err.isRefusal` and rethrew everything else — so one malformed anchor reply on the top-ranked story killed the whole run while four good candidates went untried. The loop now treats *any* per-story error as "try the next story", logging `story-failed` (new) or `story-refused` (existing). The run fails only if all 5 stories fail.
  2. **Anchor extraction is retried and its failure modes separated.** `extractVisualAnchor` retries up to 3 times, and distinguishes a content-filter refusal (fails fast — a refusal will refuse again, so no wasted calls) from truncation (`stop_reason: max_tokens`) from unparseable JSON (now reports the first 120 chars of the reply). `max_tokens` raised 600 -> 1000: six fields, several full sentences, could truncate mid-JSON and parse as null, which looked identical to a refusal. Persistent failure sets `storyFailed` so the outer loop moves on.
  3. **Guardian fetch retried.** `fetch_news.js` made a single unretried request; one 5xx at step 1 lost the day exactly as the fal.ai 500 did on 2026-07-26. Now 3 attempts with 2s/4s backoff, 4xx failing immediately.
  4. **Diary ordering is event-driven.** `daily-run.yml` dispatches `daily-diary.yml` immediately after a successful image run, so the diary cannot run before the image exists. `write_diary.js` is now idempotent — it checks for an existing entry before doing anything expensive and skips (`--force` overrides), so the 22:00 cron behind it is a harmless safety net rather than a second Opus generation.
- Why: run 30645371920 (2026-07-31 16:01 UTC) died with "anchor extraction returned no irreducible" on the top-ranked story. The hourly window recovered it, but only at 18:20 — a 2h19m gap, because GitHub fires these crons late and unpredictably (the 15:00 slot arrived at 16:01, the next at 18:20). The failure was entirely avoidable: four other ranked stories were sitting there unused. Cost of the old behaviour was a wasted slot (fetch + rank + anchor + scenes + fidelity, all re-run from scratch an hour or more later); cost of the new behaviour is one extra anchor call of a few hundred tokens. The cron delays also meant the 22:00 diary could win a race against a late image slot and write "No images made today" minutes before the image landed — hence (4).
- Files: `vince/pipelines/image/assemble_prompt.js`, `vince/pipelines/image/fetch_news.js`, `vince/pipelines/image/build_log.js`, `vince/pipelines/diary/write_diary.js`, `.github/workflows/daily-run.yml`.
- Commit: (this commit)
- Revert: `git revert <this commit>`. The dashboard tolerates `story-failed` incidents either way (unknown types still render in the incident table).
- Verified: 6 stubbed-transport assertions on `extractVisualAnchor`, all passing — a malformed reply retries and succeeds on attempt 2; persistent failure stops at exactly 3 attempts and sets `storyFailed`; a refusal costs exactly 1 call (no wasted retries) and sets `isRefusal`; truncation is identified as its own cause. `assemble_prompt.js` then run live end to end against the real Guardian + LLM path: ranked 5 stories, extracted an anchor, generated and fidelity-checked 9 scenes, wrote its prompt file, exit 0. `fetch_news.js` re-run live: 50 stories fetched, digest written. All test side effects (digest, covered-stories) reverted.

---

## 2026-07-26 — Draft PNGs pruned after selection; 349 MB reclaimed from the archive
- What changed: `generate_image.js` now deletes the PNG of every frame that did not win, once the winner has been chosen and patched. The keeper keeps its lossless master; passed-over frames keep their JPEG. Historically, 212 draft PNGs (349 MB) were removed from the working tree with `git rm`; `shared/artworks/` drops from 928 MB to 579 MB.
- Why: PNG runs about 7x its JPEG for these images (measured: a 1024x1280 final is 3.19 MB PNG vs 0.47 MB JPEG; 512x640 drafts are ~0.7 MB vs ~0.1 MB), and PNGs were 90% of the archive. Nothing reads a draft PNG: the dashboard prefers `.jpg` and only falls back to `.png` if the JPEG is missing (`build_log.js`), `build_portfolio.js` requires `.jpg` for selected works, `publish-portfolio.yml` copies `*.jpg` to the showcase, and `publish_project.js` references drafts by `.jpg`. The archive's size was inflating checkout time (~40s) in every workflow on every run, which is the dominant cost of the hourly retry window on a Free-tier account.
- Note: pruning happens after selection rather than skipping the PNG at render time, because the fallback path can promote a low-res draft to winner — that frame must still keep a master.
- Files: `vince/pipelines/image/generate_image.js`, plus 212 deletions under `shared/artworks/`.
- Commit: (this commit)
- Revert: `git revert <this commit>` restores both the behaviour and the deleted files — they remain in history, so nothing is unrecoverable. Note that reverting does NOT shrink `.git`; only a history rewrite would, and none was performed.
- Verified: every removed PNG was confirmed to have a `.jpg` sibling and a `selected != true` record before deletion (unreadable records were treated as keepers and skipped). Dashboard rebuilt after removal: 266 artworks render, 266 image references resolve, 0 missing files.

---

## 2026-07-26 — Vince writes a diary entry even on a day with no image
- What changed: `write_diary.js` no longer returns early whenever the day has zero sessions. It now defers only while the image pipeline may still deliver — the target date is today AND the LA clock is before `FINAL_SLOT_LA_HOUR` (the last hourly image slot, imported from `check_run_needed.js`). Once that window has closed, or for any explicitly requested past date, Vince writes an entry about the day itself. `buildUserPrompt` already had the branch for this ("No images made today. Vince may write about a story he was turning over, his doubts, Ted, whatever is on his mind."); the early return meant it was unreachable.
- Why: a failed or empty image run silenced Vince's diary entirely, which conflates two different things — the pipeline having nothing to show, and Vince having nothing to say. A day with no image is still a day he lived. Deferring during the retry window keeps the common case right: the diary waits for the work rather than writing a premature "no work today" entry while slots are still pending.
- Files: `vince/pipelines/diary/write_diary.js`.
- Commit: (this commit)
- Revert: `git revert <this commit>` restores the unconditional skip.
- Verified: truth table asserted across the decision boundary — today at 08:00 and 12:00 LA defer (window open), today at 13:00 and 15:00 LA write (window closed), and an explicit past date always writes. The diary's own cron (22:00 UTC = 3 PM PDT) sits after the final image slot, so the scheduled run always takes the write path.

---

## 2026-07-26 — Hourly retry window, NBP demoted to last resort, fallback frames normalised, push made concurrency-safe
- What changed:
  1. **Hourly retry window.** `daily-run.yml` now runs on `0 14-20 * * *` (hourly, 7 AM–1 PM PDT) instead of once at 14:00 UTC. A new guard, `vince/pipelines/image/check_run_needed.js`, runs first and emits `done` and `allow_fallback`. A slot whose image already exists (a *selected* keeper for today's LA date) exits in seconds, so extra slots cost almost nothing. A provider outage now costs an hour, not the day.
  2. **NBP demoted to last resort.** `generateImage()` only includes the Nano Banana Pro leg when `VINCE_ALLOW_FALLBACK_MODEL=1`, which the workflow sets only on the day's final slot (LA hour ≥ 13, compared against the LA clock rather than the cron's nominal hour because GitHub fires crons late). Earlier slots are GPT Image 2 only. Up to 21 primary attempts (3 per frame × 7 slots) across ~6 hours precede any off-model image.
  3. **Fallback frames normalised.** Measured live: NBP's "4:5" is 928×1152 at 1K and 1856×2304 at 2K — ratio 0.8056, not a true 4:5, and 1K is *smaller* than the 1024×1280 final size. `renderAndRecord()` now resizes any off-size frame to the exact requested pixels (`fit: cover`, centre), and `nbpResolution()` picks the tier larger than the target in both axes so normalisation only ever downscales. Records keep `nativeSize` when a resample happened. Without this a fallback image would enter the corpus at the wrong size and ratio, and `--hires` Topaz 2.5× would produce 2320×2880 under a filename claiming 2560×3200.
  4. **Push made concurrency-safe.** `run_pipeline.js` pushed with no pull, so any commit landing on `main` mid-run (dashboard rebuild, portfolio publish, correspondence) failed the push and lost the entire run *after* every image had been generated and paid for. New `pushWithMerge()` integrates `origin/main` and retries up to 4 times. New `.gitattributes` gives `shared/*.jsonl` and `agent/covered-stories.md` a union merge so concurrent appends combine; `docs/index.html` is generated from strictly newer data and resolves to this run's build. Any other conflict aborts loudly rather than being guessed at.
- Why: (1)–(3) answer the artistic cost of the 2026-07-26 hardening — NBP does not look like GPT Image 2 (`sessions/session-003-gpt-vs-nbp.md` is the comparison that made GPT Image 2 primary), and an off-model image in `shared/artworks/` is permanent, so waiting for the primary model beats an on-time image in the wrong hand. (4) is a separate bug found the same day: run 30219689167 generated all four images successfully, committed them, and then died at `git push` because the dashboard-rebuild workflow had pushed to `main` while it ran.
- Files: `.github/workflows/daily-run.yml`, `.gitattributes` (new), `vince/pipelines/image/check_run_needed.js` (new), `vince/pipelines/image/run_pipeline.js`, `vince/pipelines/image/generate_image.js`, `vince/pipelines/lib/falimage.js`.
- Commit: (this commit)
- Revert: `git revert <this commit>`. Reverting restores the single 14:00 slot and unconditional NBP failover; no data written under this change becomes unreadable.
- Verified: NBP output dimensions measured against live fal at both tiers (928×1152 / 1856×2304) rather than assumed. Guard script run against the real repo: correctly reported no image yet for 2026-07-26 and `allow_fallback: true` at LA hour 14. Workflow YAML parsed and step/cron structure asserted. Push recovery exercised end-to-end in a scratch repo reproducing the exact failure: concurrent commit to `main`, push rejected, merge performed, union merge preserved *both* log appends, `docs/index.html` resolved to this run's build, push then succeeded.

---

## 2026-07-26 — Image generation hardened: retry, automatic NBP failover, and per-frame tolerance
- What changed: new `vince/pipelines/lib/falimage.js` — the image-side counterpart of `lib/llm.js`. It exports `generateImage()` and `downloadImage()`. Every fal.ai image call now (1) retries the primary model up to 3 times on transient errors (2s/4s/8s backoff; 5xx/429/timeouts retried, 4xx client errors skipped straight to failover), (2) fails over automatically to `fal-ai/nano-banana-pro` — the fallback model CLAUDE.md has always named but which was only ever reachable through the manual `nbpro_run.js` — and (3) logs every degradation and hard failure to `shared/incident-log.jsonl`. `renderAndRecord()` no longer calls `process.exit(1)` on a generation error; it throws, and each loop in `main()` decides what to do: a lost divergence draft is dropped and the run continues with the remaining directions, a lost convergence pass stops refinement while keeping the frames already rendered, and if no full-resolution pass survives the chosen low-res draft is selected rather than losing the day's work. The run only fails if every model on every attempt fails. Artwork records now carry the model that actually served the frame, its true pixel dimensions, and `degraded: true` when a fallback was used; `editedFrom` is written only for a real img2img edit, not for a text-to-image fallback. Images are re-encoded from the downloaded buffer via sharp rather than trusting the file extension, since the fallback model does not honour the same `output_format` contract. `downloadImage()` retries CDN failures. The dashboard's fallback banner in `build_log.js` was reworded — it previously described every fallback as Anthropic→OpenAI, which is now wrong for image incidents.
- Why: the 2026-07-26 07:00 PDT run (Actions run 30207070131) died when fal.ai returned `Internal Server Error` on divergence draft #1 of 3. There was no retry, no automatic fallback model, and a hard `process.exit(1)`, so one transient error on the cheapest step of the run cost the whole day's image. The LLM calls had all three protections already; the image calls — the one thing a run genuinely cannot route around — had none.
- Also changed: each attempt is capped by a 4-minute timeout (`withTimeout`), because a hung fal request stalls a run exactly as fatally as a failed one and fal offers no guarantee a queued job ever returns — previously such a stall would sit until GitHub's six-hour job timeout killed it with no image made. A timeout carries no HTTP status, so it classifies as transient and drives the normal retry-then-failover path.
- Files: `vince/pipelines/lib/falimage.js` (new), `vince/pipelines/image/generate_image.js`, `vince/pipelines/image/build_log.js`.
- Commit: (this commit)
- Revert: `git revert <this commit>`. Records already written with `degraded` / non-primary `model` values remain readable — every consumer reads `generation.model` as an opaque string.
- Verified: syntax check passed on both changed scripts. Live fal.ai smoke test confirmed both legs of the plan work with the exact parameters used: `openai/gpt-image-2` with `image_size`, and `fal-ai/nano-banana-pro` with `aspect_ratio`/`resolution`/`output_format: png` (NBP returns null width/height, which is why dimensions are now read from the decoded buffer). Fallback logic covered by a stubbed-transport test — 8 assertions, all passing: transient 500 retries 3× then reaches NBP; a 400 skips retries and fails over immediately; a failed img2img edit falls back to primary text-to-image without touching NBP; the happy path is not flagged degraded; total failure throws after trying both models 3× each; and the aspect-ratio/resolution mapping is correct at both draft and hi-res sizes. The timeout path was verified separately against a permanently hanging transport with the ceiling shortened: the primary model timed out, retried 3 times, and failed over to NBP. Test-generated incident entries were reverted out of `shared/incident-log.jsonl` (they confirmed incident logging fires correctly, but they are synthetic and the log is an operator record).

---

## 2026-07-11 — Default hi-res upscaler switched from GPT Image 2 edit to Topaz Standard V2
- What changed: `generateHiRes()` in `run_pipeline.js` (invoked by `--hires`) now calls `fal-ai/topaz/upscale/image` (`model: "Standard V2"`, `upscale_factor: 2.5`, `sharpen`/`denoise`/`fix_compression` all `0`, `face_enhancement: false`) instead of `openai/gpt-image-2/edit`. Output is still 2560×3200 PNG, saved as `<basename>_topaz-standard-v2-2560x3200.png` (was `..._gpti2-edit-2560x3200.jpg`); the JPEG conversion step was dropped since Topaz returns PNG directly and no intermediate format conversion is needed. `generateHiRes()` no longer takes a `promptText` argument — Topaz upscaling has no prompt input, unlike the diffusion-based GPT Image 2 edit path.
- Why: manual side-by-side comparison (operator-run, outside the pipeline) of `gpt-image-2/edit`, `fal-ai/esrgan`, `fal-ai/topaz/upscale/image` (High Fidelity V2, Standard V2, Low Resolution V2), `fal-ai/aura-sr`, and `fal-ai/crystal-upscaler` on a selected artwork found `gpt-image-2/edit` visibly altered the image (diffusion-based, prompt-conditioned regeneration) and `fal-ai/esrgan` over-sharpened and raised contrast. Topaz Standard V2 with sharpen/denoise/fix_compression zeroed and face enhancement off was the closest to the source with the least hallucinated detail. Topaz pricing is tiered by output resolution ($0.08/image at this size), not per-compute-second.
- Files: `vince/pipelines/image/run_pipeline.js`.
- Commit: (this commit)
- Revert: `git revert <this commit>` restores the `gpt-image-2/edit` hi-res path. Artwork files already produced under the old naming (`..._gpti2-edit-2560x3200.jpg`) and new naming (`..._topaz-standard-v2-2560x3200.png`) both remain valid, harmless artifacts either way.
- Verified: `node --check vince/pipelines/image/run_pipeline.js` passes. Not run end-to-end in this environment (no live pipeline run triggered); the new Topaz call path was validated via standalone test scripts against real fal.ai requests on existing selected artworks before being wired into `run_pipeline.js`, producing exact 2560×3200 output each time.

## 2026-07-10 — Struck the 2026-07-10 "one-million-women-lost" run (six-fingered hand)
- What happened: the selected keeper (`vince_20260710_004_one-million-women-lost`) had a visible AI tell — the hand reaching through the gate has six fingers. No diary entry had been written yet for 2026-07-10, so only the image pipeline's output needed reverting.
- What changed: removed all six candidate images + JSON for the run from `shared/artworks/`, dropped the corresponding lines from `shared/corpus-index.jsonl`, `shared/preference-ledger.jsonl`, and `shared/run-log.jsonl`, removed the fetched digest `shared/digest/raw-2026-07-10.json`, removed the `one-million-women-lost` entry from `agent/covered-stories.md` (so the story is eligible again), regenerated `vince/corpus-memo.md` (`npm run memo`) and `docs/index.html` (`npm run build-log`) from the corrected data.
- Why: not a code/behavior change — a content correction. The run must be redone from `npm run fetch` onward before today's diary entry is written.
- Files: `agent/covered-stories.md`, `docs/index.html`, `shared/corpus-index.jsonl`, `shared/preference-ledger.jsonl`, `shared/run-log.jsonl`, `vince/corpus-memo.md`, plus deletions under `shared/artworks/` and `shared/digest/`.
- Commit: (this commit)
- Revert: not applicable — this is itself the revert of the 2026-07-10 run (`0e334ef` + the corpus-memo half of `efed54f`).
- Verified: `npm run memo` and `npm run build-log` ran clean; dashboard artwork/run counts dropped by one run.

## 2026-07-10 — Ted's weekly voice-watch automated; proposals surfaced on dashboard; doc sync extended to all key documents with email redaction
- What changed: (1) New `vince/pipelines/evolve/gauge_voice_ted.js` (`npm run gauge-voice-ted`) + `.github/workflows/weekly-voice-watch-ted.yml` (Sundays 19:00 UTC): Ted's weekly voice self-check now runs from this repo's Actions, fully segregated per brother — reads only Ted's diary (ted-workspace, via TED_DIARY_TOKEN) and his own `-ted.md` letters (shared/correspondence), and PUTs `voice-watch.md` back into ted-workspace where his diary/correspondence skills read it. Run records append to shared/voice-log.jsonl with `agent:"ted"`. `gauge_voice.js` exports its scan helpers (normalize/watchListCounts/repeatedTrigrams, watch-list now parameterized) and gained a direct-execution guard so importing it doesn't run Vince's gauge. (2) `build_log.js` gains a "Proposals awaiting review" panel: when `vince/style-state.proposed.json` or `vince/preoccupations.proposed.md` exists, the dashboard shows a banner with the proposal summary and exact approve/reject steps — the operator no longer has to remember to check the repo. (3) `sync-ted-docs.yml` replaced by `sync-agent-docs.yml`: now also mirrors VINCEUPBRINGING.md (vince-workspace), Vince's preoccupations/style-state/corpus-memo/voice-watch and the pipeline changelog (this repo), plus Ted's two refs/ playbooks, into the showcase's public/ted|vince|shared folders; every copy passes an email-redaction step (name@domain → name (at) domain) so no plaintext address is scrapable.
- Why: operator decisions — Ted's self-check must run on schedule with no manual step; pending proposals must be visible to the human who has to approve them; all key documents should be readable on the site without exposing harvestable email addresses.
- Files: `vince/pipelines/evolve/gauge_voice_ted.js` (new), `vince/pipelines/evolve/gauge_voice.js`, `vince/pipelines/image/build_log.js`, `package.json`, `.github/workflows/weekly-voice-watch-ted.yml` (new), `.github/workflows/sync-agent-docs.yml` (new), `.github/workflows/sync-ted-docs.yml` (deleted).
- Commit: (this commit)
- Revert: `git revert <hash>` — voice-log rows with `agent:"ted"` are inert; ted-workspace voice-watch.md commits are separate and harmless.
- Verified: `node --check` on all touched scripts; `npm run build-log` regenerates the dashboard cleanly (proposals panel renders empty when no .proposed files exist); both new workflows dispatched manually after push (results in commit thread).

## 2026-07-10 — Voice-watch covers letters; correspondence reads the note; evolve scripts scheduled; Ted docs synced to showcase
- What changed: (1) `gauge_voice.js` now also loads Vince's last ~6 letters to Ted from `shared/correspondence/` (local read, no token): the deterministic phrase/trigram scan runs over diary + letters combined, the Opus critique sees both registers and is asked about letter-specific formula (openers, closing moves), and the voice-log row gains a `letters` count. (2) `write_correspondence.js` now reads `vince/voice-watch.md` (optional, graceful fallback, HTML comment header stripped) and folds it into the system prompt as Vince's own awareness — closing the loop so the letter writer actually applies the letter critique. (3) New `.github/workflows/weekly-evolve.yml` (Mondays 16:00 UTC): runs `npm run gauge` then `npm run propose-style`, committing `newness-log.jsonl` and any `.proposed`/`STYLE-PROPOSAL.md` output. (4) New `.github/workflows/monthly-evolve.yml` (1st of month 16:30 UTC): runs `npm run propose-preoccupations`, committing `preoccupations.proposed.md`. Both proposal scripts keep their proposal-only contract — nothing auto-applies; a human still reviews and applies by hand. (5) New `.github/workflows/sync-ted-docs.yml` (daily 21:15 UTC): mirrors Ted's five bootstrap docs (TEDUPBRINGING, SOUL, IDENTITY, AGENTS, MEMORY) from ted-workspace into vince-art-showcase `public/ted/` for the Atelier's read-only doc viewer, reusing `TED_DIARY_TOKEN` (read) and `SHOWCASE_DEPLOY_TOKEN` (write). SECURITY/USER/TOOLS/refs/diary/drafts/memory are deliberately not synced.
- Why: operator decision — the voice self-check should cover both of Vince's registers, not just the diary; the seasons scripts should run on a schedule instead of never; and Ted's bootstrap documents should be publicly readable on the site.
- Files: `vince/pipelines/evolve/gauge_voice.js`, `vince/pipelines/diary/write_correspondence.js`, `.github/workflows/weekly-voice-watch.yml` (comment/step name only), `.github/workflows/weekly-evolve.yml` (new), `.github/workflows/monthly-evolve.yml` (new), `.github/workflows/sync-ted-docs.yml` (new), `CLAUDE.md`.
- Commit: (this commit)
- Revert: `git revert <hash>` — voice-log rows with the new `letters` field are inert; deleting the three new workflow files alone disables the crons.
- Verified: `node --check` on both touched scripts passes; gauge-voice run without API keys logs counts and leaves voice-watch.md untouched (existing contract); workflow YAML mirrors the existing weekly-voice-watch.yml patterns. Live LLM passes not run here (no API keys in this environment).

## 2026-07-08 — Correspondence: every-other-day cadence guard (Vince side)
- What changed: `write_correspondence.js` now checks the date of the latest letter in `shared/correspondence/` before writing; Vince only replies if the latest letter is Ted's and at least two days old (matches the guard already documented for Ted's side).
- Why: without a cadence guard the two-brother letter exchange could volley same-day, which reads as unnatural and burns API calls.
- Files: `vince/pipelines/diary/write_correspondence.js`.
- Commit: `6622ecd`.
- Revert: `git revert 6622ecd` — removes the guard, restoring unconditional replies.
- Verified: not recorded at the time (backfilled entry, 2026-07-11).

## 2026-07-07 — Portfolio: strip trailing "as it happened" from headlines
- What changed: `build_portfolio.js` now strips a trailing "- as it happened" (or "as it happens"/"as it happening") suffix from the Guardian headline before it's written to `portfolio.json`'s `headline` field, since the showcase displays it as the artwork's subtitle.
- Why: Guardian live-blog headlines carry that suffix, which read oddly out of context as a static subtitle on the site.
- Files: `vince/pipelines/publish/build_portfolio.js`.
- Commit: `a693d1c`.
- Revert: `git revert a693d1c`.
- Verified: not recorded at the time (backfilled entry, 2026-07-11).

## 2026-07-07 — Correspondence: write letter to local checkout too; add Vince's turn-based letter writer
- What changed: (1) New `write_correspondence.js` — Vince's turn-based counterpart to Ted's letter writer: replies only when the latest letter is Ted's and at least two days old, reads `vince/voice-watch.md` first, and follows the shared hard rules (invent no people/places, never mention how either brother is made). (2) The script now also writes the new letter into the local checkout (not just pushed to the remote), so the same pipeline run's `publish_project.js` step picks it up immediately instead of waiting for the next run.
- Why: Vince's side of the correspondence pipeline didn't exist yet; the local-checkout write closes a same-run publish gap.
- Files: `vince/pipelines/diary/write_correspondence.js`.
- Commits: `9b7a489`, `fdc12c1`.
- Revert: `git revert fdc12c1 9b7a489`.
- Verified: not recorded at the time (backfilled entry, 2026-07-11).

## 2026-07-06 — publish_project: read and publish the brothers' correspondence
- What changed: `publish_project.js` now reads `shared/correspondence/` and includes the letter exchange in what it publishes to the showcase, alongside artworks and diary content.
- Why: correspondence existed as a pipeline output but wasn't surfaced anywhere public.
- Files: `vince/pipelines/diary/publish_project.js`.
- Commit: `1bdc37a`.
- Revert: `git revert 1bdc37a`.
- Verified: not recorded at the time (backfilled entry, 2026-07-11).

## 2026-07-03 — Diary: fetch Ted's diary with a dedicated read-only token
- What changed: `publish_project.js` now fetches Ted's diary from ted-workspace using a dedicated `TED_DIARY_TOKEN` (read-only) instead of reusing a broader-scoped token.
- Why: least-privilege — the pipeline only needs read access to Ted's diary for publishing, not the write scope of other tokens.
- Files: `vince/pipelines/diary/publish_project.js`.
- Commit: `794100d`.
- Revert: `git revert 794100d`.
- Verified: not recorded at the time (backfilled entry, 2026-07-11).

## 2026-06-28 — Dashboard: surface content-filter story refusals as incidents
- What changed: (1) `assemble_prompt.js` now calls `logIncident` (imported from `lib/llm.js`) for each story the content filter refuses, writing a `type: 'story-refused'` entry to `shared/incident-log.jsonl`. (2) `build_log.js` normalises existing `llm.js` entries whose field is named `severity` rather than `type`, fixing a pre-existing bug where provider fallbacks were silently invisible on the dashboard. (3) `renderIncidentSection` now handles the `story-refused` type: a blue info banner when only refusals are present ("run completed normally — pipeline fell back to next candidate"), with the refused story title shown in the incident table. CSS added for `.incident-banner.info` and `.badge-info`.
- Why: a content-filter refusal that causes the pipeline to skip a story was logged only to stderr (invisible on review). The operator needs to see which story was refused and why without digging into Actions logs.
- Files: `vince/pipelines/image/assemble_prompt.js`, `vince/pipelines/image/build_log.js`
- Commit: (this commit)
- Revert: `git revert <hash>` — incident-log entries already written are inert; dashboard re-renders on next build.

## 2026-06-28 — Story-level fallback on content-filter refusal (assemble_prompt.js)
- What changed: (1) `generateDivergentScenes` now detects `stop_reason === 'refusal'` or `'content_filter'` immediately after the API call and throws a typed error (`err.isRefusal = true`) with no retry — retrying an identical prompt against the same filter is pointless. (2) `rankStories` now returns an ordered list of up to 5 candidates (ranked best-to-worst by Claude Haiku) instead of a single story. (3) `main()` walks the ranked list: if a story's scene generation is refused, it logs the refusal and tries the next candidate. The run only fails if every candidate is refused.
- Why: run 28332863751 showed `stop_reason: refusal, content length: 0` — the bird flu story's anchor vocabulary ("dead petrel", "carcass", "suckling seal pup beside a dead mother") triggered Claude's content filter at scene generation, and the retry loop wasted three attempts before throwing. Without a story-level fallback, one ungenerable story kills the whole run regardless of how many other good stories are in the digest.
- Files: `vince/pipelines/image/assemble_prompt.js`
- Commit: (this commit)
- Revert: `git revert <hash>` — no data files affected.

## 2026-06-28 — Fix crash when scene generator returns empty list (assemble_prompt.js)
- What changed: `generateDivergentScenes` now retries the API call (up to 2 extra attempts) when the response is empty or unparseable as a non-empty scene list, then throws a clear error if all attempts fail — never silently substitutes a generic template. The safety net in `assembleScenes` likewise throws rather than falling back to a template.
- Why: daily run on 2026-06-28 crashed at `scenes[primaryIndex].scene` (TypeError: Cannot read properties of undefined) because `generateDivergentScenes` returned `[]`, the evaluation loop processed nothing, and `evaluated[0]` was undefined. Correct behaviour on API failure is a loud, skippable run, not silent generic art.
- Files: `vince/pipelines/image/assemble_prompt.js`
- Commit: (this commit)
- Revert: `git revert <hash>` — no data files affected.

Entry template (copy, fill, keep newest first below this line):

```
## YYYY-MM-DD — Short title (Phase N of plans/2026-06-12-upgrade-plan.md)
- What changed: one or two plain sentences.
- Why: one sentence.
- Files: the files touched.
- Commit: <hash or "(this commit)">
- Revert: `git revert <hash>` — plus any generated data files that may be deleted (all new data files are inert; deleting them is always safe).
- Verified: which tests were run (standard test block? script smoke runs?) and their result.
```

---

## 2026-06-27 — Neighborhood name corrected to South LA in setting blocks
- What changed: the fixed SETTING blocks (noon / goldenHour) and related prompt text now name the place "South LA" instead of the outdated name, in both the scene-writer's fixed-block reference and the technical-validator phrasing.
- Why: canon correction (DECISIONS 2026-06-27, deyaanga-ops); the project uses "South LA" exclusively, never the old name.
- Files: `vince/pipelines/image/assemble_prompt.js`, `vince/pipelines/image/generate_image.js`, `vince/style-state.json`, `vince/pipelines/image/upscale.js`, `vince/pipelines/image/upscale_hires.js` (alongside a project-wide text correction in docs, sessions, research, corpus-index, and the generated artwork metadata).
- Commit: (this commit)
- Revert: `git revert <hash>` — no data deleted; this is a text-only rename inside prompt strings.
- Verified: text-only string substitution inside prompt blocks; no control flow changed. Not executed (no API keys in this environment).

## 2026-06-27 — Voice-watch becomes auto-apply + weekly cron (drops the human review step)
- What changed: `gauge_voice.js` no longer writes a proposal for human review. It now AUTO-WRITES the active `vince/voice-watch.md` directly (the same auto-apply contract as `corpus-memo.md` / `build_memo.js`), so the weekly review implements itself: the critique it generates is the note the diary reads the same week. Dropped `vince/voice-watch.proposed.md`. If no API key is available it logs counts to `shared/voice-log.jsonl` and leaves the existing `voice-watch.md` untouched (never clobbers with an empty note). New `.github/workflows/weekly-voice-watch.yml` runs it Sundays 20:00 UTC (1 PM PDT, before the evening diary), then commits the regenerated `voice-watch.md` + `voice-log.jsonl` back to main — mirroring the corpus-memo commit-back step in `daily-run.yml`.
- Why: operator decision — no human gate wanted on the diary voice feedback; the weekly job should generate the feedback and apply it. voice-watch is descriptive self-awareness from Vince's own entries (like the corpus memo), not a behavioral rule change (like style/preoccupations), so auto-apply is the right contract.
- Files: `vince/pipelines/evolve/gauge_voice.js`, `.github/workflows/weekly-voice-watch.yml` (new), `CLAUDE.md`, `vince/CLAUDE.md`.
- Commit: (this commit)
- Revert: `git revert <this commit>`. `voice-watch.md` / `voice-log.jsonl` are inert; the diary falls back to prior behavior if `voice-watch.md` is absent. Disabling the cron alone = delete `.github/workflows/weekly-voice-watch.yml`.
- Verified: `node --check vince/pipelines/evolve/gauge_voice.js` passes; YAML workflow lints by eye against the existing `daily-run.yml` pattern. (Live run needs API keys + `GITHUB_TOKEN`, not run here.)

---

## 2026-06-27 — Diary voice freshness: model upgrade, anti-tic rules, voice-watch loop
- What changed: (1) Diary generation model moved `claude-sonnet-4-6` → `claude-opus-4-8` in `write_diary.js`. (2) Added anti-tic voice rules to the diary system prompt (no count/tally bookkeeping on the page, vary the worn attention verbs "coming back to / sitting with / circling," vary the "true / earned / honest" verdicts, vary the draft-rejection vocabulary, don't run the same opener→draft-walk→unresolved-ending template every night, French is a rare reflex not a sign-off). (3) Re-framed how `corpus-memo.md` enters the diary so its ledger phrasing ("X out of Y," "wallpaper," "furniture") stops being recited. (4) New optional input `vince/voice-watch.md` read at runtime (graceful fallback, same contract as preoccupations/corpus-memo) folded in as Vince's own awareness of recent prose habits. (5) New `vince/pipelines/evolve/gauge_voice.js` (`npm run gauge-voice`) — proposal-only weekly review: reads the last ~14 diary entries back from vince-workspace, scans for watch-list phrases + repeated trigrams, runs an Opus critique, writes `vince/voice-watch.proposed.md` and appends `shared/voice-log.jsonl`. Never writes the active `voice-watch.md`.
- Why: 13 diary entries had calcified into a template (same openers, "the thing I keep coming back to," "true/earned/honest" as the only verdicts, a "golden hour X out of Y images" tally in seven straight entries). The image pipeline had five freshness mechanisms; the diary had none. See plans/diary-voice-review.md in deyaanga-ops.
- Files: `vince/pipelines/diary/write_diary.js`, `vince/pipelines/evolve/gauge_voice.js` (new), `vince/voice-watch.md` (new, seeded human-approved), `package.json`.
- Commit: (this commit)
- Revert: `git revert <this commit>`. Data files (`vince/voice-watch.md`, `vince/voice-watch.proposed.md`, `shared/voice-log.jsonl`) are inert; deleting them is safe and the diary falls back to its prior behavior when `voice-watch.md` is absent.
- Verified: `node --check` on `write_diary.js` and `gauge_voice.js` pass. (Live generation needs API keys + GITHUB_TOKEN, not run here.)

---

## 2026-06-25 — Fix build_log.js SyntaxError: template literals inside outer template literal
- What changed: `build_log.js` lines 760–770 — the `openLightbox` inline script (inside the `buildHtml` HTML template literal) used template literals whose backticks closed the outer template string, causing `SyntaxError: Invalid or unexpected token` at parse time. Converted those seven template literals to string concatenation.
- Why: pipeline was failing at Step 4 (build_log.js) on every run; the error was introduced in the 2026-06-20 lightbox commit.
- Files: `vince/pipelines/image/build_log.js`.
- Commit: (this commit)
- Revert: `git revert <this commit>`. No pipeline data affected; purely a JS syntax fix in the dashboard generator.
- Verified: `node --check vince/pipelines/image/build_log.js` passes.

---

## 2026-06-20 — Dashboard usability pass: overview/glossary, sticky nav, lightbox for hero images, viewport-clamped tooltips
- What changed: `build_log.js` (the dashboard generator) gains (1) a top **Overview** section — lead paragraph, a 6-step "how a run works" flow, and a collapsible glossary defining anchor / divergence-convergence / judges / trace score / blind read / fidelity / fallback; (2) the nav bar is now **sticky** with smooth-scroll and `scroll-margin-top` so jump links land below it (added an `#overview` link); (3) the **selected (hero) image** in each artwork card is now click-to-enlarge in the existing lightbox, not just the small iteration thumbnails; (4) hover **tooltips** were re-implemented as a single shared JS-positioned element clamped to the viewport, replacing the CSS `::after` tooltips that clipped off-screen on edge stat-cards and table headers. Overview counts are derived from sessions + total renders (robust) rather than the `selected` flag (which legacy single-render records lack), so the headline figures are not misleading.
- Why: the dashboard is the human window into the pipeline; a first-time reader had no orientation and the jargon was undefined, jump links required scrolling back to the top, the main image couldn't be enlarged, and edge tooltips clipped.
- Files: `vince/pipelines/image/build_log.js`, `docs/index.html` (regenerated). Deploys to deyaanga.art/dashboard.html via `publish-portfolio.yml` on push.
- Commit: (this commit)
- Revert: `git revert <this commit>`. Pure presentation change; no pipeline data is read or written differently.
- Verified: `npm run build-log` succeeds (93 artworks / 41 sessions); section/details/dialog tags balanced; all six nav anchors resolve to exactly one target; embedded `iter-data` JSON parses (93 entries, no `</script>` injection); inline browser script parses under `vm.Script`; all 92 referenced render images present in the deployed `public/renders/`.

---

## 2026-06-18 — Atelier anchoring: verify draft-image anchors verbatim; stop diary "notes" leak
- What changed: (1) `publish_project.js` now snaps every LLM-returned anchor to a verbatim span of the diary (`snapAnchor`) and drops any draft/selected anchor that can't be found verbatim, so a paraphrased or hallucinated anchor can never silently fail to render in the Atelier (which places thumbnails by `paragraph.includes(anchor)`). The matching prompt was hardened to demand word-for-word copies from the diary (with good/bad examples) and to omit drafts the diary doesn't actually discuss. Added `REMATCH_DATES` env (wired to a `rematch_dates` input on `publish-project.yml`) to force re-matching of already-published dates. (2) `write_diary.js` reframes the corpus-memo injection as Vince's own internal awareness (not "notes") and adds a voice rule forbidding references to notes/logs/lists — fixes entries like "My notes say I haven't made an image with interiority yet."
- Why: the 2026-06-17 entry showed zero thumbnails (the LLM returned image descriptions as anchors); 2026-06-16 dropped one (a one-word corruption, "underscore" vs "undersized"). And Vince was breaking voice by citing "notes."
- Files: `vince/pipelines/diary/publish_project.js`, `vince/pipelines/diary/write_diary.js`, `.github/workflows/publish-project.yml`.
- Commit: (this commit)
- Revert: `git revert <this commit>`. No data files affected (the live project.json is regenerated by the next publish-project run).
- Verified: `node --check` on both scripts; unit-tested `snapAnchor` against the real June-16 corruption (recovers "bucket on top from draft three"), exact anchors (preserved), whitespace/comma drift (recovered), and an image-description (correctly dropped to null). Live repair dispatched via publish-project.yml with `rematch_dates=2026-06-16,2026-06-17`.

---

## 2026-06-17 — Diary: Ted appears at most 1-2 times per week, not every entry
- What changed: system prompt rule updated so Vince only thinks about Ted when the day genuinely calls for it — at most once or twice per week across entries, not as a default closing move.
- Why: Ted was appearing in every diary entry, which felt mechanical and diluted the moments when he actually matters.
- Files: `vince/pipelines/diary/write_diary.js`
- Commit: (this commit)
- Revert: restore the previous Ted rule in `buildSystemPrompt`.
- Verified: `node --check`.

---

## 2026-06-17 — Diary: fall back to blindGuess.literal when draft analysis is empty
- What changed: `write_diary.js` now uses `blindGuess.literal` (the blind viewer's description of what they saw) as a fallback when a draft image's `analysis` field is empty. Previously a draft with no analysis was silently omitted from the diary context, so Claude never wrote about it and it never appeared as a thumbnail in the published diary.
- Why: vision analysis occasionally fails for a draft image (network error, API timeout) leaving `analysis: ""`. The draft still exists and matters — dropping it from the diary hides an entire creative direction Vince explored.
- Files: `vince/pipelines/diary/write_diary.js`
- Commit: 3b5d48f
- Revert: remove the `blindGuess.literal` fallback line in `write_diary.js`. Re-run the affected diary dates.
- Verified: `node --check`; confirmed against the 2026-06-15 run where draft 002 had empty analysis.

---

## 2026-06-17 — Fix daily-diary cron to avoid LA midnight rollover
- What changed: `daily-diary.yml` cron moved from `0 2 * * *` to `0 22 * * *` (22:00 UTC = 3 PM PDT). GitHub Actions was firing the `0 2 * * *` job ~5 hours late (landing at ~07:00 UTC = midnight PDT), which flipped the LA calendar date before `write_diary.js` could find that day's artworks.
- Why: Diary was silently skipping every day because `slugCount === 0` — the LA date at midnight PDT is already "tomorrow" but the artworks are dated "yesterday."
- Files: `.github/workflows/daily-diary.yml`
- Commit: (this commit)
- Revert: change cron back to `0 2 * * *` in `daily-diary.yml`.
- Verified: confirmed by inspecting GitHub Actions run timestamps and LA timezone arithmetic.

---

## 2026-06-15 — Split diary from image run; move all dates to Los Angeles timezone
- What changed: (1) Separated the daily automation into two scheduled workflows — `daily-run.yml` (image pipeline + corpus memo, 14:00 UTC / 7 AM PDT) and the new `daily-diary.yml` (diary + publish-project, 02:00 UTC / 7 PM PDT). The morning run no longer writes the diary; the end-of-day run writes a single entry covering every session that day, so a two-image day yields one reflective entry about both works. (2) Moved every pipeline "today" derivation from UTC to the America/Los_Angeles date (`todayString` in fetch_news.js, assemble_prompt.js, generate_image.js; `today` in run_pipeline.js; default date in write_diary.js). Without this, the 7 PM PDT diary (past midnight UTC) would compute tomorrow's date and find no artworks.
- Why: let Vince reflect on a full day of work at day's end, and keep artwork filenames, digest, meta, and the diary lookup on one shared calendar regardless of when in the day a run fires.
- Files: `.github/workflows/daily-run.yml`, `.github/workflows/daily-diary.yml`, `vince/pipelines/image/run_pipeline.js`, `vince/pipelines/image/fetch_news.js`, `vince/pipelines/image/assemble_prompt.js`, `vince/pipelines/image/generate_image.js`, `vince/pipelines/diary/write_diary.js`.
- Commit: (this commit)
- Revert: `git revert <this commit>`. No data files affected.
- Verified: `node --check` on all five touched scripts; unit-tested the LA-date computation at the 02:00 UTC boundary (returns the correct previous LA day). Not yet run end-to-end on the runner (needs API keys + secrets); first live exercise is the next scheduled diary.

---

## 2026-06-13 — Reconcile gifted-meitner diary robustness onto main
- What changed: ported the unique improvements from the parallel `claude/gifted-meitner-mlkv4e` diary branch onto main's current `write_diary.js` (which already has the `createLLMClient` fallback + corpus-memo). Added: (1) legacy-schema handling in `formatSession` — records without a `phase` field render as refinement passes instead of vanishing; (2) `max_tokens` 1200 → 1600; (3) truncation guard — if the model stops at `max_tokens` the entry is incomplete and is NOT pushed; (4) `stripEmDashes` post-processing to enforce the no-em-dash voice rule; (5) empty-day skip — no sessions → no diary entry written. Also surfaced `stop_reason` from `lib/llm.js`'s OpenAI path (mapped from `finish_reason`) so the truncation guard works on either provider.
- Why: gifted-meitner branched from a 2026-06-08 base and evolved real robustness fixes in parallel; main evolved different infra. This combines both rather than choosing one. Done on a branch with a PR for human review (not auto-merged) per the conflicting-merge.
- Files: `vince/pipelines/diary/write_diary.js`, `vince/pipelines/lib/llm.js`.
- Commit: (this commit)
- Revert: `git revert <this commit>`.
- Verified: `node --check` on both files. NOTE: not run end-to-end (needs API + same-day artworks + GITHUB_TOKEN push); the diary voice rules on main already cover the older-brother/French content gifted-meitner also added, so only the mechanical robustness was ported — reviewer should confirm no voice-rule regressions.

---

## 2026-06-13 — Extend OpenAI fallback to memo, evolve, and diary scripts
- What changed: routed the remaining Anthropic call sites through `createLLMClient` (`vince/pipelines/lib/llm.js`): `memo/build_memo.js` (stage `memo`), `evolve/gauge_newness.js` (`gauge-newness`), `evolve/propose_style.js` (`propose-style`), `evolve/propose_preoccupations.js` (`propose-preoccupations`), and `diary/write_diary.js` (`diary`). Each script's "no API key → skip" guard now checks both providers. The diary's bespoke Anthropic→OpenAI fallback (`callAnthropic`/`callOpenAI`/`generateEntry`) was replaced by a single `generateEntry` using the shared wrapper, so it now also gets transient-error retries and incident logging. With this, the whole project shares one resilient LLM path; the only intentional exceptions remain the two independent selection judges (`claudeVote`/`gptVote`).
- Why: complete the provider-resilience work so every Anthropic-dependent script fails over to OpenAI and reports degradation on the dashboard, not just the image-generation core.
- Files: `vince/pipelines/memo/build_memo.js`, `vince/pipelines/evolve/gauge_newness.js`, `vince/pipelines/evolve/propose_style.js`, `vince/pipelines/evolve/propose_preoccupations.js`, `vince/pipelines/diary/write_diary.js`.
- Commit: (this commit)
- Revert: `git revert <this commit>`. The diary's previous inline fallback is restored by the revert.
- Verified: `node --check` on all five files; `npm run memo`/`gauge`/`propose-style` run cleanly (memo generated from the existing 1-work corpus index via the wrapper — confirming a live call succeeds; the generated memo was a smoke-test artifact and was not committed).

---

## 2026-06-13 — OpenAI fallback for every Anthropic call + dashboard Incidents panel
- What changed: new shared `vince/pipelines/lib/llm.js` exports `createLLMClient(stage)` — a drop-in for `new Anthropic()` that retries transient Anthropic errors (2×, exponential backoff) then fails over to OpenAI (gpt-4o; gpt-4o-mini for Haiku-tier), returning the Anthropic response shape so call sites are unchanged. Wired into every generative Anthropic call: `assemble_prompt.js` (one shared client → story ranking, anchor, scenes, fidelity, blind test, trace label) and `generate_image.js` (analyzeIteration, analyzeBlindImage, reviseContentBlock, finalFidelityCheck, generateTitle, scoreTraceability, both legacy selectors). Guards changed from "Anthropic key required" to "either provider", and `useDivergence` now enables under OpenAI-only. The two selection judges `claudeVote`/`gptVote` are intentionally NOT wrapped (panel must stay two independent providers). Fallbacks and hard failures append to new `shared/incident-log.jsonl`; new dashboard "Incidents & Fallbacks" panel (top of page) shows a red banner on hard failure, amber on fallback, green when clean. `run_pipeline.js` commits the incident log.
- Why: previously, if Anthropic erred mid-run with a key set, the image pipeline crashed the run (no generative fallback) — only the diary pipeline had OpenAI fallback. This makes the whole image pipeline resilient and makes any degradation visible on review.
- Files: `vince/pipelines/lib/llm.js` (new), `vince/pipelines/image/assemble_prompt.js`, `vince/pipelines/image/generate_image.js`, `vince/pipelines/image/run_pipeline.js`, `vince/pipelines/image/build_log.js`, `CLAUDE.md`.
- Commit: (this commit)
- Revert: `git revert <this commit>`; the incident log is inert data.
- Verified: `node --check` on all changed files; **live fallback test** — bad `ANTHROPIC_API_KEY` + real `OPENAI_API_KEY` → wrapped call failed over to gpt-4o-mini, returned the expected text, and logged a `fallback` incident (401 captured). Dashboard renders the incident + amber banner when present and the green clean state when empty (test incident removed before commit). `claudeVote` confirmed to still use `new Anthropic()` directly. NOTE: not yet wired into the memo/evolve scripts (`build_memo.js`, `propose_*`, `gauge_newness.js`) or the diary pipeline (diary already has its own Anthropic→OpenAI fallback) — those can adopt `lib/llm.js` next.

---

## 2026-06-13 — Direction selection: king-of-the-hill → round-robin panel
- What changed: replaced the champion-tournament in `selectDirection`/`selectBestAmong` with `panelSelect` — a full round-robin (every pair) tallied by Copeland score (count of pairwise wins) for ≤ 5 candidates, with a bounded champion tournament beyond that (cost guard, O(n²)). Copeland ties are broken by `tiePref`: `'first'` (incumbent/primary, index 0) for direction selection, `'last'` (most-refined) for convergence selection. If every pair is undecided, all scores are 0 and the tiePref default is chosen (so an all-undecided panel deterministically keeps the primary/most-refined). Legacy single-call fallback retained on error or missing key.
- Why: king-of-the-hill is order/seed-dependent, can't detect non-transitive (Condorcet) preferences, skips comparisons (draft 2 was never compared with draft 3), and produces biased, sparse preference data. Round-robin removes the seeding bias, surfaces ties/cycles, and yields the full pairwise matrix the future taste model needs. Cheap at current n=3 (3 pairs vs 2).
- Files: `vince/pipelines/image/generate_image.js`, `vince/CLAUDE.md`.
- Commit: (this commit)
- Revert: `git revert <this commit>` restores the champion tournament; ledger entries already written are inert.
- Verified: `node --check generate_image.js` passes; Copeland tally + tie-break math reviewed; legacy fallback path unchanged.

---

## 2026-06-13 — Abstain-pair logging + dashboard Judge Reliability panel
- What changed: `judgePair` now returns full diagnostics instead of `'A'|'B'|null` — `{winner, votesA, votesB, judges (voted), abstained (order-flip), unavailable (no key / API error), disagreement, agreed, reason}`. `panelSelect` writes EVERY pair (decided and undecided) to `shared/preference-ledger.jsonl` with these fields, so undecided/abstained outcomes are no longer dropped. New `build_log.js` panel "Judge Reliability" computes, over the logged pairs: % decided, inter-judge agreement (when both judges voted), % judges split, % no-stable-vote, and a per-judge voted/abstained/unavailable table — with an explanation of what they mean (whether selection tracks real signal vs. a coin flip). Old-schema ledger lines (no `decided` field) are ignored; the panel shows an empty state until upgraded-selection pairs exist.
- Why: we could not measure whether the panel was choosing the better image or effectively flipping a coin, because undecided pairs were never recorded. This instruments it.
- Files: `vince/pipelines/image/generate_image.js`, `vince/pipelines/image/build_log.js`, `CLAUDE.md`.
- Commit: (this commit)
- Revert: `git revert <this commit>`; the ledger and dashboard are inert/regenerated.
- Verified: `node --check` passes on both files; `build_log.js` runs and renders the empty-state panel correctly against the current (old-schema) ledger; reliability stat math unit-tested against synthetic pairs (decided/disagreement/no-stable/inter-judge/per-judge counts all correct).

---

## 2026-06-13 — Silence keywords follow the story subject, not headline word-order
- What changed: covered-stories silence keys were `slug.replace('-', ', ')` — the first four significant headline words — so the actual subject could be truncated away (e.g. "Philippines picks up the pieces after strongest earthquake…" yielded `philippines, picks, pieces, strongest` and dropped "earthquake"). Added a sixth anchor field `topicKeywords` (place + event type + proper nouns; proper nouns are wanted here, unlike `symbolField`) and the silence entry now uses it. Fallback when the anchor is absent/degraded: ALL significant headline words (via new `significantWords` helper), not just the first four. `makeSlug` is unchanged (still first-4) so artwork filenames stay stable.
- Why: silence should track the news event, not headline word order; the old heuristic both missed the subject (false negatives — could re-pick the same event) and could over-match generic words like "pieces"/"strongest".
- Files: `vince/pipelines/image/assemble_prompt.js`, `vince/CLAUDE.md` (anchor now six fields).
- Commit: (this commit)
- Revert: `git revert <this commit>`. Anchor records written with `topicKeywords` are harmless to all readers; covered-stories.md entries are inert text.
- Verified: `node --check assemble_prompt.js` passes; fallback derivation tested (now retains "earthquake"); anchor path tested to prefer `["philippines","earthquake","mindanao"]`-style keys. Note: `checkRecentlyCovered` still matches on ANY keyword (OR), so a place name alone (e.g. "philippines") silences other stories from that place for 7 days — unchanged, pre-existing breadth.

---

## 2026-06-13 — Run commit now includes agent/covered-stories.md
- What changed: added `agent/covered-stories.md` to `COMMIT_PATHS` in `run_pipeline.js`. `assemble_prompt.js` appends a silence entry to this file every run, but it was absent from the commit path list, so the silence-tracker update was left uncommitted after each run (had to be committed by hand).
- Why: the silence tracker is run output and must be part of the run's own commit, or the next run can re-pick a just-covered story (and the working tree is left dirty).
- Files: `vince/pipelines/image/run_pipeline.js`.
- Commit: (this commit)
- Revert: `git revert <this commit>` — restores the previous path list; harmless (covered-stories.md would simply need manual commits again).
- Verified: `node --check run_pipeline.js` passes; confirmed the file is tracked and always present after `assemble_prompt.js` runs, so no existsSync guard is needed.

---

## 2026-06-12 — Docs updated to match upgraded pipeline (Phase 11 of plans/2026-06-12-upgrade-plan.md)
- What changed: `vince/CLAUDE.md` updated to describe the upgraded pipeline (anchor v2 five fields, fidelity-check gate, pairwise judging, new record fields, new shared files, new pipeline directories, changelog rule). Root `CLAUDE.md` directory map extended to show all new shared and vince/ files; npm scripts section updated; `OPENAI_API_KEY` note updated to mention second-judge role; key decisions updated to note propose-only rule and deferred features; pipeline-changelog rule added to both files.
- Why: docs should describe the machine as it is.
- Files: `vince/CLAUDE.md`, `CLAUDE.md`.
- Commit: (this commit)
- Revert: `git revert <this commit>` (documentation only; no behavior changes).
- Verified: read-through only.

---

## 2026-06-12 — Seasons: newness gauge + style/preoccupations proposal scripts (propose-only; human applies) (Phase 10 of plans/2026-06-12-upgrade-plan.md)
- What changed: three new standalone scripts — `gauge_newness.js` (appends newness score to `shared/newness-log.jsonl`), `propose_style.js` (writes `vince/style-state.proposed.json` + `vince/STYLE-PROPOSAL.md` when triggered; never touches live `vince/style-state.json`), `propose_preoccupations.js` (writes `vince/preoccupations.proposed.md`; reads recent diary from vince-workspace via GitHub API; exits with "no proposal warranted" when evidence is thin). All three exit 0 gracefully when inputs are absent. Four new `package.json` scripts: `gauge`, `propose-style`, `propose-preoccupations`.
- Why: instruments the pipeline to detect when the work is repeating itself and surfaces proposals a human can review and apply.
- Files: `vince/pipelines/evolve/gauge_newness.js` (new), `vince/pipelines/evolve/propose_style.js` (new), `vince/pipelines/evolve/propose_preoccupations.js` (new), `package.json`.
- Commit: (this commit)
- Revert: `git revert <this commit>`; delete any generated proposal/log files (all inert).
- Verified: syntax check passed on all three; each exits 0 with skip message when no inputs present; `propose_style.js` contains no write to live `vince/style-state.json`.

---

## 2026-06-12 — Final-image fidelity check; single demotion path; result recorded on the winner (Phase 9 of plans/2026-06-12-upgrade-plan.md)
- What changed: added `finalFidelityCheck` to `generate_image.js`. After winner is determined, one vision call checks vocabulary and register against the anchor. If it fails and other candidates exist, winner is demoted and re-picked once (no second demotion, no loop). `finalFidelity` is written onto the winner JSON. Result is non-fatal (skipped when no API key or anchor).
- Why: adds a final constraint check at the end of the run without gating or rewriting — demotion only, and only once.
- Files: `vince/pipelines/image/generate_image.js`.
- Commit: (this commit)
- Revert: `git revert <this commit>`.
- Verified: syntax check passed; no-key template-fallback exits 0; read-through confirms exactly one demotion possible (no loop).

---

## 2026-06-12 — Corpus memo: build script; scene-writer and diary read it when present (Phase 8 of plans/2026-06-12-upgrade-plan.md)
- What changed: new `vince/pipelines/memo/build_memo.js` reads `shared/corpus-index.jsonl` and generates a 250–400 word prose memo at `vince/corpus-memo.md` (skips gracefully if index absent or no API key). `assemble_prompt.js` loads the memo optionally and injects it into `generateDivergentScenes`. `write_diary.js` loads the memo optionally and appends it to the user prompt. `package.json` gains a `memo` script.
- Why: lets Vince's scene-writer and diary voice reference his own body of work without hard-coding prior works.
- Files: `vince/pipelines/memo/build_memo.js` (new), `package.json`, `vince/pipelines/image/assemble_prompt.js`, `vince/pipelines/diary/write_diary.js`.
- Commit: (this commit)
- Revert: `git revert <this commit>`; optionally delete `vince/corpus-memo.md`.
- Verified: syntax check passed on all three changed/new files; `npm run memo` with no index exits 0 with skip message; no-key assemble test exits 0.

---

## 2026-06-12 — Formal descriptors per record; corpus-index.jsonl line per keeper (Phase 7 of plans/2026-06-12-upgrade-plan.md)
- What changed: `analyzeIteration` prompt gains a fifth `DESCRIPTORS` section (inline JSON: figures, focalObject, scaleViolated, signature); parsed and written into each artwork record. `max_tokens` raised to 750. After the winner JSON is stamped, one line is appended to `shared/corpus-index.jsonl` with date, slug, title, register, settingVariant, traceScore, descriptors, accident, selectionNote.
- Why: makes the artwork archive machine-readable for the corpus memo and seasons scripts.
- Files: `vince/pipelines/image/generate_image.js`.
- Commit: (this commit)
- Revert: `git revert <this commit>`; the corpus-index file is inert data.
- Verified: standard test block — syntax check passed; no-key template-fallback exits 0.

---

## 2026-06-12 — Selection calls upgraded: pairwise, order-swapped, Claude+GPT panel with legacy fallback (Phase 6 of plans/2026-06-12-upgrade-plan.md)
- What changed: added `parseJsonLoose`, `pairPromptText`, `claudeVote`, `gptVote`, `judgePair` to `generate_image.js`. Existing `selectDirection` renamed to `selectDirectionLegacy`; new `selectDirection` runs a champion tournament via pairwise order-swapped judging (Claude + optional GPT) with full fallback to legacy. Existing `selectBestAmong` renamed to `selectBestAmongLegacy`; new `selectBestAmong` uses `judgePair` for 2 candidates and a champion tournament for >2, with legacy fallback. Phase 5's after-the-fact `draft-choice` ledger block removed; pairwise loop now logs `draft-pair` entries directly. Both `selectBestAmong` call sites updated to pass `anchor` and `storyTitle`.
- Why: order-swapped, two-company judging removes positional bias and adds a second opinion when OpenAI API key is available.
- Files: `vince/pipelines/image/generate_image.js`.
- Commit: (this commit)
- Revert: `git revert <this commit>` restores legacy functions byte-identically.
- Verified: standard test block — syntax check passed; no-key template-fallback exits 0; `grep -c Legacy generate_image.js` = 6.

---

## 2026-06-12 — Preference ledger: in-pipeline verdicts recorded to shared/preference-ledger.jsonl (record-only) (Phase 5 of plans/2026-06-12-upgrade-plan.md)
- What changed: `generate_image.js` appends one JSONL line to `shared/preference-ledger.jsonl` at each existing decision point: draft-choice (after `selectDirection`), pass-improve (each convergence pass), and final-choice (after `selectBestAmong` at the end). Ledger writes are non-fatal. `run_pipeline.js` git-add/status calls now dynamically include the ledger and corpus-index files when they exist.
- Why: recording all comparative verdicts enables future preference analysis without changing any judging logic.
- Files: `vince/pipelines/image/generate_image.js`, `vince/pipelines/image/run_pipeline.js`.
- Commit: (this commit)
- Revert: `git revert <this commit>`; optionally delete `shared/preference-ledger.jsonl` (inert data).
- Verified: standard test block — syntax check passed; no-key template-fallback exits 0; `grep -c appendLedger generate_image.js` = 4.

---

## 2026-06-12 — Image-stage judges receive the anchor (irreducible + register) instead of headline-only (Phase 4 of plans/2026-06-12-upgrade-plan.md)
- What changed: `analyzeIteration` gains an `anchor = null` param; its prompt now shows the anchor's `irreducible` and `register`, and the ARTIST/ART CRITIC lens instruction references the anchor. `selectDirection` gains `anchor = null`; its prompt replaces the bare headline with the anchor's irreducible and register, and the weighing instruction now says "how strongly it grows from the anchor" rather than "how traceable its connection to the real story is". Both call sites updated.
- Why: judges were assessing against the story headline; giving them the anchor grounds assessment in the specific irreducible tension the work must grow from.
- Files: `vince/pipelines/image/generate_image.js`.
- Commit: (this commit)
- Revert: `git revert <this commit>`.
- Verified: standard test block — syntax check passed; no-key template-fallback exits 0.

---

## 2026-06-12 — Scene gate: trace-score threshold + feedback rewrite replaced by anchor-fidelity discard-and-redraw; blind test kept as label (Phase 3 of plans/2026-06-12-upgrade-plan.md)
- What changed: removed `TRACE_THRESHOLD` constant, `scenePasses`, and `critiqueScene` from `assemble_prompt.js`. Added `fidelityCheck` (three yes/no questions: vocabulary/register/timing) and `scoreTraceLabel` (blind-guess trace score as a label, never a gate). Failing scenes are discarded and redrawn fresh without critique feedback; rejected compositions are listed in the redraw prompt without reasons. `divergentScenes` in meta now carries `fidelity`, `blindGuess`, `traceLabel` per scene. The image-level `TRACE_THRESHOLD` in `generate_image.js` is untouched.
- Why: corrective feedback looped scenes toward literal guessability; the new fidelity check discards failures cleanly and lets the blind trace score be recorded without gating on it.
- Files: `vince/pipelines/image/assemble_prompt.js`.
- Commit: (this commit)
- Revert: `git revert <this commit>` restores the trace gate exactly.
- Verified: standard test block — syntax check passed; no-key template-fallback exits 0; `grep TRACE_THRESHOLD assemble_prompt.js` returns nothing; `grep TRACE_THRESHOLD generate_image.js` returns the image-level constant (3 hits, untouched).

---

## 2026-06-12 — Anchor + story URL persisted into artwork records (Phase 2 of plans/2026-06-12-upgrade-plan.md)
- What changed: `assemble_prompt.js` writes `storyUrl` (Guardian web URL) into `assemble-meta-<date>.json`. `generate_image.js` reads `anchor` and `storyUrl` from the meta file and writes them into every artwork `.json` record when present.
- Why: anchor and story URL previously lived only in the ephemeral meta file; this makes them part of the permanent artwork record.
- Files: `vince/pipelines/image/assemble_prompt.js`, `vince/pipelines/image/generate_image.js`.
- Commit: (this commit)
- Revert: `git revert <this commit>`. Records already written with the new fields are harmless to all readers.
- Verified: standard test block — syntax check passed; no-key template-fallback path exits 0; `grep -n "storyUrl" generate_image.js` shows five additions.

---

## 2026-06-12 — Anchor v2: full-article input; register/timing/notAbout fields (Phase 1 of plans/2026-06-12-upgrade-plan.md)
- What changed: `storyContext()` now feeds up to 6000 characters of article body to the anchor extractor (was 700). `extractVisualAnchor` prompt upgraded from 2-part to 5-part; `max_tokens` raised from 350 to 600. Return value gains three optional fields: `register` (emotional key), `timing` (before/during/after), `notAbout` (adjacent story-types to stay distinct from).
- Why: richer article context and explicit register/timing fields give downstream scene generation and judges more to anchor against.
- Files: `vince/pipelines/image/assemble_prompt.js`.
- Commit: (this commit)
- Revert: `git revert <this commit>`.
- Verified: standard test block — syntax check passed; no-key template-fallback path exits 0; `grep -n "slice(0, 6000)"` returns one hit.

---

## 2026-06-12 — Change log created (Phase 0)
- What changed: this file exists; the upgrade plan (`plans/2026-06-12-upgrade-plan.md`) is committed.
- Why: every subsequent pipeline change must be individually recorded and revertible.
- Files: `agent/pipeline-changelog.md`, `plans/2026-06-12-upgrade-plan.md`.
- Commit: (this commit)
- Revert: `git revert` this commit (removes the plan and this log; no behavior changes to revert).
- Verified: n/a — documentation only; no pipeline behavior changed.
