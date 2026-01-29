const daysCount = document.getElementById("daysCount");
const resetButton = document.getElementById("resetButton");

const MS_PER_DAY = 24 * 60 * 60 * 1000;

const startOfDay = (date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate());

const updateDisplay = async () => {
  try {
    const response = await fetch("/api/incident");
    if (!response.ok) {
      throw new Error("Failed to load incident data.");
    }
    const data = await response.json();
    daysCount.textContent = String(data.daysSince);
    daysCount.removeAttribute("title");
  } catch (error) {
    daysCount.textContent = "--";
    daysCount.setAttribute("title", "Unable to reach the server.");
  }
};

const scheduleMidnightRefresh = () => {
  const now = new Date();
  const nextMidnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1
  );
  const msUntil = nextMidnight.getTime() - now.getTime();
  window.setTimeout(() => {
    updateDisplay();
    scheduleMidnightRefresh();
  }, Math.max(msUntil, MS_PER_DAY));
};

resetButton.addEventListener("click", async () => {
  try {
    const response = await fetch("/api/incident/reset", { method: "POST" });
    if (!response.ok) {
      throw new Error("Reset failed.");
    }
    await updateDisplay();
  } catch (error) {
    daysCount.textContent = "--";
    daysCount.setAttribute("title", "Unable to reset counter.");
  }
});

updateDisplay();
scheduleMidnightRefresh();
