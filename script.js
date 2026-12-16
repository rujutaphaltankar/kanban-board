// ---------- Data ----------
// Single source of truth. Never edit the DOM cards directly:
// change this array, save it, then call render().
const STATUSES = ["todo", "doing", "done"]; // left-to-right order
const STORAGE_KEY = "kanban-tasks";
const SAMPLE_TASKS = [
  { title: "Review the project requirements", priority: "high", status: "todo" },
  { title: "Create the homepage wireframe", priority: "medium", status: "todo" },
  { title: "Build the task card component", priority: "high", status: "doing" },
  { title: "Test navigation and filters", priority: "medium", status: "doing" },
  { title: "Set up the project repository", priority: "low", status: "done" },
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
const dueInput = document.getElementById("due-input");
const progressText = document.getElementById("progress-text");
const progressFill = document.getElementById("progress-fill");
const progressTrack = document.querySelector(".progress-track");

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

// Due dates are stored as "YYYY-MM-DD" strings (what <input type="date"> gives us).
// Anything else (old data, empty) counts as "no due date".
function isValidDate(value) {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function todayISO() {
  const now = new Date();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${mm}-${dd}`;
}

function formatDate(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  const options = { day: "numeric", month: "short" };
  if (y !== new Date().getFullYear()) options.year = "numeric";
  return date.toLocaleDateString("en-GB", options);
}

// Overdue = has a due date in the past and is not finished yet
function isOverdue(task) {
  return isValidDate(task.due) && task.due < todayISO() && task.status !== "done";
}

function createCard(task) {
  const index = STATUSES.indexOf(task.status);

  const card = document.createElement("article");
  card.className = "task-card";
  card.draggable = true;
  card.dataset.id = task.id;
  if (isOverdue(task)) card.classList.add("is-overdue");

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
  if (!isValidDate(task.due)) {
    due.textContent = "No due date";
  } else if (isOverdue(task)) {
    due.textContent = `⚠ Overdue: ${formatDate(task.due)}`;
  } else {
    due.textContent = `Due ${formatDate(task.due)}`;
  }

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
      const empty = document.createElement("div");
      empty.className = "empty-state";
      empty.textContent = isFiltering ? "No matching tasks" : "Drop a task here";
      list.append(empty);
    }

    // "(2)" normally, "(1 of 3)" while a filter hides some cards
    column.querySelector(".task-count").textContent = isFiltering
      ? `(${visibleTasks.length} of ${columnTasks.length})`
      : `(${columnTasks.length})`;
  });

  updateProgress();
}

// Percentage of ALL tasks (ignoring filters) that are in Done
function updateProgress() {
  const doneCount = tasks.filter((t) => t.status === "done").length;
  const percent = tasks.length === 0 ? 0 : Math.round((doneCount / tasks.length) * 100);
  progressText.textContent = `${percent}% done (${doneCount} of ${tasks.length})`;
  progressFill.style.width = `${percent}%`;
  progressTrack.setAttribute("aria-valuenow", percent);
}

function showStatus(message, isError = false) {
  statusMessage.textContent = message;
  statusMessage.classList.toggle("is-error", isError);
}

// ---------- Actions (change data -> save -> render) ----------
function addTask(title, priority, due) {
  tasks.push({ id: Date.now(), title, priority, status: "todo", due });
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

function setStatus(id, status) {
  const task = tasks.find((t) => t.id === id);
  if (!task || task.status === status || !STATUSES.includes(status)) return;
  task.status = status;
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
    const imported = SAMPLE_TASKS.map((item, i) => ({
      id: Date.now() + i,
      title: item.title,
      priority: item.priority,
      status: item.status,
      due: "",
    }));

    tasks.push(...imported);
    saveTasks();
    render();
    showStatus(`Imported ${imported.length} sample tasks.`);
  } catch (error) {
    console.error("Import failed:", error);
    showStatus("Couldn't import the sample tasks. Please try again.", true);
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
  addTask(title, prioritySelect.value, dueInput.value);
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

// ---------- Drag and drop (mouse/trackpad; phones use the arrow buttons) ----------
board.addEventListener("dragstart", (event) => {
  const card = event.target.closest(".task-card");
  if (!card) return;
  event.dataTransfer.setData("text/plain", card.dataset.id);
  event.dataTransfer.effectAllowed = "move";
  card.classList.add("is-dragging");
});

board.addEventListener("dragend", () => {
  document.querySelectorAll(".is-dragging").forEach((el) => el.classList.remove("is-dragging"));
  document.querySelectorAll(".drag-over").forEach((el) => el.classList.remove("drag-over"));
});

document.querySelectorAll(".column").forEach((column) => {
  column.addEventListener("dragover", (event) => {
    event.preventDefault(); // without this, drop never fires
    event.dataTransfer.dropEffect = "move";
    column.classList.add("drag-over");
  });

  column.addEventListener("dragleave", (event) => {
    // dragleave also fires when moving over child elements; ignore those
    if (!column.contains(event.relatedTarget)) {
      column.classList.remove("drag-over");
    }
  });

  column.addEventListener("drop", (event) => {
    event.preventDefault();
    column.classList.remove("drag-over");
    const id = Number(event.dataTransfer.getData("text/plain"));
    setStatus(id, column.dataset.status);
  });
});

importBtn.addEventListener("click", importSampleTasks);
clearBtn.addEventListener("click", clearBoard);

// ---------- Start ----------
render();
