

## Add Search with Limited Display to Colleges Page

### Changes to `src/pages/Colleges.tsx`

1. **Add search input** below the heading — a simple text input with a Search icon that filters colleges by name, short name, city, or state.

2. **Limit default display** — Show only the first 6 colleges initially (no search active). When the user types a search query, filter and show matching results (up to a reasonable limit).

3. **"Show all" option** — If there are more colleges than the display limit, show a "View all" button that expands the list or removes the cap.

### Implementation detail
- Add `searchQuery` state and `showAll` state
- Filter colleges client-side using `searchQuery` (case-insensitive match against name, short_name, city, state)
- When no search query: show first 6 colleges + "View all colleges" button if more exist
- When searching: show all matching results (filtered list)
- Search input styled consistently with the app's existing input component

