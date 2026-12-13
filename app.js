
document.addEventListener("DOMContentLoaded", () => {
  const dateElement = document.getElementById("current-date");

  if (dateElement) {
    const today = new Date();

    dateElement.textContent = today.toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric"
    }) + " ♡";
  }

  console.log("Little Pink Planner is ready! ♡");
});
