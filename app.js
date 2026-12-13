
document.addEventListener("DOMContentLoaded", () => {
  const STORAGE_KEY = "vi-notes-tasks";

  let tasks = [];

  try {
    tasks = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    tasks = [];
  }

  const today = new Date().toLocaleDateString("en-CA");
  let editingTaskId = null;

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
      <h2 id="form-heading">Add a little task ♡</h2>

      <label for="task-title">What would you like to remember?</label>
      <input id="task-title" type="text"
        placeholder="Write your task here..."
        required maxlength="150">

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
  const formHeading = document.getElementById("form-heading");
  const saveButton = form.querySelector(".save-button");
  const showButton = document.getElementById("show-task-form");

  function closeForm() {
    form.reset();
    editingTaskId = null;
    formHeading.textContent = "Add a little task ♡";
    saveButton.textContent = "Save task ♡";
    dateField.hidden = false;
    form.hidden = true;
    showButton.hidden = false;
  }

  showButton.addEventListener("click", () => {
    editingTaskId = null;
    form.reset();
    formHeading.textContent = "Add a little task ♡";
    saveButton.textContent = "Save task ♡";
    dateField.hidden = false;
    form.hidden = false;
    showButton.hidden = true;
    titleInput.focus();
  });

  document.getElementById("cancel-task").addEventListener("click", closeForm);

  typeInput.addEventListener("change", () => {
    dateField.hidden = typeInput.value === "long";
  });

  form.addEventListener("submit", event => {
    event.preventDefault();

    const title = titleInput.value.trim();
    if (!title) return;

    const type = typeInput.value;
    const dueDate = type === "short" ? (dateInput.value || today) : "";

    if (editingTaskId) {
      const task = tasks.find(task => task.id === editingTaskId);

      if (task) {
        task.title = title;
        task.type = type;
        task.dueDate = dueDate;
      }
    } else {
      tasks.push({
        id: crypto.randomUUID(),
        title,
        type,
        dueDate,
        completed: false,
        createdAt: new Date().toISOString()
      });
    }

    saveTasks();
    closeForm();
    renderTasks();
  });

  // Edit an existing task
  function editTask(task) {
    editingTaskId = task.id;
    titleInput.value = task.title;
    typeInput.value = task.type;
    dateInput.value = task.dueDate || "";
    dateField.hidden = task.type === "long";

    formHeading.textContent = "Edit your little task ♡";
    saveButton.textContent = "Save changes ♡";
    form.hidden = false;
    showButton.hidden = true;

    titleInput.focus();
    form.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  // Delete a task
  function deleteTask(task) {
    const confirmed = confirm(
      "Are you sure you want to permanently delete this task? ♡"
    );

    if (!confirmed) return;

    tasks = tasks.filter(item => item.id !== task.id);
    saveTasks();
    renderTasks();
  }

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
    renderGroup(lists.history, completed, "Your completed tasks will be here. ♡", true);

    renderCalendar();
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
        date.textContent = new Date(task.dueDate + "T12:00:00")
          .toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric"
          });
        info.appendChild(date);
      }

      const actions = document.createElement("div");
      actions.className = "task-actions";

      if (isHistory) {
        const restoreButton = document.createElement("button");
        restoreButton.className = "task-action";
        restoreButton.textContent = "Restore ↶";

        restoreButton.addEventListener("click", () => {
          task.completed = false;
          saveTasks();
          renderTasks();
        });

        actions.appendChild(restoreButton);
      } else {
        const editButton = document.createElement("button");
        editButton.className = "task-edit-action";
        editButton.textContent = "Edit";

        editButton.addEventListener("click", () => editTask(task));

        const completeButton = document.createElement("button");
        completeButton.className = "task-action";
        completeButton.textContent = "♡";
        completeButton.setAttribute("aria-label", "Complete task");

        completeButton.addEventListener("click", () => {
          task.completed = true;
          task.completedAt = new Date().toISOString();
          saveTasks();
          renderTasks();
        });

        actions.append(editButton, completeButton);
      }

      const deleteButton = document.createElement("button");
      deleteButton.className = "task-delete-action";
      deleteButton.textContent = "Delete";
      deleteButton.addEventListener("click", () => deleteTask(task));

      actions.appendChild(deleteButton);
      card.append(info, actions);
      container.appendChild(card);
    });
  }


  // Monthly calendar
  const calendarGrid = document.getElementById("calendar-grid");
  const calendarMonth = document.getElementById("calendar-month");
  const selectedDateTasks = document.getElementById("selected-date-tasks");
  const previousMonthButton = document.getElementById("previous-month");
  const nextMonthButton = document.getElementById("next-month");

  let calendarDate = new Date();
  let selectedDate = today;

  function localDateKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function renderCalendar() {
    if (!calendarGrid) return;

    calendarGrid.replaceChildren();

    calendarMonth.textContent = calendarDate.toLocaleDateString("en-US", {
      month: "long",
      year: "numeric"
    });

    ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].forEach(day => {
      const heading = document.createElement("div");
      heading.className = "calendar-weekday";
      heading.textContent = day;
      calendarGrid.appendChild(heading);
    });

    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    for (let i = 0; i < firstDay; i++) {
      const empty = document.createElement("div");
      empty.className = "calendar-empty";
      calendarGrid.appendChild(empty);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month, day);
      const dateKey = localDateKey(date);

      const dayButton = document.createElement("button");
      dayButton.type = "button";
      dayButton.className = "calendar-day";
      dayButton.textContent = day;
      dayButton.setAttribute("aria-label", date.toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric"
      }));

      if (dateKey === today) {
        dayButton.classList.add("is-today");
      }

      if (dateKey === selectedDate) {
        dayButton.classList.add("is-selected");
      }

      const hasTasks = tasks.some(task =>
        !task.completed &&
        task.type === "short" &&
        task.dueDate === dateKey
      );

      if (hasTasks) {
        dayButton.classList.add("has-tasks");
      }

      dayButton.addEventListener("click", () => {
        selectedDate = dateKey;
        renderCalendar();
      });

      calendarGrid.appendChild(dayButton);
    }

    renderSelectedDateTasks();
  }

  function renderSelectedDateTasks() {
    if (!selectedDateTasks) return;

    selectedDateTasks.replaceChildren();

    const heading = document.createElement("h3");
    heading.className = "selected-date-heading";
    heading.textContent = new Date(selectedDate + "T12:00:00")
      .toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric"
      });

    selectedDateTasks.appendChild(heading);

    const dayTasks = tasks.filter(task =>
      !task.completed &&
      task.type === "short" &&
      task.dueDate === selectedDate
    );

    if (dayTasks.length === 0) {
      const message = document.createElement("p");
      message.className = "calendar-empty-message";
      message.textContent = "Nothing planned for this day yet. ♡";
      selectedDateTasks.appendChild(message);
    } else {
      dayTasks.forEach(task => {
        const item = document.createElement("div");
        item.className = "calendar-task";
        item.textContent = "♡ " + task.title;
        selectedDateTasks.appendChild(item);
      });
    }

    const addButton = document.createElement("button");
    addButton.type = "button";
    addButton.className = "calendar-add-button";
    addButton.textContent = "+ Add a task for this day";

    addButton.addEventListener("click", () => {
      showButton.click();
      dateInput.value = selectedDate;
      form.scrollIntoView({ behavior: "smooth", block: "center" });
      titleInput.focus();
    });

    selectedDateTasks.appendChild(addButton);
  }

