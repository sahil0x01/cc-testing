# Prefill Todos

A basic client-side todo app: plain HTML, CSS and JavaScript with no build step or dependencies.
Todos are stored only in this browser.

The interface is deliberately pixelated: square corners, chunky 3px borders, hard offset
shadows, a dithered checkerboard background, no font smoothing, and a hand-plotted 5x5
pixel checkbox tick. All of it is CSS plus one tiny inline SVG, so there are no webfonts
or image files to load.

## Run

Open `index.html` in a browser, or serve the folder:

```sh
python3 -m http.server 8000   # then visit http://localhost:8000
```

## Features

- Create: type in the input and press Add (or Enter)
- Read: the list is rendered from `localStorage`, so todos survive reloads
- Update: check the box to toggle done, or use Edit (Enter saves, Escape cancels)
- Priority: every todo is low, normal (the default) or high. The menu next to the
  new-todo field picks the level when adding, Edit changes it on an existing row,
  and each row shows a small pixel marker (a bordered square whose bar grows with
  the level, one block low, two normal, three high, in a matching colour). The
  level is stored with the todo, so it survives a reload; todos saved before
  priorities existed load unchanged and count as normal.
- Delete: the Delete button on each row
- Clear all: the Clear all button at the bottom removes every todo, matching the
  search filter or not. It asks for confirmation first, and it is hidden while the
  list is empty.
- Search: the search box filters the list by text as you type (case-insensitive
  substring match). Rows are hidden in place rather than re-rendered, so typing a
  query never disturbs an edit in progress or the focus in the box. Clear empties
  it, Escape in the box does the same, and the status line reports how many rows
  are showing. Adding a todo that does not match the active filter clears the
  filter so the new row is never invisible.
- Slash-focus: pressing `/` anywhere on the page focuses the search box, unless
  you are already typing in an input. No need to reach for the mouse.
- Sort: the Sort menu orders the list by creation date (newest or oldest first)
  or last-updated date (newest or oldest first). Every todo stores when it was
  created and when it was last changed (text edits and done/undone toggles bump
  the updated time), the choice is remembered in `localStorage`, and the sort is
  display-only: the saved data keeps insertion order. Hovering a row shows its
  created/updated timestamps as a tooltip. Todos saved before timestamps existed
  are not lost: their creation time is recovered from the old id and they keep
  insertion order when it cannot be.
Merge test A.
