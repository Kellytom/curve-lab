photos-and-astro.md
Both done. http://127.0.0.1:4321/showcase/ — fifteen things the platform does with nothing but text, inline SVG and CSS.
The showcase, and why those fifteen
Research pointed at the same set: the features that remove a library rather than add one — scroll-driven animations, container queries, :has(), the popover API, anchor positioning, view transitions. Every demo is offline: no image, no video, no font file, no third-party script.
 1. :has() — a card styles its own row
 2. Container queries — drag the corner, the component re-lays out by its own width
 3. Subgrid — columns aligned across cards
 4. oklch() + color-mix() — one hue, eight steps
 5. Scroll-driven animation — a bar tied to scroll(), tiles revealed by view(), no listener
 6. <dialog>, popover, <details> — focus trap, top layer and keyboard for free
 7. <progress>, <meter>, <datalist>, <output> — controls you did not build
 8. An HTML fragment from an Astro endpoint — the good 10 % of HTMX, twelve lines, no dependency
 9. A web component drawing an inline SVG ring in shadow DOM
10. Anchor positioning — a tooltip placed by CSS, with a fallback
11. Cross-document view transitions — one line of CSS
Two lessons it cost
- ClientRouter in the body swallowed the entire page — the route returned 200 with an empty <main>. The fix was better than the component: @view-transition { navigation: auto; } does cross-document transitions in CSS alone.
- Every button rendered blank — pico's button colour is white, on the cream background. One line: color: #111.
Tagging moved into Astro
/tag lists albums, /tag/<album> is the grid, /api/tag writes the sidecar. scripts/photo-tagger.ts is retired — one implementation of the sidecar writer, not two.
http://127.0.0.1:4321/showcase/ — no pictures required
http://127.0.0.1:4321/tag/ — tagging, now in the app
app/src/pages/showcase/index.astro — the page

***
***
Tags are in, and they travel with the file.
How "stays with the photo" is done
A sidecar beside the picture:
Grid art/grid-art-0126-2024-01-07.png
Grid art/grid-art-0126-2024-01-07.png.tags.json
Copy the folder, zip it, upload it to a bucket — the tag goes with it. A central database would not.
photo-reduced/tags.jsonl is only an index rebuilt from the sidecars, so the site build reads one file instead of 69,737.
A fixed vocabulary, so tags do not sprawl
photo-reduced/tags.json defines: curve, diagram, art, photo, text, person, window, ornament, reference, reject — each with a line saying what it means. A word outside it is refused unless you pass --force, which stops Art, artwork and art work becoming three tags.
node scripts/photo-tag.ts --list
node scripts/photo-tag.ts --add diagram --album "Grid art"
node scripts/photo-tag.ts --suggest --album "Grid art"     # proposes, writes nothing
node scripts/photo-tag.ts --set art,curve --file "…" --dry-run
First pass: 844 pictures in Grid art tagged diagram.
Two faults it exposed
1. One album page was 5.5 MB of HTML. Now paginated at 240 pictures with previous/next; the largest page is 205 KB, and there are 1,173 pages.
2. A missing thumbnail linked the full file — one page pointed at 3.3 GB of images. A missing thumb is now a grey tile, never a fallback to the original.
On the site
Chips at the top of each album filter the grid by tag; the text filter still works; captions list their tags.
http://127.0.0.1:8081/_site/grid-art-1.html — a tagged album
~/Pictures/photo-reduced/tags.json — the vocabulary
scripts/photo-tag.ts — the tool
Build · DeepSeek V4.1 Flash 1017 · 7m 44s · 31.9 tok/s
so how do i add a tag from an html page?



Honest answer: no — it is a good pipeline mid-flight, not a finished archive. Here is the review I would give someone else's work.
What I would defend
- Plain files and a manifest as the record — 160,328 rows, 137,530 kept, 137,526 distinct paths, 0 kept rows whose file is missing, 137,040 files on disk. The record and the folder agree.
- Dedupe by content, not name: 22,367 duplicate rows resolved to one copy, and every name kept in aliases.jsonl.
- Tags travel with the file, not in a database.
- Decisions backed by numbers: sips 170 KB/327 ms vs sharp 92 KB/123 ms; palette PNG 66 KB vs grey JPEG 111 KB; the two bugs in DeepSeek2's solver found by measurement rather than reading.
- Validation that runs: zod over 160k rows, property tests on the geometry, a parity fixture across two languages.
What I would not sign off
1. The product still has machine names. lunes-0042-2024-12-02.png is a filing label, not a name. naming-plan.csv exists and is unapplied — that is the difference between an archive and a folder.
2. The public tier is behind the archive: derivatives ~14k of 69k, thumbnails ~6k, so pages show grey tiles. Mid-flight is fine; shipping it is not.
3. sips is still in the pipeline after sharp measured 46 % smaller and 2.7× faster, and would remove the macOS dependence in one dependency. Measured, then ignored — that is the worst kind of debt.
4. The publish path has never touched a bucket. Dry run against a local folder only; no restore test. "It should work" is not a proof.
5. 431 failed rows are unexplained, and the manifest carries failed and duplicate rows that inflate a naive count — I tripped over exactly that an hour ago (I reported 15,156 missing files; that number counted statuses that never own a file. It is 0).
6. No CI, and a repo-wide biome check finds 692 errors. The tooling is right; the adoption is partial.
7. Two formats, two qualities: the archive is colour JPEG at ~320 KB, the site is 16-colour palette PNG. Fine as a decision, but the public site is a rendering, not the collection — that must be said on the site itself.
The order I would fix it in
#	job	why first
1	finish derivatives and thumbnails	the site is currently a half-built shop window
2	verify every manifest row opens and its dimensions match	the record has never been checked against the pixels
3	apply the naming plan, keeping the aliases	this is what makes it an archive
4	move the pipeline to sharp, delete sips	ends the macOS lock and shrinks the tier
5	publish to a real bucket, then restore one file	the only proof the deploy works
6	CI: tests + manifest check on every push	cheap, and it stops the drift above
Verdict: keep going. The foundations — plain files, one record, content dedupe, measured choices — are sound and I would not redo them. What is missing is the last mile: names, verification, and proof that it survives leaving this machine.
***
1. Open http://127.0.0.1:8090/
2. Pick an album from the list — one album per page, 120 pictures at a time.
3. Click a picture, then click a tag in the bar at the bottom — or press 1–9.
4. n / p (or ← →) move between pictures, so you can tag a run without the mouse.
5. The tag is written instantly to Grid art/grid-art-0033-2024-01-06.png.tags.json beside the archive copy.
The bar has the ten words from the vocabulary: curve, diagram, art, photo, text, person, window, ornament, reference, reject — hover for the meaning of each.
Two doors, by job
job	tool
bulk, by pattern	node scripts/photo-tag.ts --add diagram --album "Grid art"
judging one picture at a time	the page
the record	the sidecar, either way
The static site at 8081 shows the tags at its next build: node scripts/photo-site.ts.
Two faults it exposed, fixed
- The first version rendered 137,000 figures and read 137,000 sidecars to draw one page — it timed out. Now one album per page, from one index read.
- The album page was 200,000 pixels tall before pagination at 120.
http://127.0.0.1:8090/ — the tagging page
~/Pictures/photo-reduced/tags.json — the vocabulary
scripts/photo-tagger.ts — the server
Build · DeepSeek V4.1 Flash 1017 · 4m 23s · 40.0 tok/s
we are in astro
