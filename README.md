# Prefill Todos

A basic client-side todo app: plain HTML, CSS and JavaScript with no build step or
dependencies. Todos are stored only in this browser via `localStorage`.

The interface is deliberately **pixelated**: square corners, chunky 3px borders, hard
offset shadows, a dithered checkerboard background, no font smoothing, and a hand-plotted
5×5 pixel checkbox tick. All of it is CSS plus one tiny inline SVG, so there are no
webfonts or image files to load.

## Project Structure

```
├── index.html     # Page structure (form, search, sort, list, bulk actions)
├── styles.css     # Pixel-art styling, responsive layout, custom checkbox/sort arrow
├── app.js         # All application logic (IIFE, no framework)
└── README.md      # This file
```

## Architecture

```mermaid
flowchart TD
    subgraph User["User"]
        A1[Type & Add]
        A2[Search / Clear]
        A3[Sort select]
        A4[Click checkbox]
        A5[Click Edit]
        A6[Click Delete]
        A7[Click Clear all]
    end

    subgraph UI["Browser UI (DOM)"]
        B1["#new-todo-form + input"]
        B2["#search-input + #search-clear"]
        B3["#sort-select"]
        B4["#todo-list"]
        B5["#empty-state / #todo-count"]
        B6["#clear-all"]
    end

    subgraph App["app.js (IIFE)"]
        C1["addTodo(text)"]
        C2["setQuery(value) / applyFilter()"]
        C3["setSort(value) / sortedTodos()"]
        C4["toggleTodo(id)"]
        C5["renderItem(todo) / render()"]
        C6["updateTodo(id, text)"]
        C7["deleteTodo(id)"]
        C8["clearAllTodos()"]
    end

    subgraph Storage["localStorage"]
        D1["todos (JSON array)"]
        D2["todos-sort (sort mode)"]
    end

    A1 -->|submit| B1 --> C1
    A2 -->|input / click| B2 --> C2
    A3 -->|change| B3 --> C3
    A4 -->|change| B4 --> C4
    A5 -->|click| B4 --> C5 --> C6
    A6 -->|click| B4 --> C7
    A7 -->|click| B6 --> C8

    C1 -->|save()| D1
    C3 -->|saveSort()| D2
    C4 -->|save()| D1
    C6 -->|save()| D1
    C7 -->|save()| D1
    C8 -->|save()| D1

    D1 -->|load()| C5
    D2 -->|loadSort()| C3

    C5 --> B4
    C5 --> B5
    C2 --> B4
    C2 --> B5
    C3 --> B4
```

## Technology Stack

- **Language** – Plain ES5 JavaScript (IIFE pattern, no transpilation)
- **Markup** – Semantic HTML5 with ARIA labels
- **Styling** – CSS custom properties, conic-gradient checkerboard, inline SVG data URIs
- **Persistence** – `window.localStorage` (gracefully degrades when unavailable)
- **No frameworks, no build tools, no external assets**

## Run

Open `index.html` in a browser, or serve the folder:

```sh
python3 -m http.server 8000   # then visit http://localhost:8000
```

## Features

### Create
Type in the input and press **Add** (or **Enter**). The new todo is stored immediately.

### Read
The list is rendered from `localStorage`, so todos survive page reloads.

### Update
- **Toggle done** – Click the checkbox. The strikethrough and muted colour update at once.
- **Edit text** – Click **Edit** on any row. The input appears in place with the current
  text. Press **Enter** to save, **Escape** to cancel, or use the Save / Cancel buttons.
  An unchanged text does not bump the "updated" timestamp.

### Delete
The **Delete** button on each row removes that todo.

### Clear All
The **Clear all** button at the bottom removes every todo (respecting or ignoring the
active search filter — it always removes everything). It asks for confirmation first, and
it is hidden while the list is empty.

### Search
The search box filters the list by text as you type (case-insensitive substring match).
Rows are hidden in place rather than re-rendered, so typing a query never disturbs an
edit in progress or the focus in the box. The **Clear** button empties the search; the
**Escape** key does the same. The status line reports how many rows are showing. Adding a
todo that does not match the active filter clears the filter so the new row is never
invisible.

### Sort
The **Sort** menu orders the list by creation date (newest or oldest first) or
last-updated date (newest or oldest first). Every todo stores when it was created and
when it was last changed (text edits and done/undone toggles bump the updated time). The
choice is remembered in `localStorage`, and the sort is display-only: the saved data
keeps insertion order. Hovering a row shows its created/updated timestamps as a tooltip.
Todos saved before timestamps existed are not lost: their creation time is recovered from
the old id and they keep insertion order when it cannot be determined.

## Styling Highlights

- **Colours** – Defined as CSS custom properties (`--ink`, `--paper`, `--panel`, etc.)
- **Checkerboard** – A `conic-gradient` draws the 8px dither pattern, no image needed
- **Checkbox tick** – A 5×5 pixel grid in an inline SVG, scaled 4× with `image-rendering: pixelated`
- **Sort arrow** – A 7×4 pixel down-arrow inline SVG replaces the native `<select>` arrow
- **Buttons** – Hard offset `box-shadow` with `translate` nudges on hover/active for a clicky feel
- **Responsive** – A single `@media (max-width: 26rem)` breakpoint tightens spacing on small screens
- **Accessibility** – ARIA labels, `:focus-visible` outlines, semantic structure
