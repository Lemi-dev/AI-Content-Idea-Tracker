import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const db = new Database("ideas.db");

// Initialize database
db.exec(`
  CREATE TABLE IF NOT EXISTS ideas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    platform TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Idea',
    notes TEXT,
    tags TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.get("/api/ideas", (req, res) => {
    const ideas = db.prepare("SELECT * FROM ideas ORDER BY created_at DESC").all();
    res.json(ideas);
  });

  app.post("/api/ideas", (req, res) => {
    const { title, platform, status, notes, tags } = req.body;
    const info = db.prepare(
      "INSERT INTO ideas (title, platform, status, notes, tags) VALUES (?, ?, ?, ?, ?)"
    ).run(title, platform, status || 'Idea', notes || '', tags || '');
    res.json({ id: info.lastInsertRowid });
  });

  app.put("/api/ideas/:id", (req, res) => {
    const { id } = req.params;
    const { title, platform, status, notes, tags } = req.body;
    db.prepare(
      "UPDATE ideas SET title = ?, platform = ?, status = ?, notes = ?, tags = ? WHERE id = ?"
    ).run(title, platform, status, notes, tags, id);
    res.json({ success: true });
  });

  app.delete("/api/ideas/:id", (req, res) => {
    const { id } = req.params;
    db.prepare("DELETE FROM ideas WHERE id = ?").run(id);
    res.json({ success: true });
  });

  app.get("/api/stats", (req, res) => {
    const total = db.prepare("SELECT COUNT(*) as count FROM ideas").get().count;
    const inProgress = db.prepare("SELECT COUNT(*) as count FROM ideas WHERE status IN ('Researching', 'Creating')").get().count;
    const published = db.prepare("SELECT COUNT(*) as count FROM ideas WHERE status = 'Published'").get().count;
    res.json({ total, inProgress, published });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
