# UI Review checklist

Work through the sections that apply to the scope. Each item is a question to ask; a "no" is a candidate finding.

## Contents
1. Layout
2. Spacing
3. Alignment
4. Typography
5. Colour and contrast
6. Responsiveness
7. Component states
8. Visual consistency
9. Images and icons
10. Where to look in code

## 1. Layout
- Is there a clear grid or container width, used the same way on every page (max-width, gutters, columns)?
- Is the visual hierarchy obvious: one primary action per view, headings bigger/heavier than body, related items grouped?
- Do content blocks have a sensible reading order (top-left to bottom-right for LTR)?
- Is there dead space or crowding: a page that is 80% empty, or elements jammed together?
- Do fixed/sticky headers, footers or sidebars cover content or overlap each other?
- Are z-index values ad hoc (`z-index: 9999`) and likely to fight each other?

## 2. Spacing
- Do margins, paddings and gaps come from a scale (tokens, Tailwind steps, 4/8px multiples), or are there magic numbers (`13px`, `27px`)?
- Is spacing inside a group smaller than spacing between groups (proximity)?
- Are equivalent components (cards, list rows, form fields) spaced identically?
- Is vertical rhythm consistent between sections?
- Are margins applied in one direction consistently, or do double margins collapse unpredictably?

## 3. Alignment
- Do text, inputs and buttons line up on shared edges?
- Are labels aligned with their fields; icons vertically centred with adjacent text?
- Do numbers in tables right-align (or align on the decimal); text left-align?
- Are centred and left-aligned blocks mixed without a reason?

## 4. Typography
- How many font families, sizes and weights are used? More than ~2 families or ~6–8 sizes usually means drift.
- Do sizes come from a type scale/tokens rather than one-off values?
- Body text: ≥16px on mobile (≥14px for dense desktop UI), line-height ~1.4–1.6, line length ~45–90 characters.
- Headings: consistent levels, sizes decrease with level, not skipped for styling.
- Long text: does it truncate, wrap or overflow? Is `text-overflow`/`line-clamp` used where needed, with the full text reachable?
- Are fonts loaded with fallbacks so there's no invisible text or big layout shift?

## 5. Colour and contrast
- Do colours come from a palette/tokens, or are there one-off hex values?
- Text contrast meets WCAG AA: 4.5:1 normal text, 3:1 large text (≥24px, or ≥18.66px bold) and UI components/borders that convey meaning.
- Is colour the only signal for state (error, success, selected)? Add an icon, text or shape too.
- Are semantic colours used consistently (one red for errors, one primary colour for primary actions)?
- If there's a dark mode: does every surface, border and text switch, with no hard-coded light colours?

## 6. Responsiveness
- Check at ~320–375px, ~768px and ≥1280px. Anything overflowing, causing horizontal scroll, or clipped?
- Fixed widths/heights (`width: 600px`, `height: 40px` on text containers) that break on small screens or with longer text?
- Do tables, code blocks and wide media scroll inside their own container on mobile?
- Do navigation and multi-column layouts collapse sensibly?
- Touch targets ≥44×44px (iOS) / 48×48dp (Android) with space between them?
- Do images scale (`max-width: 100%`, `object-fit`) and keep aspect ratio?
- Is there a viewport meta tag? Are breakpoints consistent across files (not 767px here and 800px there)?

## 7. Component states
- Buttons, links and inputs have distinct hover, active, focus-visible and disabled styles.
- Focus outline is visible and not removed (`outline: none` without a replacement is a High finding).
- Loading (skeletons/spinners), empty, and error states exist and match the visual language.
- Selected/active states in nav, tabs and lists are clearly marked.
- Form validation errors are styled consistently and placed next to the field.

## 8. Visual consistency
- Is the same thing drawn the same way everywhere (buttons, cards, modals, badges, tables)?
- Are shared components reused, or are there near-copies with slightly different styles?
- Inline styles or one-off classes that override the design system?
- Border radius, shadow and border widths from a small set?
- Icon set: one family, consistent size and stroke?
- Copy style: consistent capitalisation of buttons and headings (Title Case vs Sentence case)?

## 9. Images and icons
- Images have explicit dimensions or aspect-ratio (prevents layout shift).
- Icons are aligned and sized from the same scale; decorative ones hidden from screen readers, meaningful ones labelled.
- No blurry raster images where SVG or higher-resolution assets are needed.

## 10. Where to look in code
- Tokens/theme: `:root` CSS variables, `tailwind.config.*`, `theme.*`, `tokens.*`.
- Global styles: `index.css`, `styles.css`, `globals.css`, `App.css`.
- Search for drift: `grep -rnE "#[0-9a-fA-F]{3,6}\b"` (hard-coded colours), `grep -rnE "[0-9]+px"` (magic sizes), `style=\{\{` (inline styles in JSX), `!important`, `outline: ?none`, `z-index`.
- Media queries: `grep -rn "@media"` to compare breakpoints.
