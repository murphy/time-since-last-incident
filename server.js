const express = require("express");
const path = require("path");
const fs = require("fs");
const Database = require("better-sqlite3");

const DEFAULT_START_DAYS = 2;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

const app = express();
const PORT = process.env.PORT || 3000;
const DB_PATH = path.join(__dirname, "data", "incident.db");

fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
const db = new Database(DB_PATH);

db.exec(`
  CREATE TABLE IF NOT EXISTS incident (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    incident_date TEXT NOT NULL
  )
`);

const selectIncident = db.prepare("SELECT incident_date FROM incident WHERE id = 1");
const insertIncident = db.prepare(
  "INSERT INTO incident (id, incident_date) VALUES (1, ?)"
);
const updateIncident = db.prepare(
  "UPDATE incident SET incident_date = ? WHERE id = 1"
);

const startOfDay = (date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate());

const formatLocalDate = (date) => {
  const day = startOfDay(date);
  const year = day.getFullYear();
  const month = String(day.getMonth() + 1).padStart(2, "0");
  const dayOfMonth = String(day.getDate()).padStart(2, "0");
  return `${year}-${month}-${dayOfMonth}`;
};

const parseLocalDate = (value) => {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
};

const calculateDaysSince = (incidentDate) => {
  const today = startOfDay(new Date());
  const start = startOfDay(incidentDate);
  const diff = today.getTime() - start.getTime();
  return Math.max(0, Math.floor(diff / MS_PER_DAY));
};

const ensureIncidentDate = () => {
  const existing = selectIncident.get();
  if (existing?.incident_date) {
    return existing.incident_date;
  }

  const today = startOfDay(new Date());
  const incident = new Date(today.getTime() - DEFAULT_START_DAYS * MS_PER_DAY);
  const dateString = formatLocalDate(incident);
  insertIncident.run(dateString);
  return dateString;
};

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/incident", (req, res) => {
  const incidentDateString = ensureIncidentDate();
  const incidentDate = parseLocalDate(incidentDateString);
  res.json({
    incidentDate: incidentDateString,
    daysSince: calculateDaysSince(incidentDate),
  });
});

app.post("/api/incident/reset", (req, res) => {
  const todayString = formatLocalDate(new Date());
  const existing = selectIncident.get();
  if (existing) {
    updateIncident.run(todayString);
  } else {
    insertIncident.run(todayString);
  }
  res.json({ incidentDate: todayString, daysSince: 0 });
});

app.use((req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
