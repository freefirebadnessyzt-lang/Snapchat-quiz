
const express = require("express");
const path = require("path");
const crypto = require("crypto");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "20kb" }));
app.use(express.urlencoded({ extended: true }));

app.use(express.static(path.join(__dirname, "public")));

const questions = [];
const submissions = [];

function isAdmin(req) {
  const password = req.headers["x-admin-password"];
  const secret = process.env.ADMIN_PASSWORD;

  if (!password || !secret) return false;

  const a = Buffer.from(String(password));
  const b = Buffer.from(secret);

  return a.length === b.length &&
    crypto.timingSafeEqual(a, b);
}

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.get("/api/questions", (req, res) => {
  res.json(questions);
});

app.post("/api/questions", (req, res) => {
  if (!isAdmin(req)) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const list = req.body.questions;

  if (!Array.isArray(list) || list.length > 30 ||
      !list.every(q => typeof q === "string" && q.trim().length > 0 && q.length <= 300)) {
    return res.status(400).json({ error: "Invalid questions" });
  }

  questions.splice(0, questions.length, ...list.map(q => q.trim()));

  res.json({ success: true });
});

app.post("/api/submit", (req, res) => {
  const { name, ...answers } = req.body;

  if (typeof name !== "string" || !name.trim() ||
      Object.keys(answers).length > 30) {
    return res.status(400).json({ error: "Invalid submission" });
  }

  submissions.push({
    id: crypto.randomUUID(),
    name: name.trim().slice(0, 100),
    answers,
    submittedAt: new Date().toISOString()
  });

  res.json({ success: true });
});

app.get("/api/submissions", (req, res) => {
  if (!isAdmin(req)) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  res.json(submissions);
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Snapchat Quiz running on port ${PORT}`);
});