if (previousMonthButton && nextMonthButton) {
  previousMonthButton.addEventListener("click", () => {
    calendarDate.setMonth(calendarDate.getMonth() - 1);
    renderCalendar();
  });

  nextMonthButton.addEventListener("click", () => {
    calendarDate.setMonth(calendarDate.getMonth() + 1);
    renderCalendar();
  });
}
  
  // Brain Dump - automatic notes saving
  const notesSection = document.getElementById("notes");

  if (notesSection) {
    const notesStorageKey = "vi-notes-brain-dump";

    let savedNotes = "";

    try {
      savedNotes = localStorage.getItem(notesStorageKey) || "";
    } catch {
      savedNotes = "";
    }

    const notesArea = document.createElement("textarea");
    notesArea.className = "brain-dump-input";
    notesArea.placeholder = "Let your thoughts wander here... ♡";
    notesArea.setAttribute("aria-label", "Brain Dump notes");
    notesArea.rows = 9;
    notesArea.value = savedNotes;

    const saveStatus = document.createElement("p");
    saveStatus.className = "notes-save-status";
    saveStatus.textContent = "Your thoughts have a home here. ♡";

    const notesContainer = document.createElement("div");
    notesContainer.className = "brain-dump-container";

    notesContainer.append(notesArea, saveStatus);

    const notesPlaceholder = notesSection.querySelector(".empty-state");

    if (notesPlaceholder) {
      notesPlaceholder.replaceWith(notesContainer);
    } else {
      notesSection.appendChild(notesContainer);
    }

    notesArea.addEventListener("input", () => {
      try {
        localStorage.setItem(notesStorageKey, notesArea.value);
        saveStatus.textContent = "Saved ♡";
      } catch {
        saveStatus.textContent = "Couldn't save notes. Please check your browser storage.";
      }
    });
  }


  // Monthly calendar
  const calendarGrid = document.getElementById("calendar-grid");
  const calendarMonthLabel = document.getElementById("calendar-month");
  const selectedDateTasks = document.getElementById("selected-date-tasks");

  let calendarDate = new Date();
  calendarDate.setDate(1);

  let selectedDate = today;

  function formatDateKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function renderCalendar() {
    if (!calendarGrid || !calendarMonthLabel) return;

    calendarMonthLabel.textContent = calendarDate.toLocaleDateString("en-US", {
      month: "long",
      year: "numeric"
    });

    calendarGrid.replaceChildren();

    ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].forEach(day => {
      const heading = document.createElement("div");
      heading.className = "calendar-weekday";
      heading.textContent = day;
      calendarGrid.appendChild(heading);
    });

    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    for (let i = 0; i < firstDay; i++) {
      const blank = document.createElement("div");
      blank.className = "calendar-empty";
      calendarGrid.appendChild(blank);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month, day);
      const dateKey = formatDateKey(date);

      const dayTasks = tasks.filter(task =>
        !task.completed &&
        task.type === "short" &&
        task.dueDate === dateKey
      );

      const dayButton = document.createElement("button");
      dayButton.type = "button";
      dayButton.className = "calendar-day";
      dayButton.textContent = day;

      if (dateKey === today) {
        dayButton.classList.add("is-today");
      }

      if (dateKey === selectedDate) {
        dayButton.classList.add("is-selected");
      }

      if (dayTasks.length > 0) {
        dayButton.classList.add("has-tasks");

        const heart = document.createElement("span");
        heart.className = "calendar-heart";
        heart.textContent = "♥";
        dayButton.appendChild(heart);
      }

      dayButton.addEventListener("click", () => {
        selectedDate = dateKey;
        renderCalendar();
      });

      calendarGrid.appendChild(dayButton);
    }

    renderSelectedDateTasks();
  }

  function renderSelectedDateTasks() {
    if (!selectedDateTasks) return;

    selectedDateTasks.replaceChildren();

    const heading = document.createElement("h3");
    heading.textContent =
      new Date(selectedDate + "T12:00:00").toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric"
      });

    selectedDateTasks.appendChild(heading);

    const dayTasks = tasks.filter(task =>
      !task.completed &&
      task.type === "short" &&
      task.dueDate === selectedDate
    );

    if (dayTasks.length === 0) {
      const emptyMessage = document.createElement("p");
      emptyMessage.textContent = "Nothing planned for this day. ♡";
      selectedDateTasks.appendChild(emptyMessage);
    } else {
      dayTasks.forEach(task => {
        const taskLine = document.createElement("p");
        taskLine.className = "calendar-task";
        taskLine.textContent = "♡ " + task.title;
        selectedDateTasks.appendChild(taskLine);
      });
    }

    const addButton = document.createElement("button");
    addButton.type = "button";
    addButton.className = "calendar-add-button";
    addButton.textContent = "+ Add a task for this day";

    addButton.addEventListener("click", () => {
      showButton.click();
      typeInput.value = "short";
      dateField.hidden = false;
      dateInput.value = selectedDate;
    });

    selectedDateTasks.appendChild(addButton);
  }

  document.getElementById("previous-month")?.addEventListener("click", () => {
    calendarDate.setMonth(calendarDate.getMonth() - 1);
    renderCalendar();
  });

  document.getElementById("next-month")?.addEventListener("click", () => {
    calendarDate.setMonth(calendarDate.getMonth() + 1);
    renderCalendar();
  });

  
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

// Bottom navigation - active section indicator
const navItems = document.querySelectorAll(".nav-item");

const pageSections = document.querySelectorAll(
  "#today, #upcoming, #goals, #notes, #history"
);

function updateActiveNavigation() {
  let currentSection = "today";

  const scrollPosition = window.scrollY + window.innerHeight * 0.35;

  pageSections.forEach((section) => {
    if (section.offsetTop <= scrollPosition) {
      currentSection = section.id;
    }
  });

  navItems.forEach((item) => {
    const isActive = item.getAttribute("href") === `#${currentSection}`;

    item.classList.toggle("active", isActive);

    if (isActive) {
      item.setAttribute("aria-current", "location");
    } else {
      item.removeAttribute("aria-current");
    }
  });
}

navItems.forEach((item) => {
  item.addEventListener("click", () => {
    const target = document.querySelector(item.getAttribute("href"));

    if (target) {
      navItems.forEach((navItem) => {
        navItem.classList.remove("active");
        navItem.removeAttribute("aria-current");
      });

      item.classList.add("active");
      item.setAttribute("aria-current", "location");
    }
  });
});

window.addEventListener("scroll", updateActiveNavigation);
window.addEventListener("load", updateActiveNavigation);

updateActiveNavigation();
