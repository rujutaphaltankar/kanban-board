// Behaviour (add, move, delete tasks) comes next week.
// For now, stop the form from reloading the page on submit.
document.getElementById("task-form").addEventListener("submit", (event) => {
  event.preventDefault();
});
