# STRAND mobile website audit

26 November 2026 · Working tree at `4ed886a` · Local production builds · Mobile quality **68/100**

STRAND helps a first-time visitor compare haircuts, prices and barbers, then book through EasyWeek or request an appointment through the site's own form. The audit models one shopper on a touch device, including a cold visit over a slow connection and a failed availability request.

**Release decision.** Keep the scissors, portal and mirror corridor. First make booking reachable on short screens, stop offering unverified appointment times after a failed first load, and take the 3D startup cost off the critical path. These have stronger evidence and greater booking impact than a visual redesign. No Critical failure was demonstrated. The external route reached the final booking screen and the configured form reached a receipt against a local fixture.

## What was tested

- Built the current uncommitted checkout with Vite into temporary directories. The default production build had no booking endpoint and opened EasyWeek. A second production build used an isolated loopback endpoint with controlled availability, conflict, server-error and success responses. The development server enables the form even without an endpoint, so its behavior alone would have given the wrong picture of the production journey. See `src/lib/booking.js:5–16` and `.github/workflows/pages.yml:23–32`.
- Used the installed Playwright Core 1.66 alpha, Chrome 158.0.8127.88, Playwright WebKit 27.2 on Windows, Chrome DevTools Protocol performance, network and input domains, and installed Lighthouse 12.8.2. Used fresh mobile-layout contexts with touch and DPR 2 for the viewport tests. Browser engines ran on the host with its GPU, display timing and OS. Device names cannot be inferred from viewport width.
- Tested eight portrait sizes, then rotated each existing page to the swapped width and height in both engines. Measured root width, hero dimensions, booking-button center hit tests, heading/summary internal overflow and runtime errors. Deeper interaction tests used 390 × 844 and 320 × 568. Checked configured form width at all eight portrait widths. Used a separate fresh reduced-motion context and changed the preference in an existing tab.
- Inspected the React entry, section order, navigation and modal focus, shared controls, CSS, motion geometry, renderer selection, booking states and fields, pricing, availability, Apps Script submission guard, assets, build and deployment configuration. All 25 existing Node tests passed. They exercise motion arithmetic and booking logic. The browser checks below cover additional behavior.
- Visual evidence is linked beside the relevant finding. Measurements refer to the local release bundles. Network conditions, live staff availability, deployment variables and third-party content can differ on the public site.

## Viewport and orientation results

The hero booking link is 48 CSS px tall in every phone row. “Hit” means a point at its center resolved to the actual link or a descendant after startup. The two engines agreed on the geometry below. All 32 states had zero document-level horizontal overflow. The sampled headings and service summaries showed no internal width overflow. The team, amenities and profile rows deliberately scroll sideways.

| Portrait | Hero height | Portrait CTA top / hit | Rotated | Rotated CTA vertical interval | Rotated result |
|---|---:|---|---|---:|---|
| 320 × 568 | 599 | 451 / yes | 568 × 320 | 345–393 | Entirely below fold |
| 360 × 740 | 740 | 592 / yes | 740 × 360 | 376–424 | Entirely below fold |
| 375 × 667 | 667 | 519 / yes | 667 × 375 | 439–487 | Entirely below fold |
| 390 × 844 | 844 | 696 / yes | 844 × 390 | 379–427 | 11 px visible, center misses |
| 393 × 852 | 852 | 704 / yes | 852 × 393 | 380–428 | 13 px visible, center misses |
| 414 × 896 | 896 | 748 / yes | 896 × 414 | 382–430 | Center hits, bottom clipped |
| 430 × 932 | 932 | 784 / yes | 932 × 430 | 384–432 | Center hits, bottom clipped |
| 768 × 1024 | 1024 | 936 / yes | 1024 × 768 | 574–640 | Full target, desktop breakpoint |

At 390 × 844 the page measured 10,692 CSS px, about 12.7 screens. Individual section boxes were Hero 1,815, About 1,100, Services 1,570, Team 723, Works 2,376, Reviews 617, external Booking 550 and Contacts 1,006 px. The hero and About overlap during the cut, so their heights are not additive scroll distances. At 768 px the profile gains two columns and Team becomes a three-column grid, while navigation stays mobile until 1,024 px.

## Booking and interaction evidence

