

## Redesign the Stats Counter Component

The current stats counter is functional but visually plain — just bordered boxes with numbers stacked horizontally. Here's the plan to make it more visually striking and polished:

### Changes to `src/components/StatsCounter.tsx`

1. **Staggered entrance animations** — Each stat card fades in and slides up with a delay (0s, 0.2s, 0.4s) when the section becomes visible, instead of all appearing at once.

2. **Larger, bolder number styling** — Increase font size to `text-5xl md:text-7xl lg:text-8xl` with `font-bold` for more visual impact.

3. **Pink accent on the suffix** — Color the `+` suffix with the pink accent (`text-[hsl(var(--pink))]`) to add a pop of color consistent with the brand.

4. **Subtle background grid pattern** — Add the same line grid pattern used in the hero section (at very low opacity) behind the stats for visual continuity.

5. **Decorative horizontal dividers** — Add thin horizontal lines between the heading and the stat cards, and separator dots/lines between individual cards on desktop.

6. **Improved card layout** — Remove the plain border box, replace with a more refined look: larger numbers on top, a thin decorative line below the number, then the label underneath with increased spacing.

7. **Hover micro-interaction** — Subtle scale-up on hover for each stat card (`hover:scale-105 transition-transform`).

### Files to modify
- `src/components/StatsCounter.tsx` — All visual and animation changes

