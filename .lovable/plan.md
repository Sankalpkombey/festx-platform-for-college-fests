

## Improve Mobile Responsiveness

After reviewing all components, here are the issues and fixes needed:

### 1. Hero Section Text (`Discover.tsx`)
- The bordered "Discover" / rotating word / "across colleges" boxes can overflow on small screens (< 375px). Reduce text size to `text-2xl` at the smallest breakpoint and tighten padding.
- The subtitle text needs slightly more horizontal padding on mobile.

### 2. Events Section Search Bar (`Discover.tsx`)
- The "Browsing events in" text + country badge + calendar button wrap awkwardly on mobile. Stack them vertically on small screens with proper spacing (`flex-col sm:flex-row`).
- Category filter buttons overflow horizontally on small screens. Make the container horizontally scrollable (`overflow-x-auto`) with hidden scrollbar instead of wrapping.

### 3. Events Carousel (`EventsCarousel.tsx`)
- Card width of `65vw` on mobile is fine, but bottom text padding (`p-6`) is too generous. Reduce to `p-4` on mobile.

### 4. Stats Counter (`StatsCounter.tsx`)
- Number font size `text-5xl` is good for mobile, but the gap between stat cards (`gap-10`) could be tighter on small screens. Use `gap-8` on mobile.
- The heading tracking is too wide on mobile. Reduce `tracking-[0.2em]` to `tracking-[0.1em]` on small screens.

### 5. Featured Event (`FeaturedEvent.tsx`)
- The countdown timer boxes need slightly less padding on very small screens.
- The event title `text-3xl` could clip on very long titles. Add `line-clamp-3` for safety.

### 6. Marquee Strip (`MarqueeStrip.tsx`)
- Text spacing `mx-4` between items is fine. No changes needed.

### 7. Footer (`Footer.tsx`)
- Already responsive. No changes needed.

### Files to modify
- `src/pages/Discover.tsx` — search/filter bar layout, hero text sizing
- `src/components/EventsCarousel.tsx` — card bottom padding
- `src/components/StatsCounter.tsx` — mobile gaps and tracking
- `src/components/FeaturedEvent.tsx` — countdown padding, title clamp

