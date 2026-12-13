
document.addEventListener("DOMContentLoaded", () => {
  const STORAGE_KEY = "vi-notes-tasks";

  let tasks = [];

  try {
    tasks = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    tasks = [];
  }

  const today = new Date().toLocaleDateString("en-CA");

  const saveTasks = () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  };

  const main = document.querySelector("main");

  // Add task form
  const formSection = document.createElement("section");
  formSection.className = "add-task-section";

  formSection.innerHTML = `
    <button type="button" id="show-task-form" class="add-task-button">
      + Add a little task ♡
    </button>

    <form id="task-form" class="task-form" hidden>
      <h2>Add a little task ♡</h2>

      <label for="task-title">What would you like to remember?</label>
      <input
        id="task-title"
        type="text"
        placeholder="Write your task here..."
        required
        maxlength="150"
      >

      <label for="task-type">Task category</label>
      <select id="task-type">
        <option value="short">Short-term task</option>
        <option value="long">Long-term goal</option>
      </select>

      <div id="due-date-field">
        <label for="task-date">Due date</label>
        <input id="task-date" type="date">
      </div>

      <div class="form-buttons">
        <button type="submit" class="save-button">Save task ♡</button>
        <button type="button" id="cancel-task" class="cancel-button">Cancel</button>
      </div>
    </form>
  `;

  main.prepend(formSection);

  const form = document.getElementById("task-form");
  const titleInput = document.getElementById("task-title");
  const typeInput = document.getElementById("task-type");
  const dateInput = document.getElementById("task-date");
  const dateField = document.getElementById("due-date-field");

  const showButton = document.getElementById("show-task-form");

  showButton.addEventListener("click", () => {
    form.hidden = false;
    showButton.hidden = true;
    titleInput.focus();
  });

  document.getElementById("cancel-task").addEventListener("click", () => {
    form.reset();
    form.hidden = true;
    showButton.hidden = false;
  });

  typeInput.addEventListener("change", () => {
    dateField.hidden = typeInput.value === "long";
  });

  form.addEventListener("submit", event => {
    event.preventDefault();

    const title = titleInput.value.trim();
    if (!title) return;

    tasks.push({
      id: crypto.randomUUID(),
      title,
      type: typeInput.value,
      dueDate: typeInput.value === "short"
        ? (dateInput.value || today)
        : "",
      completed: false,
      createdAt: new Date().toISOString()
    });

    saveTasks();
    form.reset();
    form.hidden = true;
    showButton.hidden = false;
    renderTasks();
  });

  // Render task lists
  function renderTasks() {
    const lists = {
      today: document.getElementById("today-preview"),
      upcoming: document.querySelector("#upcoming .empty-state"),
      goals: document.getElementById("goals-preview"),
      history: document.querySelector("#history .empty-state")
    };

    Object.values(lists).forEach(list => {
      list.replaceChildren();
      list.classList.remove("empty-state");
      list.classList.add("task-list");
    });

    const active = tasks.filter(task => !task.completed);
    const completed = tasks.filter(task => task.completed);

    const todayTasks = active.filter(
      task => task.type === "short" && task.dueDate <= today
    );

    const upcomingTasks = active.filter(
      task => task.type === "short" && task.dueDate > today
    );

    const goals = active.filter(task => task.type === "long");

    renderGroup(lists.today, todayTasks, "Nothing on today's list just yet. ♡");
    renderGroup(lists.upcoming, upcomingTasks, "No upcoming tasks. Enjoy the breathing room! ♡");
    renderGroup(lists.goals, goals, "Your dreams are waiting to be added. ♡");
    renderGroup(lists.history, completed, "Your completed tasks will live here. ♡", true);
  }

  function renderGroup(container, items, emptyMessage, isHistory = false) {
    if (items.length === 0) {
      const empty = document.createElement("p");
      empty.className = "empty-message";
      empty.textContent = emptyMessage;
      container.appendChild(empty);
      return;
    }

    items.sort((a, b) => (a.dueDate || "").localeCompare(b.dueDate || ""));

    items.forEach(task => {
      const card = document.createElement("div");
      card.className = "task-item";

      const info = document.createElement("div");
      info.className = "task-info";

      const title = document.createElement("span");
      title.className = "task-title";
      title.textContent = task.title;

      info.appendChild(title);

      if (task.dueDate) {
        const date = document.createElement("small");
        date.className = "task-date";
        date.textContent = new Date(
          task.dueDate + "T12:00:00"
        ).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric"
        });
        info.appendChild(date);
      }

      const action = document.createElement("button");
      action.className = "task-action";

      if (isHistory) {
        action.textContent = "Restore ↶";
        action.addEventListener("click", () => {
          task.completed = false;
          saveTasks();
          renderTasks();
        });
      } else {
        action.textContent = "♡";
        action.setAttribute("aria-label", "Complete task");
        action.addEventListener("click", () => {
          task.completed = true;
          task.completedAt = new Date().toISOString();
          saveTasks();
          renderTasks();
        });
      }

      card.append(info, action);
      container.appendChild(card);
    });
  }

  // Set current date
  const dateElement = document.getElementById("current-date");

  if (dateElement) {
    dateElement.textContent =
      new Date().toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric"
      }) + " ♡";
  }

  renderTasks();
});
