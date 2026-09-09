# Jaehong An — portfolio interaction rules

The visual direction remains a quiet gallery in black (#050505) and warm white (#F2F0EC). Images, spacing and restrained depth establish atmosphere. Navigation uses the same rules throughout.

## Page and works

The page order is Intro → Selected Works → Projects & Research Notes → Statement → Bio → Contact. Research Notes is a small group of five external links within Works, with no additional navigation level.

Scrolling is native. Gallery scale and opacity follow the page position without changing wheel, touch or page-key input. There is no snap, acceleration, cooldown, automatic advance or delayed animation that can override a menu click. Reduced-motion preference disables spatial transitions.

The current work can be opened immediately. Archive thumbnails select a work on both desktop and mobile. Long captions scroll in their own visible region without handing input to the next work at the end.

Every work uses the same viewer, metadata placement, Previous/Next and Close controls. Work selection is explicit; scrolling descriptions does not change the work. Closing restores the last viewed work and keyboard focus.

## Playback and audio

Local videos open at zero, paused, with a poster. Play is explicit. The common controls provide Play/Pause, a timeline, ±10 seconds, mute and volume. Muting never changes playback state. Mute and volume choices carry between works; videos do not loop unless the manifest explicitly sets `loop: true`.

Media frames use `object-fit: contain` to preserve the source composition. An external-only work displays its poster and a clearly labelled link in the same viewer. Loading, completion, failure and retry are visible states.

Background music begins OFF. It only starts when enabled. It pauses while any work viewer is open and while the tab is hidden. It resumes after closing only if enabled by the visitor. A hidden tab pauses an active video; returning does not start it automatically.

## Statement

The Statement is one continuous article in a centered reading column. The heading and body share the same width and starting edge. The artist supplied “안재홍 SoA.pages” as the authoritative original. Its extracted text is retained in `portfolio-review-2026-09-09/source-statement-ko.txt`. The current six connected essay paragraphs preserve the original connections: identity and context; documentary form; hands-on XR; the formation of belief; the chance use of the artist’s wife’s face; viewers learning this background later; gaze and bodily sensation; observed audience responses at an outdoor LED exhibition; and personal memory as a basis of felt reality. English follows the edited Korean meaning. Do not reduce this to a short account of media used or personal affection: keep the experiences that explain the artistic inquiry.

The copy starts with the artist’s own wording: “이탈리아에서는 나는 한국인이었고 한국에서는 이탈리아인으로 존재해야 했다.” Preserve the tension of having to occupy an identity; do not flatten this into an explanation of other people’s opinions. Korean subjects and predicates must remain aligned, particularly when moving between an image, the artist’s feelings, and the viewer’s experience. The copy uses few connectors and commas and avoids abstract contrasts and universal claims about human perception. Repeated explanation and the closing generalization/question are removed. The gaze is framed as an artistic intention. The final paragraph refers to the king and queen in the mirror and connects the artist’s recognition of his wife and their shared memories to the image’s felt reality. No new biographical events or audience anecdotes are added.

There are no margin summaries, paragraph numbers, concept labels, or scroll-dependent emphasis. Paragraph spacing follows a steady reading rhythm; Korean words stay together where possible.

Use retrospective accounts of the artistic process and observations rather than ending each paragraph with a request to the audience. Group fake documentary, XR, and the question of belief into one progression; connect the same face to viewers learning the relationship, then gaze and the LED observation, and finally the viewer’s position and memory. The deliberate phrase “돌아보길 원했다” states past artistic intent once. Do not merely substitute synonyms for repeated endings.

Do not enforce grammatical clarity by repeating “나는” in every paragraph. Korean may omit the continuing speaker; retain an explicit subject where the artist and viewer are contrasted. Preserve the artist’s exact opening sentence.

## Biography

The biography is a short factual account in three paragraphs: Milan birth and childhood around opera, body painting and special-effects makeup; Handong studies and the 2013 graduation-film award; postgraduate education and current KlingAI/Runway/Dreamina CPP activity. New details come from the biography supplied by the artist. Keep current education information, avoid repeating the Statement’s philosophy or the adjacent recent-project list, and do not invent the award category or the expansion of CPP. The artist supplied the graduation film title 〈친구야 생일 축하한다〉 (English: Happy Birthday my friend) and its YouTube URL (https://youtu.be/HnrmSSyTMfI); include a quiet inline title link in the biography only. Keep this early film out of the Works portfolio, as requested by the artist.

## Accessibility and layout

Navigation and player buttons have generous targets. The viewer traps keyboard focus, supports Escape and makes the background inert. Native description scrolling accommodates long text on narrow screens. External research links announce a new tab. Content remains available without reveal animations.

## Files

- `index.html`: semantic page and viewer markup
- `styles.css`: shared visual and responsive layout
- `references.css`: research links
- `scripts/content.js`: UI translations and manifest normalization
- `scripts/gallery.js`: native-scroll gallery
- `scripts/player.js`: common viewer and audio
- `script.js`: language, section navigation state and clock
- `content/works.js`: original work metadata and media paths
