require("dotenv").config();
const express = require("express");
const mysql = require("mysql2/promise");
const bcrypt = require("bcrypt");
const path = require("path");

const app = express();
const port = process.env.PORT || 3000;

const SALT_ROUNDS = 10;

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// MySQL connection pool
const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "password",
  database: process.env.DB_NAME || "PLATE",
  waitForConnections: true,
  connectionLimit: 10,
});

// Check on startup that the DB is reachable
pool
  .getConnection()
  .then((conn) => {
    console.log("Connected to database");
    conn.release();
  })
  .catch((err) => {
    console.error("Connection to database failed:", err.message);
  });

app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "login.html"));
});

// ---- REGISTER ----
app.post("/register", async (req, res) => {
  try {
    const { firstName, lastName, email, password } = req.body;

    if (!firstName || !lastName || !email || !password) {
      return res.status(400).json({ message: "Please fill in all fields" });
    }

    if (password.length < 8) {
      return res
        .status(400)
        .json({ message: "Password must be at least 8 characters" });
    }

    // Check if email is already registered
    const [existing] = await pool.query(
      "SELECT userId FROM Users WHERE email = ?",
      [email],
    );

    if (existing.length > 0) {
      return res
        .status(409)
        .json({ message: "An account with that email already exists" });
    }

    // Hash the password — never store plain text
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    // Parameterized query — protects against SQL injection
    await pool.query(
      "INSERT INTO Users (firstName, lastName, email, passwordHash) VALUES (?, ?, ?, ?)",
      [firstName, lastName, email, passwordHash],
    );

    return res.status(201).json({ message: "Account created successfully" });
  } catch (err) {
    console.error("Error registering user:", err);
    return res
      .status(500)
      .json({ message: "Something went wrong. Please try again." });
  }
});

// ---- LOGIN ----
app.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Please fill in all fields",
      });
    }

    const [rows] = await pool.query(
      "SELECT email, passwordHash FROM Users WHERE email = ?",
      [email],
    );

    if (rows.length === 0) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    const user = rows[0];
    const passwordMatch = await bcrypt.compare(password, user.passwordHash);

    if (!passwordMatch) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    return res.status(200).json({
      message: "Login successful",
    });
  } catch (err) {
    console.error("Error logging user:", err);
    return res.status(500).json({
      message: "Something went wrong. Please try again.",
    });
  }
});

// ---- RANDOM QUIZ ----
app.get("/api/randomQuiz", async (req, res) => {
  try {
    const [questions] = await pool.query(`
      SELECT questionId, questionText, possibleAnswers, domainId, questionAnswer, explanation
      FROM questions
      ORDER BY RAND()
      LIMIT 20
    `);

    return res.json(questions);
  } catch (err) {
    console.error("Error fetching quiz questions:", err);
    return res.status(500).json({
      message: "Something went wrong. Please try again.",
    });
  }
});
