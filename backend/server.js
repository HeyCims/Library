const express = require("express");
const fs = require("fs");
const cors = require("cors");
const bodyParser = require("body-parser");

const app = express();
const PORT = 3000;

app.use(cors());
app.use(bodyParser.json());

const DATA_FILE = __dirname + "/books.json";

function loadData() {
  if (fs.existsSync(DATA_FILE)) {
    return JSON.parse(fs.readFileSync(DATA_FILE));
  }
  return { books: [], genres: [], types: [] };
}

function saveData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

let { books, genres, types } = loadData();

// ===== ROUTES =====

// Get all data
app.get("/data", (req, res) => {
  res.json({ books, genres, types });
});

// Add book
app.post("/books", (req, res) => {
  books.push(req.body);
  saveData({ books, genres, types });
  res.json({ success: true });
});

// Edit book
app.put("/books/:index", (req, res) => {
  const idx = parseInt(req.params.index);
  if (idx >= 0 && idx < books.length) {
    books[idx] = req.body;
    saveData({ books, genres, types });
    res.json({ success: true });
  } else res.status(404).json({ error: "Buku tidak ditemukan" });
});

// Delete book
app.delete("/books/:index", (req, res) => {
  const idx = parseInt(req.params.index);
  if (idx >= 0 && idx < books.length) {
    books.splice(idx, 1);
    saveData({ books, genres, types });
    res.json({ success: true });
  } else res.status(404).json({ error: "Buku tidak ditemukan" });
});

// Add genre
app.post("/genres", (req, res) => {
  if (!genres.includes(req.body.name)) {
    genres.push(req.body.name);
    saveData({ books, genres, types });
  }
  res.json({ success: true });
});

// Delete genre
app.delete("/genres/:name", (req, res) => {
  genres = genres.filter(g => g !== req.params.name);
  saveData({ books, genres, types });
  res.json({ success: true });
});

// Add type
app.post("/types", (req, res) => {
  if (!types.includes(req.body.name)) {
    types.push(req.body.name);
    saveData({ books, genres, types });
  }
  res.json({ success: true });
});

// Delete type
app.delete("/types/:name", (req, res) => {
  types = types.filter(t => t !== req.params.name);
  saveData({ books, genres, types });
  res.json({ success: true });
});

app.listen(PORT, () => {
  console.log(`✅ Backend jalan di http://localhost:${PORT}`);
});
