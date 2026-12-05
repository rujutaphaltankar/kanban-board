# Taskboard – Kanban Board (static layout)

A static Kanban board built with plain HTML and CSS. Behaviour (adding, moving and deleting tasks) will be added with JavaScript in the next stage.

## Features so far
- Header with app name and an "Add task" form (text input, priority select, button) – not wired up yet
- Three columns: To Do, In Progress, Done, each with a task count
- Hard-coded sample task cards with title, priority label and due date
- CSS Grid layout (`repeat(3, 1fr)`); columns stack vertically below 700px
- Priority colours defined with CSS variables (`.priority-low`, `.priority-medium`, `.priority-high`)

## Run it
Open `index.html` in any browser. No build step needed.

## Structure
- `index.html` – markup
- `style.css` – layout and styling
- `script.js` – placeholder for next week's logic

## Next
Add, move (drag and drop) and delete tasks, and save them in `localStorage`.
