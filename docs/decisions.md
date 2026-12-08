# Decisions

Non-trivial choices made without Kev in the room. Newest at the bottom.
Evidence tags: VERIFIED = ran it and saw the output · REPORTED = someone said so · INFERRED = reasoned.

### DEC-2026-10-19-01: One audience axis for Services and the reel
Context: Services said "For Brands / For Private Clients", the reel filtered "Brands / Short films" — two logics for one offer. Kev's own framing: animations for brands, communities, or private people with a story.
Options: keep format filter (brand/short) · audience filter (brand/community/private) · both axes.
Decision: audience axis everywhere. `work.json` `kind` ∈ brand|community|private; the audience strip under the Services headline deep-links into `#work` pre-filtered. Unknown kinds fall back to `private`.
Evidence: VERIFIED — filters return 2/2/3 tiles for brand/community/private; audience click sets chip "Communities" (browser probe, 1280px).
Revert: this commit.

### DEC-2026-10-19-02: Services collapse to four cards, Storytelling is the headline
Context: Kev listed Copywriting, AI animations, Storytelling, Copy+Animation incl. UGC, Marketing, Web3 consulting — six overlapping items, "too much text". Automations was not on the list; Kev then asked for "web3 aka automation consulting".
Options: six cards · four cards with Storytelling as a card · four cards with Storytelling as the headline.
Decision: I Copywriting · II AI Animation · III Content & Marketing · IV Web3 & Automation Consulting; one-sentence lede + three bullets each; headline "One story, three crafts."; audience strip "For brands · communities · people with a story to tell". Brief-modal topics keep their keys, labels renamed (Automation, Web3 & Finance).
Evidence: VERIFIED — 4 `.service` cards × 3 bullets, EN/DE/RU titles render (browser probe).
Revert: this commit.

### DEC-2026-10-19-03: Videos stay in Git, transcoded; R2 later by URL swap
Context: Masters were 65–524 MB (GitHub hard limit 100 MB/file). Kev: "egal ob git oder cloudflare". R2 needs his Cloudflare account + token, which I cannot create.
Options: R2 now (blocked on account) · Git with masters (impossible) · Git with web transcodes.
Decision: h264 1080p-max, CRF 25 (CRF 28 for the two longest), AAC 128k, faststart → 11–47 MB each, 120 MB added. Moving to R2 later only changes `src` in `work.json`.
Evidence: VERIFIED — `ls -la videos`: toad-01 26.8 MB, toad-02 11.5, toad-03 15.7, toad-04 22.7, psyopanime 50.2.
Revert: delete the five files + entries; masters remain at `D:\KI\Outputs\Toad\…` and `D:\psyop_really_fin.mp4`.

### DEC-2026-10-19-04: TOAD clip ↔ post mapping, story order, series cover
Context: Four unnamed master files, four X posts; which is which was not stated.
Options: trust file mtimes · match by duration/resolution against the posts' media.
Decision: matched by duration+resolution via api.fxtwitter.com: post 1 = 70.9 s 2400×1792 = "toad x pump"; post 2 = 17.8 s = "candle golem"; post 3 ("Part 1/3") = 31.1 s = "pepe x candle"; post 4 ("Part 2/3") = 50.7 s = "toad candle sea". Series opens at part one; same-day clips sort by id; the series tile wears part one's poster; `ongoing: true` because posts 3/4 are labelled 1/3 and 2/3. Correction, same day (REPORTED by Kev): the story is finished — `ongoing` removed, title back to "told in four parts", body no longer promises a final part.
Evidence: VERIFIED — ffmpeg durations vs fxtwitter `media.videos[].duration`, all four within 0.05 s.
Revert: edit `work.json`.

