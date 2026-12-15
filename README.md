# Taskboard – Kanban Board

A Kanban board built with plain HTML, CSS and JavaScript (no frameworks, no build step). Plan tasks across **To Do**, **In Progress** and **Done**, drag them between columns, and keep everything saved in your browser.

**Live demo:** https://rujutaphaltankar.github.io/kanban-board/

![Taskboard screenshot](screenshot.png)

## Features
- Add tasks with a title, priority (Low / Medium / High) and an optional due date
- Drag and drop cards between columns, with a highlight on the column you're hovering
- Arrow buttons on every card to move tasks left or right, so keyboard and phone users can move tasks too
- Delete tasks (with a confirmation) or clear the whole board
- Tasks are saved in `localStorage` and survive page refreshes
- Import 5 sample tasks from the JSONPlaceholder API, with a loading state and a friendly error message
- Live search by title and a filter by priority (these only change the view, never the saved data)
- Overdue tasks are highlighted in a warning colour until they are moved to Done
- Progress bar showing the percentage of tasks in Done
- Responsive: columns stack vertically below 700px

## How to run
No installation needed.

1. Clone the repo: `git clone https://github.com/rujutaphaltankar/kanban-board.git`
2. Open `index.html` in any modern browser.

## Project structure
| File | Purpose |
|---|---|
| `index.html` | Page markup: header, add-task form, toolbar, three columns |
| `style.css` | Layout (CSS Grid), colours via CSS variables, responsive rules |
| `script.js` | `tasks` array as the single source of truth, `render()`, storage, drag and drop, import, filters |

## How it works
All state lives in the `tasks` array. Every action changes the array, calls `saveTasks()` and then `render()`, which rebuilds the cards from the data. One click listener on the board handles all card buttons using `data-id` and `data-action` attributes.

## Notes
- Native HTML5 drag and drop doesn't work on most phones, which is why the arrow buttons are always available.
- Due dates are stored as `YYYY-MM-DD`.

## Deploying (GitHub Pages)
Repo **Settings → Pages → Build and deployment → Deploy from a branch → `main` / `(root)` → Save**. The site appears at the live link above after a minute or two.
