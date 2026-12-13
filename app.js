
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
    syncToCloud();
  };

    // Current signed-in user for cloud syncing
  let currentUserId = null;
  
  const main = document.querySelector("main");

    // Supabase connection
  const supabaseClient = window.supabase.createClient(
    "https://hfhatlyecajhbmegtybp.supabase.co",
    "sb_publishable_hNHmCUGziqklzuLWUfXgxw_JAU0gv8X"
  );

    // Automatically sync changes to the cloud
  let cloudSyncTimer = null;

  function syncToCloud() {
    if (!currentUserId) return;

    clearTimeout(cloudSyncTimer);

    cloudSyncTimer = setTimeout(async () => {
      const saved = await saveToCloud(currentUserId);

      if (!saved) {
        console.error("Your changes couldn't be synced to the cloud.");
      }
    }, 700);
  }
  
  // Save Vi Notes data to Supabase
  async function saveToCloud(userId) {
    const tasksToSave = JSON.parse(
      localStorage.getItem("vi-notes-tasks") || "[]"
    );

    const notesToSave =
      localStorage.getItem("vi-notes-brain-dump") || "";

    const { error } = await supabaseClient
      .from("vi_notes_data")
      .upsert(
        {
          user_id: userId,
          tasks: tasksToSave,
          notes: notesToSave,
          updated_at: new Date().toISOString()
        },
        { onConflict: "user_id" }
      );

    if (error) {
      console.error("Couldn't save Vi Notes to the cloud:", error);
      return false;
    }

    return true;
  }




  // Download Vi Notes data from Supabase
  async function loadFromCloud(userId) {
    const { data, error } = await supabaseClient
      .from("vi_notes_data")
      .select("tasks, notes")
      .eq("user_id", userId)
      .maybeSingle();

    if (error) {
      console.error("Couldn't load Vi Notes from the cloud:", error);
      return { data: null, error: true };
    }

    return { data, error: false };
  }


  // Restore Vi Notes data from the cloud
  async function restoreFromCloud(userId) {
    const result = await loadFromCloud(userId);

    if (result.error || !result.data) {
      console.error("No cloud data could be restored.");
      return false;
    }

    tasks = result.data.tasks || [];
    localStorage.setItem("vi-notes-tasks", JSON.stringify(tasks));
      const restoredNotes = result.data.notes
      ? (result.data.notes.startsWith("♥ ") ? result.data.notes : "♥ " + result.data.notes)
      : "♥ ";

    localStorage.setItem("vi-notes-brain-dump", restoredNotes);

    const notesArea = document.querySelector(".brain-dump-input");

    if (notesArea) {
      notesArea.value = restoredNotes;
    }

    renderTasks();

    return true;
  }


  // Safely transfer local Vi Notes data on first sign-in
  async function syncInitialData(userId) {
    const result = await loadFromCloud(userId);

    if (result.error) {
      console.error("Cloud check failed. No transfer performed.");
      return false;
    }

    if (result.data) {
      console.log("Cloud data already exists. Local data was not uploaded.");
      return true;
    }

    return await saveToCloud(userId);
  }

    // Expandable cloud options
  const cloudOptions = document.createElement("div");
  cloudOptions.className = "cloud-options";

  const cloudToggle = document.createElement("button");
  cloudToggle.type = "button";
  cloudToggle.className = "cloud-options-toggle";
  cloudToggle.innerHTML = '♡ Cloud options <span>⌄</span>';
  cloudToggle.setAttribute("aria-expanded", "false");

  const cloudButtons = document.createElement("div");
  cloudButtons.className = "cloud-options-buttons";
  cloudButtons.hidden = true;

  cloudToggle.addEventListener("click", () => {
    const isExpanded = cloudButtons.hidden;
    cloudButtons.hidden = !isExpanded;
    cloudToggle.setAttribute("aria-expanded", String(isExpanded));
    cloudToggle.querySelector("span").textContent = isExpanded ? "⌃" : "⌄";
  });

  cloudOptions.append(cloudToggle, cloudButtons);
  main.appendChild(cloudOptions);

    // Backup Vi Notes data
  const backupButton = document.createElement("button");
  backupButton.type = "button";
  backupButton.textContent = "Download my backup ♡";
  backupButton.className = "backup-button";

  backupButton.addEventListener("click", () => {
    const backup = {
      tasks: JSON.parse(localStorage.getItem("vi-notes-tasks") || "[]"),
      notes: localStorage.getItem("vi-notes-brain-dump") || "",
      date: new Date().toISOString()
    };

    const file = new Blob(
      [JSON.stringify(backup, null, 2)],
      { type: "application/json" }
    );

    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = "vi-notes-backup.json";
    link.click();

    URL.revokeObjectURL(link.href);
  });

  cloudButtons.appendChild(backupButton);

  
  // First-time cloud transfer from this device
  const transferButton = document.createElement("button");
  transferButton.type = "button";
  transferButton.textContent = "Sync this iPhone to the cloud ♡";
  transferButton.className = "backup-button";

  transferButton.addEventListener("click", async () => {
    const { data: sessionData, error: sessionError } =
      await supabaseClient.auth.getSession();

    if (sessionError || !sessionData.session) {
      alert("Please sign in before transferring your data. ♡");
      return;
    }

    const localTasks = JSON.parse(
      localStorage.getItem("vi-notes-tasks") || "[]"
    );
    const localNotes =
      localStorage.getItem("vi-notes-brain-dump") || "";

    if (localTasks.length === 0 && !localNotes.trim()) {
      alert("No existing tasks or notes were found on this device. Nothing was uploaded.");
      return;
    }

    const result = await loadFromCloud(
      sessionData.session.user.id
    );

    if (result.error) {
      alert("We couldn't check the cloud safely. Nothing was uploaded.");
      return;
    }

    if (result.data) {
      alert("Cloud data already exists. Nothing was overwritten. ♡");
      return;
    }

    if (!confirm(
      "Upload the tasks and Brain Dump currently saved on this iPhone to your Vi Notes cloud account?"
    )) {
      return;
    }

    const saved = await saveToCloud(sessionData.session.user.id);

    alert(
      saved
        ? "Your iPhone data has been safely uploaded! ♡"
        : "The upload didn't complete. Your original data is still on this iPhone."
    );
  });

  cloudButtons.appendChild(transferButton);

  
  // Restore cloud data onto this device
  const restoreButton = document.createElement("button");
  restoreButton.type = "button";
  restoreButton.textContent = "Restore my cloud data ♡";
  restoreButton.className = "backup-button";

  restoreButton.addEventListener("click", async () => {
    const { data: sessionData, error } =
      await supabaseClient.auth.getSession();

    if (error || !sessionData.session) {
      alert("Please sign in first. ♡");
      return;
    }

    if (!confirm(
      "This will replace the tasks and Brain Dump saved on this device with your cloud copy. Continue?"
    )) {
      return;
    }

    const restored = await restoreFromCloud(
      sessionData.session.user.id
    );

    if (restored) {
      alert("Your cloud data has been restored! ♡");
      location.reload();
    } else {
      alert("We couldn't restore your cloud data. Nothing was changed.");
    }
  });

  cloudButtons.appendChild(restoreButton);