| Journey | Observed behavior |
|---|---|
| First visit to a price | A correctly labelled menu opens. Shift+Tab from Close wrapped to the telephone link. Selecting Services closed the dialog, updated the hash and focused the section. In both engines its top landed within 1 px of the 72 px header. Opening a second native price disclosure left one row open. |
| Pick a professional | The team card opened the profile. Its 390 px horizontal work strip contained 1,120 px of content. The next arrow moved it 312 px in both engines. Escape closed the profile. Chrome restored focus to Олег Док. WebKit's focused element contained the page content instead of the barber button. |
| Browse the portfolio | The public Works section is a **vertical pinned corridor**, followed by the expandable grid. The horizontal portfolio strip lives inside a barber profile. In both engines, expand showed 15 works, the first added work opened as 7/15, Next advanced to 8/15, Escape closed the viewer and collapse restored six. The lightbox also implements horizontal drag. The measured navigation used its arrow control. |
| EasyWeek | One hero or sticky CTA opens the provider. The general link reached its team list in both engines. A barber-specific price row led to that barber's service list. In Chrome, selecting Стрижка for Олег Док showed 900 ₴ and one hour, then optional extras, then Kyiv date/time and the personal-information screen with the final booking button. The provider asks for phone and name details. The audit ended before entering personal data or confirming a real appointment. |
| Built-in form | Three labelled groups cover barber/service, date/time, and contact details. On a blank 320 px fixture form four invalid groups appeared and focus moved to the barber radio. Tested barber, service, month toggle, day, slot, name and phone. A mock slot conflict cleared the checked time. A subsequent server error exposed a phone link. Retry produced the named receipt at the selected price in both engines. The receipt says the shop will call to confirm. [Test receipt](STRAND_MOBILE_AUDIT_evidence/receipt.jpg) |
| Return visits | Fresh links to About, Services and Booking landed on their requested section in both engines. The hero skip reached About at scroll Y 971. Reload after manually browsing further down behaved differently, detailed in finding 7. |
| Accessibility | The document declares Ukrainian. Buttons and dialogs carry accessible names, form fields expose labels and errors, and the success message takes focus. Calendar inputs use native radios and the phone input uses `type=tel` and telephone autocomplete. Lighthouse scored the initial page 100/100 for automated accessibility. Modal states, virtual activation and actual screen-reader speech require additional tests. |

## Performance evidence

