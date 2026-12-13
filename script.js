// ---------- Data ----------
// Single source of truth. Never edit the DOM cards directly:
// change this array, save it, then call render().
const STATUSES = ["todo", "doing", "done"]; // left-to-right order
const STORAGE_KEY = "kanban-tasks";
const PRIORITIES = ["low", "medium", "high"];
const ENGLISH_SAMPLE_TASKS = [
  "Review the project proposal",
  "Update the team documentation",
  "Prepare for the weekly meeting",
  "Reply to customer emails",
  "Organize the design files",
  "Test the latest release",
  "Plan the next sprint",
  "Fix the reported login issue",
  "Book the meeting room",
  "Review pull requests",
  "Update the project roadmap",
  "Clean up the backlog",
  "Create presentation slides",
  "Check the monthly reports",
  "Schedule a user interview",
  "Write release notes",
];

let tasks = loadTasks();

// View state (filters). Not saved: it only changes what is shown.
const filters = { search: "", priority: "all" };

// ---------- DOM references ----------
const form = document.getElementById("task-form");
const titleInput = document.getElementById("task-input");
const prioritySelect = document.getElementById("priority-select");
const board = document.querySelector(".board");
const searchInput = document.getElementById("search-input");
const filterSelect = document.getElementById("filter-select");
const importBtn = document.getElementById("import-btn");
const clearBtn = document.getElementById("clear-btn");
const statusMessage = document.getElementById("status-message");

// ---------- Storage ----------
function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch (error) {
    console.error("Could not save tasks:", error);
  }
}

function loadTasks() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch (error) {
    return []; // corrupted data -> start empty
  }
}

// ---------- Rendering ----------
function capitalise(word) {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

function createButton(action, label, ariaLabel, id, disabled) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = `action-btn action-${action}`;
  btn.dataset.action = action;
  btn.dataset.id = id;
  btn.textContent = label;
  btn.setAttribute("aria-label", ariaLabel);
  btn.disabled = disabled;
  return btn;
}

function createCard(task) {
  const index = STATUSES.indexOf(task.status);

  const card = document.createElement("article");
  card.className = "task-card";

  const title = document.createElement("h3");
  title.className = "task-title";
  title.textContent = task.title; // textContent keeps user input safe

  const meta = document.createElement("div");
  meta.className = "task-meta";

  const priority = document.createElement("span");
  priority.className = `priority priority-${task.priority}`;
  priority.textContent = capitalise(task.priority);

  const due = document.createElement("span");
  due.className = "due-date";
  due.textContent = task.due ? `Due ${task.due}` : "No due date";

  meta.append(priority, due);

  const actions = document.createElement("div");
  actions.className = "task-actions";
  actions.append(
    createButton("left", "←", "Move left", task.id, index === 0),
    createButton("right", "→", "Move right", task.id, index === STATUSES.length - 1),
    createButton("delete", "Delete", "Delete task", task.id, false)
  );

  card.append(title, meta, actions);
  return card;
}

function matchesFilters(task) {
  const matchesSearch = task.title.toLowerCase().includes(filters.search.toLowerCase());
  const matchesPriority = filters.priority === "all" || task.priority === filters.priority;
  return matchesSearch && matchesPriority;
}

function render() {
  const isFiltering = filters.search.trim() !== "" || filters.priority !== "all";

  document.querySelectorAll(".column").forEach((column) => {
    const status = column.dataset.status;
    const list = column.querySelector(".task-list");
    const columnTasks = tasks.filter((task) => task.status === status);
    const visibleTasks = columnTasks.filter(matchesFilters);

    list.innerHTML = ""; // clear, then rebuild from data
    visibleTasks.forEach((task) => list.append(createCard(task)));
    if (visibleTasks.length === 0) {
      const empty = document.createElement("p");
      empty.className = "empty-state";
      empty.textContent = isFiltering
        ? "No tasks match your filters"
        : "Drop a task here";
      list.append(empty);
    }

    // "(2)" normally, "(1 of 3)" while a filter hides some cards
    column.querySelector(".task-count").textContent = isFiltering
      ? `(${visibleTasks.length} of ${columnTasks.length})`
      : `(${columnTasks.length})`;
  });
}

function showStatus(message, isError = false) {
  statusMessage.textContent = message;
  statusMessage.classList.toggle("is-error", isError);
}

// ---------- Actions (change data -> save -> render) ----------
function addTask(title, priority) {
  tasks.push({ id: Date.now(), title, priority, status: "todo", due: "" });
  saveTasks();
  render();
}

function moveTask(id, direction) {
  const task = tasks.find((t) => t.id === id);
  if (!task) return;
  const newIndex = STATUSES.indexOf(task.status) + direction;
  if (newIndex < 0 || newIndex >= STATUSES.length) return;
  task.status = STATUSES[newIndex];
  saveTasks();
  render();
}

function deleteTask(id) {
  const task = tasks.find((t) => t.id === id);
  if (!task) return;
  if (confirm(`Delete "${task.title}"?`)) {
    tasks = tasks.filter((t) => t.id !== id);
    saveTasks();
    render();
  }
}

function clearBoard() {
  if (tasks.length === 0) {
    showStatus("The board is already empty.");
    return;
  }
  if (confirm(`Remove all ${tasks.length} tasks? This cannot be undone.`)) {
    tasks = [];
    saveTasks();
    render();
    showStatus("Board cleared.");
  }
}

async function importSampleTasks() {
  importBtn.disabled = true;
  importBtn.textContent = "Importing...";
  showStatus("Importing...");

  try {
    const shuffledTasks = [...ENGLISH_SAMPLE_TASKS];
    for (let i = shuffledTasks.length - 1; i > 0; i -= 1) {
      const randomIndex = Math.floor(Math.random() * (i + 1));
      [shuffledTasks[i], shuffledTasks[randomIndex]] =
        [shuffledTasks[randomIndex], shuffledTasks[i]];
    }

    const imported = shuffledTasks.slice(0, 5).map((title, i) => ({
      id: Date.now() + i, // unique ids, even for several items at once
      title,
      priority: i < PRIORITIES.length
        ? PRIORITIES[i]
        : PRIORITIES[Math.floor(Math.random() * PRIORITIES.length)],
      status: STATUSES[i % STATUSES.length],
      due: "",
    }));

    tasks.push(...imported);
    saveTasks();
    render();
    showStatus(`Imported ${imported.length} sample tasks.`);
  } catch (error) {
    console.error("Import failed:", error);
    showStatus("Couldn't import tasks. Check your internet connection and try again.", true);
  } finally {
    importBtn.disabled = false;
    importBtn.textContent = "Import sample tasks";
  }
}

// ---------- Events ----------
form.addEventListener("submit", (event) => {
  event.preventDefault();
  const title = titleInput.value.trim();
  if (!title) return; // ignore empty titles
  addTask(title, prioritySelect.value);
  form.reset();
  prioritySelect.value = "medium";
  titleInput.focus();
});

// One listener for the whole board (event delegation)
board.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;

  const id = Number(button.dataset.id);
  switch (button.dataset.action) {
    case "left":   moveTask(id, -1); break;
    case "right":  moveTask(id, +1); break;
    case "delete": deleteTask(id);   break;
  }
});

searchInput.addEventListener("input", () => {
  filters.search = searchInput.value;
  render(); // filters only change the view, never the saved data
});

filterSelect.addEventListener("change", () => {
  filters.priority = filterSelect.value;
  render();
});

importBtn.addEventListener("click", importSampleTasks);
clearBtn.addEventListener("click", clearBoard);

// ---------- Start ----------
render();