// Add task form
const formSection = document.createElement("section");
formSection.className = "add-task-section";

formSection.innerHTML = `
<div class="task-button-row">
  <button type="button" id="show-task-form" class="action-button">
    <span class="action-icon add-task-plus">+</span>
    <span class="action-text">
      <strong>Add a task</strong>
    </span>
  </button>

  <button type="button" id="quick-note-button" class="action-button">
    <span class="action-icon quick-note-icon">♥</span>
    <span class="action-text">
      <strong>Quick note</strong>
    </span>
  </button>
</div>

  <form id="task-form" class="task-form" hidden>
<h2 id="form-heading" hidden></h2>
<label for="task-title">What would you like to remember?</label>
    <input id="task-title" type="text"
      placeholder="Write your task here..."
      required maxlength="150">

    <div id="due-date-field">
      <label for="task-date">When is it coming up?</label>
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
  const dateInput = document.getElementById("task-date");
  const dateField = document.getElementById("due-date-field");
  const formHeading = document.getElementById("form-heading");
  const saveButton = form.querySelector(".save-button");
  const showButton = document.getElementById("show-task-form");

  function closeForm() {
    form.reset();
    editingTaskId = null;
    saveButton.textContent = "Save task ♡";
    dateField.hidden = false;
    form.hidden = true;
    showButton.hidden = false;
  }

  showButton.addEventListener("click", () => {
    editingTaskId = null;
    form.reset();
    formHeading.textContent = "What would you like to remember? ♡";
    saveButton.textContent = "Save task ♡";
    dateField.hidden = false;
    form.hidden = false;
    showButton.hidden = true;
    titleInput.focus();
  });

  document.getElementById("cancel-task").addEventListener("click", closeForm);

  form.addEventListener("submit", event => {
    event.preventDefault();

    const title = titleInput.value.trim();
    if (!title) return;

const dueDate = dateInput.value;
const type = dueDate ? "short" : "long";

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
dateInput.value = task.dueDate || "";
dateField.hidden = false;

    formHeading.textContent = "Edit your task ♡";
    saveButton.textContent = "Save changes ♡";
    form.hidden = false;
    showButton.hidden = true;

    titleInput.focus();
    form.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  // Delete a task
  function deleteTask(task) {
    const confirmed = confirm(
      "Are you sure you want to delete this task?"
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
      upcoming: document.querySelector("#upcoming .task-list, #upcoming .empty-state"),
      goals: document.getElementById("goals-preview"),
      history: document.querySelector("#history .task-list, #history .empty-state")
    };

    Object.values(lists).forEach(list => {
      if (!list) return;

      list.replaceChildren();
      list.classList.remove("empty-state");
      list.classList.add("task-list");
    });

    const active = tasks.filter(task => !task.completed);
    const completed = tasks.filter(task => task.completed);

const cutoffDate = new Date();
cutoffDate.setDate(cutoffDate.getDate() + 30);
const cutoff = formatDateKey(cutoffDate);

const todayTasks = active.filter(
  task => task.dueDate && task.dueDate <= today
);

const upcomingTasks = active.filter(
  task => task.dueDate > today && task.dueDate <= cutoff
);

const goals = active.filter(
  task => !task.dueDate || task.dueDate > cutoff
);

    if (lists.today) {
      renderGroup(lists.today, todayTasks, "Nothing on today's list. ♡");
    }

    if (lists.upcoming) {
      renderGroup(lists.upcoming, upcomingTasks, "No upcoming tasks. ♡");
    }

    if (lists.goals) {
      renderGroup(lists.goals, goals, "Nothing on the horizon just yet. ♡");
    }

if (lists.history) {
  const recentCompleted = [...completed]
    .sort((a, b) => new Date(b.completedAt || b.updatedAt || b.createdAt) - new Date(a.completedAt || a.updatedAt || a.createdAt))
    .slice(0, 4);

  renderGroup(lists.history, recentCompleted, "Your completed tasks will be here. ♡", true);
}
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
        restoreButton.textContent = "↶";
        restoreButton.setAttribute("aria-label", "Restore task");

restoreButton.addEventListener("click", () => {
  task.completed = false;
  delete task.completedAt;
  saveTasks();
  renderTasks();
});

        actions.appendChild(restoreButton);
      } else {
        const editButton = document.createElement("button");
        editButton.className = "task-edit-action";
        editButton.textContent = "✎";
        editButton.setAttribute("aria-label", "Edit task");

        editButton.addEventListener("click", () => editTask(task));

        const completeButton = document.createElement("button");
        completeButton.className = "task-action";
        completeButton.textContent = "♡";
        completeButton.setAttribute("aria-label", "Complete task");

completeButton.addEventListener("click", () => {
  const rect = completeButton.getBoundingClientRect();

  ["♥", "♡", "♥"].forEach((symbol, index) => {
    const heart = document.createElement("span");
    heart.className = "floating-heart";
    heart.textContent = symbol;

    heart.style.left = `${rect.left + rect.width / 2 + (index - 1) * 14}px`;
    heart.style.top = `${rect.top + rect.height / 2}px`;
    heart.style.animationDelay = `${index * 100}ms`;

    document.body.appendChild(heart);

    setTimeout(() => heart.remove(), 1300);
  });

  task.completed = true;
  task.completedAt = new Date().toISOString();
  saveTasks();
  renderTasks();
});
        actions.appendChild(completeButton);
        actions.appendChild(editButton);
      }

      const deleteButton = document.createElement("button");
      deleteButton.className = "task-delete-action";
      deleteButton.textContent = "✕";
      deleteButton.setAttribute("aria-label", "Delete task");
      deleteButton.addEventListener("click", () => deleteTask(task));

      actions.appendChild(deleteButton);
      card.append(info, actions);
      container.appendChild(card);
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
notesArea.value = savedNotes
  ? (savedNotes.startsWith("♥ ") ? savedNotes : "♥ " + savedNotes)
  : "♥ ";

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

const quickNoteButton = document.getElementById("quick-note-button");

if (quickNoteButton) {
  quickNoteButton.addEventListener("click", () => {
    notesSection.scrollIntoView({ behavior: "smooth" });

    setTimeout(() => {
      notesArea.focus();
      notesArea.setSelectionRange(
        notesArea.value.length,
        notesArea.value.length
      );
    }, 500);
  });
}

notesArea.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    event.preventDefault();

    const start = notesArea.selectionStart;
    const end = notesArea.selectionEnd;

    notesArea.setRangeText("\n♥ ", start, end, "end");

    notesArea.dispatchEvent(new Event("input", { bubbles: true }));
  }
});

notesArea.addEventListener("input", () => {
  try {
    localStorage.setItem(notesStorageKey, notesArea.value);
    syncToCloud();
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

dayButton.classList.add("heart-background");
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

document.getElementById("today-button")?.addEventListener("click", () => {
  const now = new Date();

  calendarDate = new Date(now.getFullYear(), now.getMonth(), 1);
  selectedDate = formatDateKey(now);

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

  // Check for an existing signed-in session
  async function checkSignedInUser() {
    const { data, error } = await supabaseClient.auth.getSession();

    if (error) {
      console.error("Couldn't check sign-in status:", error);
      return;
    }

    if (data.session) {
      currentUserId = data.session.user.id;
      await restoreFromCloud(currentUserId);
      document.getElementById("auth-section").style.display = "none";
    }
  }

  // Vi Notes account sign-in and registration
  const authForm = document.getElementById("auth-form");
  const signupButton = document.getElementById("signup-button");
  const authMessage = document.getElementById("auth-message");

    checkSignedInUser();

  authForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("auth-email").value.trim();
    const password = document.getElementById("auth-password").value;

    authMessage.textContent = "Signing in... ♡";

    const { error } = await supabaseClient.auth.signInWithPassword({
      email,
      password
    });

    if (error) {
      authMessage.textContent = error.message;
    } else {
      authMessage.textContent = "Signed in! Checking your cloud data... ♡";

      const { data } = await supabaseClient.auth.getSession();
      const userId = data.session.user.id;

      const restored = await restoreFromCloud(userId);

      if (restored) {
        currentUserId = userId;
        document.getElementById("auth-section").style.display = "none";
        authMessage.textContent = "You're signed in! ♡";
      } else {
        authMessage.textContent = "You're signed in, but cloud data couldn't be loaded. Please try again. ♡";
      }
    }
  });

  signupButton.addEventListener("click", async () => {
    const email = document.getElementById("auth-email").value.trim();
    const password = document.getElementById("auth-password").value;

    if (!email || !password) {
      authMessage.textContent = "Please enter your email and password first. ♡";
      return;
    }

    if (password.length < 8) {
      authMessage.textContent = "Please use a password with at least 8 characters.";
      return;
    }

    authMessage.textContent = "Creating your account... ♡";

    const { data, error } = await supabaseClient.auth.signUp({
      email,
      password
    });

    if (error) {
      authMessage.textContent = error.message;
    } else if (data.session) {
      authMessage.textContent = "Your account is ready! ♡";
    } else {
      authMessage.textContent = "Check your email for a confirmation link! ♡";
    }
  });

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