**Lighthouse mobile navigation.** One fresh local production navigation at 390 × 844, DPR 1.75, simulated 150 ms RTT, 1,638.4 Kbps and 4× CPU slowdown. Performance **54/100**, FCP **1.8 s**, LCP **5.1 s**, TBT **1,470 ms**, CLS **0**, Speed Index **3.0 s**. The LCP element was the Ukrainian H1. Lighthouse reported 19 requests, 1,030 KiB total, 4.6 s of main-thread work including 3.23 s script evaluation and 0.55 s style/layout. TBT measures portions of long tasks over 50 ms during startup. [Chrome's TBT definition](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-total-blocking-time)

**Direct Chrome measurements.** Fresh context, HTTP cache disabled, DPR 2, 390 × 844. Slow profiles applied 4× CPU, 150 ms latency, 200,000 bytes/s downstream and 93,750 upstream using CDP. Recorded startup before interacting, about 5.5 s after the page component appeared. Resource Timing totals below exclude the HTML navigation. Menu tap and Escape followed startup. Three CDP touch drags drove the hero, with rAF intervals and a timeline trace recorded during gestures. The SVG trial set the site's existing session fallback flag while keeping full motion enabled.

| Profile | FCP / LCP | Startup resources / transfer | Script time / JS heap at sample | Longest sampled interaction | Scroll-frame p95 |
|---|---:|---:|---:|---:|---:|
| Local, full motion | 0.70 / 0.76 s | 10 / 943,317 B | 1.14 s / 15.9 MiB | 64 ms | 18.2 ms |
| Slow, full motion A | 4.25 / 5.26 s | 10 / 943,317 B | 2.12 s / 10.5 MiB | 144 ms | 26.7 ms |
| Slow, full motion B | 2.80 / 3.81 s | 10 / 943,317 B | 1.77 s / 14.0 MiB | 144 ms | 24.4 ms |
| Slow, reduced motion from load | 2.66 / 3.60 s | 9 / 363,750 B | 0.51 s / 6.6 MiB | 88 ms | 12.2 ms |
| Slow, moving SVG fallback | 2.72 / 2.98 s | 8 / 346,884 B | 0.92 s / 7.0 MiB | — | 24.2 ms |

- Startup layout-shift entries were zero in the two full-motion slow trials. Those trials recorded 348 and 443 ms of blocking portions of tasks **starting after FCP through the observation cutoff**. The Lighthouse TBT above uses its own standardized interval and simulation. The longest individual tasks anywhere during these loads were 1,543 and 815 ms.
- Slow A/B touch traces accumulated 59/83 ms of Paint, 59/86 ms of Layout, 96/134 ms of UpdateLayoutTree and 181/227 ms of Layerize. Their 133/158 sampled frame intervals had medians of 12.4/12.2 ms and p95 of 26.7/24.4 ms. Respectively 0 and 2 intervals exceeded 33.4 ms. These are host rAF and renderer trace measurements. They cannot establish phone FPS, GPU time, thermal throttling or a physical-device freeze. Layerization was costlier than paint in both samples.
- Field INP, LCP and CLS percentiles and the booking conversion rate are unavailable. The 144 ms interaction measurement covers a small scripted session, not the slowest interactions across actual customer visits. Evaluate release telemetry at mobile p75 against LCP ≤2.5 s, INP ≤200 ms and CLS ≤0.1. [Core Web Vitals definitions](https://web.dev/articles/vitals)
- The steady page had 1,031 DOM elements in the full-motion Chrome sample and 950 with reduced motion. Lighthouse recorded 1,032 and a maximum depth of 17. In a separate reduced-motion test, ten profile open/close plus gallery expand/collapse cycles gave 422, 428 and 422 JS listeners after cycles 1, 5 and 10. Post-GC DOM nodes were 1,509, 1,515 and 1,505. JS heap rose from 7.29 to 7.78 MB between cycles 1 and 10. This short test found no steadily growing node or listener count. It cannot establish long-session memory or GPU texture retention.
- Production entry JS **460.97 kB raw / 152.08 kB gzip**, CSS **41.20 / 9.41 kB**, optional scissors JS **954.83 / 254.22 kB**. Configuring the native form increased entry JS to **485.24 / 158.85 kB**. The touch profile did not request the optional cursor JS or CSS. Lighthouse estimated 159 KiB unused JS on initial navigation. Initial coverage includes code for later interactions, so it is not a deletion list.
- Two local variable-font subsets are preloaded. A third Cyrillic-extended subset also transferred, for a total of about 89 kB including headers. CSS explicitly assigns the hryvnia symbol to the extended range. Keep Ukrainian coverage and verify the currency glyph before subsetting. The hero WebP transferred once (55,794 B) despite the clipped visual copy. Images specify dimensions, non-priority images default to native lazy loading, and the map iframe is lazy. There is no video in the shipped public asset inventory. [Font definitions](src/index.css#L5) · [Image component](src/components/Img.jsx#L19)

## Ranked findings

Severity reflects customer impact on the affected path. Complexity is relative to this codebase. Expected outcomes below are acceptance criteria or hypotheses unless accompanied by an observed comparison.

### 1. Primary booking action falls below the landscape hero — High

**Evidence and scope.** Five rotated phone viewports missed the center hit test in both engines. At 667 × 375 even the top of the button was 64 px below the fold. Two more sizes clipped its bottom. The menu still provided a booking route. [Landscape capture](STRAND_MOBILE_AUDIT_evidence/ch375land.jpg)

**Cause and location.** `HeroContent.jsx:14–16,31–60` combines 112 px top padding, a headline that jumps to 60 px at the width breakpoint, a height-based spacer and bottom actions. `Hero.jsx:75–82` uses the whole pinned frame as the CTA visibility proxy. `MobileBar.jsx:10–30` suppresses the bottom bar when that proxy intersects even if the button lies outside the viewport.

**Change.** Give short landscape a compact two-column hero with the booking action beside the headline. Decide sticky-bar visibility from the visible, actionable CTA, accounting for clipping. A smaller alternative is a height-qualified header booking button. **Expected:** one fully hittable primary action at first usable paint in every row. **Complexity:** medium. **Regression:** duplicated CTAs or a flashing bar while the flap falls. Recheck both motion modes and 1,024 px.

### 2. A failed availability request can still offer a time — High

**Evidence and scope.** In both 320 px fixture runs, fail the initial busy-list request, then select a barber and a service. One time radio remained selectable on the test date. The number depends on date and opening hours. A customer can supply details before finding out whether the displayed time was available.

**Cause and location.** `useAvailability.js:8–29` starts with an empty busy list and retains it on failure. `SlotPicker.jsx:13–43` shows a retry message but also renders the grid. `useBookingForm.js:31–47,109–143` can submit against that list. The server rechecks under a lock in `integrations/google-sheets/Code.gs:214–231`, which protects the calendar.

**Change.** On the first failed read, show retry and call actions and withhold the time grid until a successful read. If a previous successful list exists, distinguish stale availability and refresh before submission. **Expected:** zero selectable times based solely on a failed first read. **Complexity:** small–medium. **Regression:** callers on intermittent networks need an immediate phone option and their prior selections preserved.

### 3. A customer can choose the same service twice — High

**Evidence and scope.** In the external build, haircut and scissors-cut price rows for Олег resolve to the same barber URL. EasyWeek asked for a service again. Fixed-price services send the customer to the general team page. On the inspected barber route the provider then showed extras, date/time and contact details. The native form carries both selections correctly.

**Cause and location.** `PriceMenu.jsx:28–57` supplies both IDs to the local booking callback. The external branch of `BookButton.jsx:16–24` builds a URL using only the barber. `src/lib/booking.js:12–16` and `src/data/site.js:23–27` define general and barber links.

**Change.** Store provider-supported booking links for verified barber/service combinations and test the selected service and displayed price after redirect. If stable links are unavailable, label this handoff “Обрати час у майстра” or explicitly state that service selection happens in EasyWeek. **Expected:** fewer repeated choices, measurable as progression to date selection. **Complexity:** medium with mapping, small for copy. **Regression:** provider catalog changes can misroute a visit. Fall back to the verified barber link.

### 4. Startup spends more time executing the scissors bundle than the entry bundle — High

**Evidence and scope.** On the 390 px Lighthouse run, scripting attributed to Scissors3D was 1,943 ms versus 1,189 ms for the entry. The 3D module and mobile model accounted for 596,433 transferred bytes in the CDP trials. Throttling the transport left Chrome's reported effective type at 4g, so capability heuristics still selected 3D. The full-motion SVG trial avoided both requests, retained the cut and reached LCP at 2.98 s versus 3.81–5.26 s. This is one fallback trial, not a forecast for every phone.

**Cause and location.** `App.jsx:25–40,82–85` mounts effects in idle time. `ScissorsLayer.jsx:13–28` chooses the renderer and `Scissors3D.jsx:17–57,94–117` probes 30 frames only after loading the model. The canvas already uses demand rendering and caps mobile DPR at 1.25.

**Change.** Draw the existing moving SVG for the first cut. Promote to 3D only after important content is usable and sustained frame headroom is demonstrated, or reserve 3D for explicitly capable devices. Keep both renderers on the existing shared pose. **Expected:** avoid roughly 596 kB on the tested fallback path and reduce startup blocking. **Complexity:** medium. **Regression:** a mid-cut renderer swap can pop or reset the blades. Promote at a resting pose and test reversal and context loss.

### 5. The first meaningful headline waits behind script and two reveals — High

**Evidence and scope.** The LCP candidate was the H1 in all instrumented Chrome loads. Lighthouse gave 5.1 s LCP and 1.47 s TBT. Even the reduced-motion slow trial took 3.60 s to show the H1 as LCP. A visitor opening the site for the first time also sees the full-screen introductory cover.

**Cause and location.** `index.html:9–12` ships an empty React root. `Intro.jsx:8–33` covers the page for a nominal 1.2 s from mount on a new session. `HeroContent.jsx:43–49`, `Reveal.jsx:5–17` and `src/lib/motion.js:12–17` animate the H1 from zero opacity and blur. Rendering and startup execution are demonstrated costs. The precise LCP share attributable to each reveal needs an isolated comparison.

**Change.** Render the H1 and primary action immediately. Stage the logo accent over its own area and animate the cut after the first screen is usable. If the slower profile still misses the target, pre-render this small hero shell at build time. **Expected:** earlier readable headline and usable booking CTA. **Complexity:** small for reveal changes, medium for pre-rendering. **Regression:** preserve a single accessible H1 and avoid a hydration jump or duplicate focusable CTA.

### 6. The hero geometry measurement forces a layout — Medium

**Evidence and scope.** Lighthouse attributed 75.7 ms of forced reflow to the entry-bundle instruction reading section and frame heights. Matching the emitted expression identifies `useHeroCut`'s measurement callback. Separately, WebKit reported “ResizeObserver loop completed with undelivered notifications” in all eight paired-size sessions. A 390 × 844 → 390 × 750 → 390 × 844 probe produced two observer warnings in WebKit and zero in Chrome. Scroll Y returned to 820 and measured pin length to 971. The warning's individual observer and any visible dropped frame remain unproven.

**Cause and location.** `hero/useHeroCut.js:39–69` reads geometry, writes margin and transforms, then reads sizes again. `hero/portalPlanes.js:25–44` walks offsets. The callback observes both the frame and section. The runtime already caches plane data for the actual flight.

**Change.** Coalesce resize notifications, skip unchanged width/height/pin tuples and batch reads before writes. Preserve the initial pre-paint settlement. Instrument observer identity before attributing the WebKit warning to this callback. **Expected:** shorter forced layout with the same landing coordinates. **Complexity:** medium. **Regression:** a stale plane position can produce a seam or jump when fonts settle or the phone rotates.

### 7. Reload discards the reader's position — Medium

**Evidence and scope.** At 390 px, open Services from the menu, scroll to Reviews, then reload. Chrome moved from Y 6,631 to 1,998 and WebKit from 6,845 to 1,997. In clean URLs without a hash a second probe moved from about 6,739 to 0 in both engines. Fresh direct section links passed.

**Cause and location.** `src/lib/scroll.js:38–52` records the last explicit anchor. `App.jsx:72–80` reapplies it on every load. Without a hash, the initial empty document and subsequently measured pins offer no application-level restoration.

**Change.** Distinguish a new deep link from reload/history restoration. On reload, restore the previous section and local offset once fonts and pin geometry settle. Keep normal fresh-link behavior. **Expected:** return to the work or price list the visitor was reading. **Complexity:** medium. **Regression:** avoid double jumps, restoring a stale open modal or overriding intentional shared links.

### 8. Changing reduced motion in an open tab leaves pins active — Medium

**Evidence and scope.** Fresh reduced-motion pages in both engines had a one-screen hero, six grid works, zero corridor pins and no canvas. Changing the preference after load made the media query true while the hero underlay and the corridor sticky stage remained mounted in both engines. Chrome still had a canvas.

**Cause and location.** `App.jsx:42–67,82–89` snapshots several capability choices. `ScissorsLayer.jsx:13–28` selects mode on mount. `Hero.jsx:34–60` and `Works.jsx:43–52` use the motion library's reduced-motion hook. The live result demonstrates that the mounted tree did not follow this preference change.

**Change.** Subscribe to one live media-query value using the existing `src/lib/useMediaQuery.js`. Switch the active subtrees and clean up their subscriptions together. The layout-only alternative is a CSS override, but that would leave the hidden animation work running. **Expected:** changing the preference removes pins and costly motion without a reload. **Complexity:** medium. **Regression:** preserve focus, gallery index and reading position during the switch.

### 9. The service picker ignores a virtual click — High for the native form

**Evidence and scope.** In Chrome the combobox remained collapsed after DOM `.click()`, which dispatches a click with detail zero. Focusing it and pressing Enter opened it. Touch worked in both engines. A screen reader or switch that issues only a virtual click could block service selection. VoiceOver and TalkBack were unavailable.

**Cause and location.** `booking/fields/ServicePicker.jsx:40–60,66–81` handles keyboard activation separately and filters all zero-detail clicks.

**Change.** Use the button's native click for activation. Limit custom key handling to list navigation and selecting an active option, ensuring Enter/Space only activate once. A native select is an alternative if image-rich options can move to the selected-service preview. **Expected:** touch, keyboard and virtual click all open and select. **Complexity:** small–medium. **Regression:** check Enter, Space, Escape, focus retention and accidental double toggles.

### 10. The scissors cross the headline on the smallest portrait — Medium

**Evidence and scope.** The 320 × 568 hero grew to 599 px. Its headline wrapped to four lines and the metal blades crossed the lettering. At 390 × 844, the headline occupied three lines and the blades sat largely in the open photo area. The 320 px booking button still passed the hit test. [320 px capture](STRAND_MOBILE_AUDIT_evidence/ch320home.jpg) · [390 px capture](STRAND_MOBILE_AUDIT_evidence/ch390home.jpg)

**Cause and location.** `hero/HeroContent.jsx:14–16,40–60` reserves a proportion of the viewport. `scissors/rigMotion.js:34–44` positions and scales the resting shears from screen dimensions independently of the text.

**Change.** On narrow, short screens measure the free band between heading and address on resize. Fit the idle pose inside it, then interpolate into the existing cut path. Alternatively, use one compact type size and a tighter, art-directed crop for this range. **Expected:** unobstructed headline, same recognizable scissors entrance. **Complexity:** medium. **Regression:** ensure the blade tip still meets the initial notch in both SVG and WebGL.

### 11. Five of six barber cards rely on oversized initials — Medium

**Evidence and scope.** Only Олег has an assigned portrait. Swiping one card already turns a photographic portfolio into a large monogram above the booking decision. At 768 px several fallback cards share the three-column view. In the profile with an actual portrait, a tall 4:5 image precedes the name while the sticky booking action remains available. [Team fallback](STRAND_MOBILE_AUDIT_evidence/teamInitials.jpg) · [Profile](STRAND_MOBILE_AUDIT_evidence/profile.jpg)

**Cause and location.** `src/data/site.js:68,108–113`, `team/BarberPhoto.jsx:4–18` and `team/BarberCard.jsx:27–55` preserve portrait-sized space for missing images. Horizontal snap and the partial next card communicate swiping well.

**Change.** Use consistently cropped real portraits. Until supplied, give unphotographed barbers compact name/role cards, or feature an attributed work sample with an explicit caption. **Expected:** customers can compare real people or work before opening a profile. **Complexity:** small layout change, dependent on photo availability. **Regression:** never use a haircut as a person's portrait or attach an image to the wrong barber.

### 12. Booking on a narrow phone asks for a long scan — Medium

**Evidence and scope.** On the 320 px fixture, the form measured 2,055 px for a 568 px screen. The fields had 246 px of inner width. Seven calendar targets were about 31.7 × 44 px each. This clears the 24 px minimum by size but leaves little room for one-handed date comparison. The form also repeats a full visit recap before submission. [Target-size guidance](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)

**Cause and location.** `booking/fields/BarberPicker.jsx:21–31` puts all staff in one column under 640 px. `WeekStrip.jsx:21–31` fits seven equal tracks inside the card. `BookingForm.jsx:30–69,95–103` keeps all three groups on the page.

**Change.** For a preselected barber, show the selected name, price and a “Змінити” action instead of making the visitor scan the whole staff list. Preserve inline validation and the final recap. Keep the full month picker; give the short week strip more usable width. **Expected:** fewer scrolls from a staff price row to the time picker. **Complexity:** medium. **Regression:** changing service can invalidate staff, add-ons or availability. Recheck keyboard focus after changes and retries.

### 13. Short-screen and tablet footer choreography depends on initial width — Medium

**Evidence and scope.** `Stencil` chooses 1.7 screen heights of stage plus travel below 768 px and 3 screens at or above it. An 844 px landscape phone therefore receives the larger sequence when loaded in that orientation, but keeps the compact one after rotating there from 390 px. This difference follows from the mount-only state. The footer booking action is revealed late in that sequence.

**Cause and location.** `Stencil.jsx:11–23,45–62,78–96` snapshots a media query and couples CTA visibility to drop progress. `scissors/Scissors3D.jsx:16–19` and `Shears.jsx:17` also choose DPR/model at module load with their own breakpoint.

**Change.** Derive stage geometry from live width **and height**, keep the closing action readable earlier on short screens, and retain the wordmark cut. Avoid re-downloading the GLB simply because of rotation. **Expected:** rotating and direct loading converge on the same usable footer geometry. **Complexity:** medium. **Regression:** recalculating a pin mid-scroll can shift the CTA. Preserve an anchor before updating dimensions.

### 14. Modal focus return depends on browser tap behavior — Medium

**Evidence and scope.** From the team strip at 390 px, tap Олег and close with Escape. Chrome restored the name button. WebKit's focused content spanned the page. Both engines closed the dialog and the profile strip arrows worked. This affects a touch-to-keyboard or assistive-technology handoff.

**Cause and location.** `src/lib/useDialog.js:9–27` records `document.activeElement` during mount. A tapped opener need not have received focus. `team/BarberCard.jsx:68–78` opens by slug only.

**Change.** Capture the explicit opener when opening a profile or viewer. Restore to it when still connected, except when the visitor deliberately navigated to booking. **Expected:** next Tab resumes at the originating card. **Complexity:** small–medium. **Regression:** verify the viewer → profile → booking transition and that focus never bounces to a hidden frame.

### 15. Portfolio thumbnails sometimes request full-size files — Low

**Evidence and scope.** `team/ProfileWorks.jsx:63–71` renders 144 px cards on phones and 176 px from the small breakpoint, using `work.src`. The public gallery already has thumbnail candidates for several works. The 390 px profile strip measured 390/1,120 px visible/total width. Some full gallery WebPs on disk exceed 200 kB. Exact savings depend on DPR, chosen barber and browser cache.

**Change.** Reuse the gallery's existing thumbnail and width descriptors for the profile strip. Keep full sources for the lightbox. **Expected:** fewer bytes and smaller decodes on a cold profile visit. **Complexity:** small. **Regression:** inspect fine hair texture at DPR 2 and 3 and cards with no thumbnail. A 600 px candidate is sufficient for a 176 px card at DPR 3.

## Section-by-section creative and engineering review

| Surface | What to preserve and what to change |
|---|---|
| Header, menu, fixed bar | A recognizable pole, concise wordmark, large menu target and persistent book/call pair make the next action easy to find in portrait. Menu is vertically scrollable and its bottom respects the safe area. Make the bar depend on the usable action, especially where any part of the tall `#booking` section currently suppresses it. See findings 1 and 12. |
| Hero and portal | The address and “Барбершоп у Житомирі” explain the business; the slogan alone does not. Keep that descriptor near the main action. The recognizable metal silhouette works best at 390 px. Keep the shared cut geometry, edge marks and landing in About. At Y 820 the portal leaves substantial dark space while its title and photo arrive. Bring the photo or first line forward a little on compact screens after addressing frame cost. [Portal capture](STRAND_MOBILE_AUDIT_evidence/portal.jpg) |
| About | Two substantive paragraphs and the shop photo support trust. At 390 px this section spans 1.3 screens. The horizontally bleeding amenities row avoids seven stacked chips; its fade hints at more content. Keep the authentic photo. Prioritize location, consultation and hygiene in the first paragraph, and give the name-origin story secondary space. [About](STRAND_MOBILE_AUDIT_evidence/aboutDirect.jpg) |
| Services | The price menu shows duration, range, child age limits and consultation notes before opening a row. It reads well one-handed. Keep the discreet plus and native disclosures. Make a row's booking action carry through the chosen service. The 1,570 px section is worth its space because visitors can compare actual prices. [Services](STRAND_MOBILE_AUDIT_evidence/services.jpg) |
| Team and profiles | Native horizontal snap, a visible next card and a bottom profile CTA work. Avoid paying the visual cost of a portrait-sized placeholder when most staff lack portraits. Keep the profile swipe row separate from page scrolling. Its arrow buttons are 44 px and disabled at the ends. |
| Works and lightbox | The mobile corridor is art-directed with a narrower wall offset and gentler angle than desktop. Six frames require 1.55 viewport heights of pinned travel plus the stage. Keep the effect and the existing 6 → 15 → 6 disclosure. Expose a route to the grid near the title for visitors comparing cuts quickly. Preserve the current full-size photo's containment and the labelled modal controls. [Mirror corridor](STRAND_MOBILE_AUDIT_evidence/corridor.jpg) |
| Reviews | The fallback rating and count have a Google Maps link; two short local quotations sit below. The live Google layout instead uses 85%-width swipe cards on phones. `reviews/Reviews.jsx:17–35` compensates for content height changes above the reader. Keep attribution close to the rating, and avoid giving a small review count more emphasis than an actual customer's words. Live Google review delivery was not exercised. |
| Contacts and footer | Address, daily hours, call and directions are legible before the lazy 320 px map. The alternate Maps link makes the map optional. Keep the stencil signature, but ensure a returning visitor can book before its final beat. Verify side insets for landscape controls on a notched device. |
| Native receipt and external handoff | A readable ticket, selected service, quoted price, directions and callback language support follow-through. Keep this distinction between a submitted request and a confirmed appointment. For the external path, tell a sighted user where the CTA goes before the new tab opens; the accessible name already announces EasyWeek. |

### Rendering and implementation notes

- No GSAP or ScrollTrigger dependency or timeline appeared in the shipped implementation. Motion values, native sticky positioning, CSS animations and React Three Fiber drive this site. `App.jsx:43–68` declines Lenis on touch-only or reduced-motion devices; test a tablet with a trackpad separately. Adding a second scroll controller would complicate synchronization.
- The hero and shears share `heroCut.js` and a common rig; the SVG fallback retains motion and the mobile GLB is smaller than the desktop model. Portal offsets are cached on resize and transforms updated only when changed. The corridor uses transforms, opacity and pointer-event gating; the profile filmstrip uses native horizontal scroll/snap. No horizontal page-level wheel emulation was observed.
- `PhotoReveal.jsx:18–47` sets up scroll transforms even in the reduced branch, and a resize listener plus observer for each expanded in-view photo in the animated branch. `SectionTitle.jsx:59–72` also creates a scroll target when the line remains static. If profiling after findings 4–6 still shows excess work, mount the static branch without scroll subscriptions. Avoid a broad observer rewrite without a measured win.
- `src/lib/scrollWeight.js:44–69` deliberately forces a text measurement per idle weight; Lighthouse attributed about 2.1 ms of forced reflow there, much less than the hero's 75.7 ms. `ScrollWeight.jsx` stops rAF at rest. The CSS team orbit pauses outside the active state, while menu/profile shades and photo masks use opacity, transform or clip-path. A 12 px blur in the shared reveal is a better first mobile paint experiment than removing the corridor.
- `useColumnSides.js`, `useScissorsSignals.js`, `ProfileWorks.jsx`, `useDialog.js` and the rig clean up observers, listeners or frames. The short memory sample gives no grounds for declaring a leak. React updates in the corridor's active index can bail out on the same integer; a rerender count per scroll tick was not established.
- The core dependencies each have active imports. Cursor and its dot trail are gated behind mouse capability. No evidence supports replacing Motion or removing Three across the site. Two pairs of service images have identical file hashes (`beard-liubov-zainchkovska.webp` / `beard-oleh-dok.webp`, `gray-beard.webp` / `gray-head.webp`). The catalog references all four. Reusing one URL per pair is a low-priority cache improvement only if the shop confirms the content is intentionally shared. An unused-JS estimate or an unrequested asset in one visit cannot establish dead code.
- Measured palette ratios against the solid surface `#141414` were 16.46:1 for primary text, 5.34:1 for concrete, 8.69:1 for light accent and 3.21:1 for the control border. Photo overlays, translucent copy, disabled controls and moving masks require visual checks at their actual backgrounds. The 44–48 px primary actions are easier to acquire than the seven-column date cells. Duplicate visible title masks use `aria-hidden`; naming should be checked with actual speech as well as the DOM.

## Browser compatibility and limits

| Environment | Verified | Outstanding release check |
|---|---|---|
| Chrome 158 on Windows with mobile touch emulation | All widths and rotations, hit testing, native touch-drag trace, menu, profile, gallery, external handoff and local fixture form. | Android Chrome on low/mid-tier hardware with actual compositor, IME, GPU and toolbar. |
| Playwright WebKit 27.2 on Windows | Same geometry matrix, direct anchors, modal/profile/gallery, fixture receipt, reload and reduced motion. Observer warnings and focus-return difference reproduced. | iOS Safari on hardware. Test toolbar collapse, visual vs layout viewport with keyboard, pinch zoom, notches, sticky + clip + transform, and return from the provider tab. |
| Samsung Internet | Source and Chromium risk review only. | Test Samsung toolbar/bottom navigation, back gesture from horizontal strips, phone input and low-memory background resume. |
| Firefox Mobile | Source review only; no Firefox runtime used. | Exercise native details grouping, focus, CSS masks and sticky containment. Confirm functional fallback for unsupported discrete size transitions. |

`index.html:5` uses `viewport-fit=cover`. Bottom safe insets are incorporated in the mobile bar, profile bar and lightbox. The header uses fixed 72 px and horizontal 20 px padding, while the scissors layer uses 100lvh and the pinned stages use svh. The 844 → 750 → 844 resize probe exercised layout recalculation. It does not reproduce Safari's browser chrome or a physical notch. No claims about VoiceOver, TalkBack, field vitals, abandoned bookings, physical haptics, real GPU memory or payment/confirmation success follow from these tests. Map UI and provider internals are third-party surfaces. No real reservation or customer-data submission was made.

## Implementation roadmap and release criteria

| Phase | Work in priority order | Evidence required to close |
|---|---|---|
| **1. Critical mobile bugs** | Address findings 1, 2 and 9 first. Resolve external service handoff (3) against the provider's supported links. | Full booking target tappable at each landscape size; first failed availability fetch yields no speculative slots; virtual click, Enter and tap each select a service; chosen barber/service match at destination or handoff explicitly explains the remaining choice. |
| **2. Performance and scrolling optimization** | Trial SVG-first startup (4), immediately readable hero (5), coalesced hero measurements (6) and scroll restoration (7). | Repeat cold loads individually, at least five per variant on the same host and on one mid-tier Android. Compare medians and tails. Aim for mobile LCP ≤2.5 s, Lighthouse TBT ≤200 ms and CLS ≤0.1. Verify deep links, reverse scrolling and refresh from gallery and booking. |
| **3. Mobile UI/UX improvements** | Fill missing portraits or compact the fallback cards (11), streamline the preselected native form (12), restore modal focus (14), and match profile thumbnail sizes (15). | Test at 320, 390 and 768 px with touch and keyboard. Track time and taps from a specific haircut price to a valid appointment choice. Separate external handoff clicks from confirmed provider bookings. `src/lib/track.js:1–12` only pushes if a data layer already exists. No conversion uplift estimate is supported here. |
| **4. Animation refinement and visual polish** | Fit resting blades clear of the small headline (10), respond to live motion preference (8), and recalibrate the footer on rotation (13). Retain the cut, portal landing, corridor and closing stencil. | Compare frames at rest, cut midpoint, dock and footer release. No headline obstruction at 320 px, no discontinuity on reversal, no moving rig or pin after switching to reduced motion. Match the stage at a given size after both rotation and direct load. |
| **5. Final regression testing** | Repeat the matrix, include real iPhone Safari, Android Chrome, Samsung Internet and Firefox Mobile, plus VoiceOver and TalkBack. Test toolbar changes and keyboard opening on the focused phone field. | Service-price selection, full external sandbox completion, native conflict/retry/success, gallery collapse, focus return, 200% text scaling, notch clearance and navigation history pass. Record production mobile p75 LCP/INP/CLS and a booking completion baseline once real traffic is available. |

**Mobile quality score: 68/100.** Editorial rubric, separate from the Lighthouse score. Booking and conversion **18/25** (working journeys, lost service context and uncertain slots); responsiveness **15/20** (all portrait targets pass, landscape failures); speed **10/20** (stable initial layout, heavy execution and slow LCP); motion and identity **12/15** (distinctive synchronized effects, compact composition and live preference gaps); accessibility and resilience **13/20** (strong baseline controls, virtual activation, focus and restoration gaps). Production readiness depends chiefly on trustworthy time selection, a reachable primary action and materially faster first-use performance, followed by real-device sign-off.