### DEC-2026-10-19-05: Section rail — coined words, vertical, ≥1180px only
Context: Kev asked for a left-edge orientation aid "with one intriguing, curiously familiar Eigenwort" per stop, and "very responsive".
Options: horizontal labels (overlap content below ~1500px) · vertical words for every stop (≈800px tall, exceeds laptop viewports) · dots with the active word unfolding vertically, others on hover.
Decision: the third. Words: Firstlight · Storycraft · Proofreel · Heartwiring · Afterwords · Framesmithy · Chainworks · Openline — brand vocabulary, same in EN/DE/RU; the translated section name sits beside the word. Hidden below 1180px (gutter < 44px); the mobile dropdown covers orientation there. Scrollspy computes inline on scroll (no rAF). Correction, same day: the earlier claim that this "works in throttled tabs" was wrong — scroll events are dispatched in the same rendering step as rAF callbacks, so a hidden tab fires neither (HTML spec "update the rendering"; reproduced in the hidden Browser pane). Inline stays because eight rect reads need no coalescing, not because of hidden tabs.
Evidence: VERIFIED — rail 25×325px at left 14px on 1280×800, content starts at 51px (no overlap); 8 stops; active word/name update on scroll.
Revert: remove `SectionRail` + `.srail*` CSS + `rail.*` i18n keys (`.rail*` is the Builder's key/value list — leave it).

### DEC-2026-10-19-06: Hero role reads "Storyteller · Animator · Copywriter"
Context: Kev: "Storyteller - animator - copywriter lassen glaube ich." Read as adopt the new triple (he named the new one, not the old).
Options: keep "Director · Copywriter · Builder" · adopt the new triple.
Decision: adopt; applied to `hero.portraitRole`, the unused `hero.eyebrow`, `footer.role`, and the page `<title>` ("Kev — Storyteller & Animator").
Evidence: INFERRED from the message wording. One-line revert if he meant the old one.
Revert: restore the four strings in `i18n.jsx` + `index.html`.

### DEC-2026-10-19-07: Review-pass fixes (4-lens workflow, 25 findings, 11 real)
Context: Adversarial review of deb965b surfaced 14 surviving findings (3 duplicates).
Decision: fixed in one commit — headline "One story, four crafts." (grid has four cards); `work.json?v=2` via `REEL_MANIFEST_V` (was never bumped, cached manifests would hide new pieces); lightbox caption moved to the top-left so it never covers the native control bar (with the link row it overlapped by 42px at 1280×800); rail labels are now an overlay centred on their dot with an ink backdrop, one at a time, so dots never move under the pointer (they moved up to 47px) and the full-bleed marquee no longer scrolls through the letters; $TOAD series title open-ended ("chapter by chapter") since `ongoing` (reverted the same day, see DEC-04 correction); the four clip titles localised; DE PsyopAnime body "im Stil des Kanals"; DE service strings back to the file's no-anglicism rule.
Not changed (refuted or taste): `linkLabel` always "View on X" (every current link is an X post); listeners registered below 1180px (cost is eight rect reads); RU "Проекты" for Building; "Аниматор" ambiguity.
Evidence: VERIFIED — see the workflow journal wf_508e139b-34a; post-fix browser probe recorded in the commit message.
Revert: this commit.

### DEC-2026-12-08-01: AI UGC and gameplay footage live in card III, still four crafts
Context: Kev now sells AI UGC for brands and realistic footage of the currently viral game for engagement. Services had four cards; Kev asked for less text in October.
Options: a fifth card "AI UGC" · fold it into card II (AI Animation) · turn card III (Content & Marketing) into "AI UGC & Marketing".
Decision: card III becomes "AI UGC & Marketing" — lede "Content that looks filmed — no shoot, no cast, no set."; bullets: AI UGC for brands · realistic gameplay footage for engagement · campaigns and running content. Card II's "UGC-style spots" bullet becomes "Image films and campaign animations for brands" so UGC sits in one place. Dropped: "Personal brand and founder presence" (merged away, three-bullet cap). Headline stays "One story, four crafts."
Evidence: VERIFIED — browser probe after the change, see the commit message.
Revert: this commit.

### DEC-2026-12-08-02: Two AI UGC pieces, shown with their 3D blockout
Context: Kev supplied two split-screen files (2160×1920: final film left, 3D blockout right): "ai UGC.mp4" (day cream, mtime 2026-12-04) and "x timeline obsessed.mp4" (night light, mtime 2026-12-06).
Options: crop to the final half only · keep the split-screen.
Decision: keep the split-screen — final + blockout shows directed shots, not prompts; aspect 9/8 (span 4 → 6 when two share a row). kind brand. Dates from file mtimes (INFERRED as release dates). Transcoded h264 CRF 25, 1920 wide, faststart: 6.9 MB and 6.1 MB. Posters at 6.5 s (cream in hand) and 20.6 s (hand pulling the night light from the socket).
Correction, same session: I first read the second clip as gameplay footage (first-person hallway); the frame at 20.6 s shows a hand pulling a plug-in night light from the socket, so it is a product UGC ad. No gameplay example exists yet; the gameplay offer lives only in the services copy.
Evidence: VERIFIED — ffmpeg probe (17.05 s and 24.47 s, 2160x1920); frame contact sheets inspected.
Revert: this commit; masters stay in C:\Users\ari76\Downloads.

### DEC-2026-12-08-03: Three crafts — Creative Strategy absorbs Copywriting and AI UGC & Marketing
Context: Kev (REPORTED, his instruction): "Creative Strategy" = Copywriting + AI UGC + Marketing as one section, then AI Animation, then Web3 & Automation & Consulting.
Options (mine, for the wording only): keep three bullets per card · let Creative Strategy carry four.
Decision: Creative Strategy gets four bullets (copy · AI UGC · gameplay footage · campaigns with scripts and voice direction) and keeps the copy-portfolio link; AI Animation unchanged; card III titled "Web3, Automation & Consulting" with the old card IV lede and bullets. Headline "One story, three crafts." Grid: three across, one column below 900px. Bullet count now comes from the dictionary (a missing key is dropped, not rendered). Supersedes the card layout of DEC-2026-10-19-02 and DEC-2026-12-08-01.
Evidence: VERIFIED — browser probe in the commit message.
Revert: this commit.

### DEC-2026-12-08-04: Section rail reads horizontally; audience strip centred
Context: Kev: the vertical rail text "kann man gar nicht lesen", and the gap between the audience strip and the cards looks weird; he asked for the strip centred vertically between headline and cards.
Options (rail): vertical text larger · chapter readout in the nav · floating pill bottom-left · horizontal labels beside the dots.
Decision: horizontal labels beside the dots ("PROOFREEL  Work", mono 11px gold + body 12.5px). The margin decides how much shows: 1180–1679px only dots fit, so the active label shows for 2.4 s on every section change and on hover/focus (overlay with ink pill, dots never move); from 1680px all eight words stay visible as a table of contents, active one gold with its name. Strip: rules as wide as the card column, 48px above and 48px below.
Evidence: VERIFIED — 1340px: gap 48/48, strip 56–1269 = cards 56–1269, label fades after flash, hover shows it; 1760px: 8 labels visible, widest ends at 196px, content starts at 276px; 375px: rail hidden, gap 48/48, no overflow.
Revert: this commit.
Correction, same day (REPORTED, Kev): "das zweite Wort kann weg" — the plain section name is removed from the visible label; only the coined word shows. The name stays in each link's aria-label.

### DEC-2026-12-08-05: Rail words always visible; the gutter makes room
Context: Kev: "ich mochte schon, dass ich alle texte links an der seite sehe, aktuell ist das nur bei hoverover der fall". Below ~1530px the content column starts at the 51–61px gutter, under the ~125px wide rail.
Options: overlay the words on the content (covers text) · asymmetric left padding (the gutter variable is symmetric, dozens of rules use it) · widen --gutter just enough from the rail breakpoint up · keep hover-only.
Decision: from 1280px all eight words show, always. :root sets --gutter to max(default, 168px − centred-column margin), so content starts ≥160px from the left at every width; from ~1530px nothing changes because the centred column already clears the rail. Rail breakpoint moves from 1180 to 1280px (at 1180 the column would shrink to 852px). Flash state and hover overlay removed. The full-bleed logo marquee fades out before the rail column.
Evidence: VERIFIED — words end / content starts: 1280px 123/168, 1340px 124/160, 1536px 126/162 (gutter unchanged 61.44px); 1200px no rail, gutter 48px; 1280px no element overflows the viewport, nav gaps 57px; a word's centre hits its section link.
Revert: this commit.

### DEC-2026-12-08-06: Subheadline without the triple "need"; role line
Context: Kev: "need is redundant", and the role should read "Creative Strategist - Animator - Storyteller".
Options (subheadline): drop the verb ("Attention for brands, a legend for communities…") · gapping ("…communities a legend, and families a memory kept") · vary the verb.
Decision: vary the verb, same shape as the line he approved — "For brands that need attention, communities that want a legend, and families with a memory to keep." DE/RU alike. Role applied to hero.portraitRole, hero.eyebrow, footer.role and the page title ("Kev — Creative Strategist & Animator").
Evidence: VERIFIED — hero and footer render the new strings in EN/DE/RU (browser probe at 1200px).
Revert: this commit.

