const express = require("express");
const sqlite3 = require("sqlite3").verbose();
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

// Database connect
const db = new sqlite3.Database("campus.db", (err) => {
  if (err) console.log(err);
  else console.log("Database connected ✅");
});

// Table create
db.run(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT,
  password TEXT,
  role TEXT,
  rollNo TEXT,
  department TEXT
)
`);

// Register
app.post("/register", (req, res) => {
  const { name, password, role, rollNo, department } = req.body;

  if (!name || !password) {
    return res.send("Fill all fields ❌");
  }

  db.run(
    `INSERT INTO users (name, password, role, rollNo, department) VALUES (?, ?, ?, ?, ?)`,
    [name, password, role, rollNo, department],
    function (err) {
      if (err) return res.send("Error ❌");
      res.send("Registered successfully ✅");
    }
  );
});

// Login
app.post("/login", (req, res) => {
  const { name, password, role } = req.body;

  db.get(
    `SELECT * FROM users WHERE name=? AND password=? AND role=?`,
    [name, password, role],
    (err, row) => {
      if (err) return res.send("Error ❌");
      if (!row) return res.send("Invalid credentials ❌");

      res.send("Login success ✅");
    }
  );
});

app.listen(5000, () => {
  console.log("Server running on http://localhost:5000");
});