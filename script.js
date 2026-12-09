// ---------- Data ----------
// Single source of truth. Never edit the DOM cards directly:
// change this array, then call render().
const STATUSES = ["todo", "doing", "done"]; // left-to-right order

let tasks = [
  { id: 1, title: "Design database schema",  priority: "high",   status: "todo",  due: "9 Dec" },
  { id: 2, title: "Write project README",    priority: "low",    status: "todo",  due: "14 Dec" },
  { id: 3, title: "Build login page",        priority: "high",   status: "doing", due: "8 Dec" },
  { id: 4, title: "Revise DAA assignment",   priority: "medium", status: "doing", due: "10 Dec" },
  { id: 5, title: "Set up GitHub repository", priority: "low",   status: "done",  due: "4 Dec" },
];

// ---------- DOM references ----------
const form = document.getElementById("task-form");
const titleInput = document.getElementById("task-input");
const prioritySelect = document.getElementById("priority-select");
const board = document.querySelector(".board");
const searchInput = document.getElementById("task-search");
let draggedTaskId = null;

// ---------- Rendering ----------
function capitalise(word) {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

function createCard(task) {
  const index = STATUSES.indexOf(task.status);

  const card = document.createElement("article");
  card.className = "task-card";
  card.draggable = true;
  card.dataset.id = task.id;

  const title = document.createElement("h3");
  title.className = "task-title";
  title.textContent = task.title; // textContent keeps user input safe
  title.dataset.id = task.id;
  title.title = "Double-click to edit";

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

function render() {
  document.querySelectorAll(".column").forEach((column) => {
    const status = column.dataset.status;
    const list = column.querySelector(".task-list");
    const columnTasks = tasks.filter((task) => task.status === status);

    list.innerHTML = ""; // clear, then rebuild from data
    columnTasks.forEach((task) => list.append(createCard(task)));

    column.querySelector(".task-count").textContent = columnTasks.length;
  });
  applySearch();
}

// ---------- Actions (they change data, then re-render) ----------
function addTask(title, priority) {
  tasks.push({ id: Date.now(), title, priority, status: "todo", due: "" });
  render();
}

function moveTask(id, direction) {
  const task = tasks.find((t) => t.id === id);
  if (!task) return;
  const newIndex = STATUSES.indexOf(task.status) + direction;
  if (newIndex < 0 || newIndex >= STATUSES.length) return;
  task.status = STATUSES[newIndex];
  render();
}

function deleteTask(id) {
  const task = tasks.find((t) => t.id === id);
  if (!task) return;
  if (confirm(`Delete "${task.title}"?`)) {
    tasks = tasks.filter((t) => t.id !== id);
    render();
  }
}

function editTaskTitle(titleElement) {
  const task = tasks.find((t) => t.id === Number(titleElement.dataset.id));
  if (!task) return;

  const input = document.createElement("input");
  input.type = "text";
  input.className = "task-title-input";
  input.setAttribute("aria-label", "Task title");
  input.value = task.title;

  const save = () => {
    const newTitle = input.value.trim();
    if (newTitle) task.title = newTitle;
    render();
  };

  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      input.blur();
    } else if (event.key === "Escape") {
      input.removeEventListener("blur", save);
      render();
    }
  });
  input.addEventListener("blur", save, { once: true });

  titleElement.replaceWith(input);
  input.focus();
  input.select();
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
board.addEventListener("dblclick", (event) => {
  const title = event.target.closest(".task-title");
  if (title) editTaskTitle(title);
});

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

function applySearch() {
  const query = searchInput.value.trim().toLowerCase();
  document.querySelectorAll(".task-card").forEach((card) => {
    const task = tasks.find((item) => item.id === Number(card.dataset.id));
    const matches = !query || task?.title.toLowerCase().includes(query);
    card.classList.toggle("is-hidden", !matches);
  });

  document.querySelectorAll(".column").forEach((column) => {
    const visibleCards = [...column.querySelectorAll(".task-card")]
      .filter((card) => !card.classList.contains("is-hidden")).length;
    column.querySelector(".task-count").textContent = query
      ? visibleCards
      : tasks.filter((task) => task.status === column.dataset.status).length;
  });
}

searchInput.addEventListener("input", applySearch);

board.addEventListener("dragstart", (event) => {
  const card = event.target.closest(".task-card");
  if (!card) return;
  draggedTaskId = Number(card.dataset.id);
  card.classList.add("dragging");
  event.dataTransfer.effectAllowed = "move";
});

board.addEventListener("dragend", (event) => {
  const card = event.target.closest(".task-card");
  if (card) card.classList.remove("dragging");
  document.querySelectorAll(".column").forEach((column) => column.classList.remove("drag-over"));
  draggedTaskId = null;
});

board.addEventListener("dragover", (event) => {
  const column = event.target.closest(".column");
  if (!column) return;
  event.preventDefault();
  document.querySelectorAll(".column").forEach((item) => item.classList.remove("drag-over"));
  column.classList.add("drag-over");
});

board.addEventListener("dragleave", (event) => {
  const column = event.target.closest(".column");
  if (column && !column.contains(event.relatedTarget)) {
    column.classList.remove("drag-over");
  }
});

board.addEventListener("drop", (event) => {
  const column = event.target.closest(".column");
  if (!column || draggedTaskId === null) return;
  event.preventDefault();

  const task = tasks.find((item) => item.id === draggedTaskId);
  if (task) {
    task.status = column.dataset.status;
    render();
  }
});

// ---------- Start ----------
render();
