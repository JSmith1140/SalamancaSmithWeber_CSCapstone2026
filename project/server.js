const path = require("path");

const dotenvResult = require("dotenv").config({
  path: path.join(__dirname, ".env"),
});

require("iconv-lite").encodingExists("cesu8");
const express = require("express");
const mysql = require("mysql2/promise");
const bcrypt = require("bcrypt");
const session = require("express-session");
const app = express();
const port = process.env.PORT || 3000;

const SALT_ROUNDS = 10;

app.use(express.json());

app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      maxAge: 1000 * 60 * 60 * 8,
      secure: process.env.NODE_ENV === "production",
    },
  }),
);

function requireAuth(req, res, next) {
  if (!req.session.userId) {
    return res.status(401).json({ message: "Please log in." });
  }
  next();
}

// Send logged-out visitors away from private pages
const protectedPages = ["/home.html", "/quiz-selection.html"];
app.use((req, res, next) => {
  if (protectedPages.includes(req.path) && !req.session.userId) {
    return res.redirect("/login.html");
  }
  next();
});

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
      "SELECT userId, firstName, lastName, email, passwordHash FROM Users WHERE email = ?",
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

    req.session.regenerate((err) => {
      if (err) {
        console.error("Session error:", err);
        return res
          .status(500)
          .json({ message: "Something went wrong. Please try again." });
      }

      req.session.userId = user.userId;
      req.session.firstName = user.firstName;

      req.session.save((saveErr) => {
        if (saveErr) {
          console.error("Session save error:", saveErr);
          return res
            .status(500)
            .json({ message: "Something went wrong. Please try again." });
        }
        return res.status(200).json({ message: "Login successful" });
      });
    });
  } catch (err) {
    console.error("Error logging user:", err);
    return res.status(500).json({
      message: "Something went wrong. Please try again.",
    });
  }
});

// ---- CURRENT USER ----
app.get("/api/me", requireAuth, async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT userId, firstName FROM Users WHERE userId = ?",
      [req.session.userId],
    );

    if (rows.length === 0) {
      return res.status(401).json({ message: "Please log in." });
    }

    res.json({ userId: rows[0].userId, firstName: rows[0].firstName });
  } catch (err) {
    console.error("Error loading current user:", err);
    res.status(500).json({ message: "Something went wrong." });
  }
});

// ---- LOGOUT ----
app.post("/api/logout", (req, res) => {
  req.session.destroy((error) => {
    if (error) {
      console.error("Error logging out:", error);

      return res.status(500).json({
        message: "Unable to log out.",
      });
    }

    res.clearCookie("connect.sid");
    res.json({ message: "Logged out" });
  });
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

// ---- RESOURCE LIBRARY ----
app.get("/resources", async (req, res) => {
  try {
    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 8);

    if (
      !Number.isSafeInteger(page) ||
      page < 1 ||
      !Number.isSafeInteger(limit) ||
      limit < 1 ||
      limit > 100
    ) {
      return res.status(400).json({
        error: "Invalid pagination parameters",
      });
    }

    const offset = (page - 1) * limit;

    const search =
      typeof req.query.search === "string" ? `%${req.query.search}%` : "%";

    // Parse comma-separated domain IDs
    const domainIds =
      typeof req.query.domainIds === "string" && req.query.domainIds.length > 0
        ? req.query.domainIds.split(",")
        : [];

    // Only allow valid positive integer domain IDs
    if (
      domainIds.some(
        (id) => !/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id)),
      )
    ) {
      return res.status(400).json({
        error: "Invalid domain selection",
      });
    }

    // Parse and validate media types
    const mediaTypes =
      typeof req.query.mediaTypes === "string" &&
      req.query.mediaTypes.length > 0
        ? req.query.mediaTypes.split(",")
        : [];

    const allowedMediaTypes = [
      "worksheet",
      "video",
      "animation",
      "guide",
      "podcast",
      "other",
    ];

    if (
      mediaTypes.some((type) => !allowedMediaTypes.includes(type)) ||
      new Set(mediaTypes).size !== mediaTypes.length
    ) {
      return res.status(400).json({
        error: "Invalid media type selection",
      });
    }

    let query = `
    SELECT
      r.resourceId,
      r.title,
      r.resourceDescription,
      r.mediaType,
      r.contentUrl,
      GROUP_CONCAT(DISTINCT d.domainName ORDER BY d.domainId SEPARATOR ', ') AS domainName
    FROM ResourceLibrary r
    INNER JOIN ResourceDomains rd
      ON r.resourceId = rd.resourceId
    INNER JOIN Domains d
      ON rd.domainId = d.domainId
    WHERE
      r.title LIKE ?
  `;

    const queryParams = [search];

    // Filter by any selected domains
    if (domainIds.length > 0) {
      const placeholders = domainIds.map(() => "?").join(", ");

      query += ` AND rd.domainId IN (${placeholders})`;
      queryParams.push(...domainIds);
    }

    // Filter by any selected media types
    if (mediaTypes.length > 0) {
      const placeholders = mediaTypes.map(() => "?").join(", ");

      query += ` AND r.mediaType IN (${placeholders})`;
      queryParams.push(...mediaTypes);
    }

    // Fetch one extra row to determine whether another page exists
    const fetchLimit = limit + 1;

    query += `
      GROUP BY r.resourceId
      ORDER BY r.title ASC, r.resourceId ASC
      LIMIT ${fetchLimit} OFFSET ${offset}
    `;

    const [rows] = await pool.query(query, queryParams);

    const hasMore = rows.length > limit;
    const resources = rows.slice(0, limit);

    res.json({ resources, hasMore });
  } catch (err) {
    console.error("Resource query failed:", err);

    res.status(500).json({
      error: "Failed to retrieve resources",
    });
  }
});

// ---- DOMAIN QUIZ ----
app.get("/api/domainQuiz", async (req, res) => {
  try {
    const domainId = Number(req.query.domain);

    // Validate the selected domain
    if (!Number.isSafeInteger(domainId) || domainId < 1) {
      return res.status(400).json({
        message: "Invalid domain selected.",
      });
    }

    // Fetch 20 random questions from the selected domain
    const [questions] = await pool.query(
      `SELECT questionId, questionText, possibleAnswers, domainId, questionAnswer, explanation
       FROM questions
       WHERE domainId = ?
       ORDER BY RAND()
       LIMIT 20`,
      [domainId],
    );

    // Ensure enough questions are available
    if (questions.length < 20) {
      return res.status(400).json({
        message:
          `This domain only has ${questions.length} questions available. ` +
          "At least 20 questions are required to generate a quiz.",
      });
    }

    return res.json(questions);
  } catch (err) {
    console.error("Error fetching domain quiz questions:", err);
    return res.status(500).json({
      message: "Something went wrong. Please try again.",
    });
  }
});

// ---- EXAM ----
app.get("/api/exam", async (req, res) => {
  try {
    const [questions] = await pool.query(`
      SELECT questionId, questionText, possibleAnswers, domainId, questionAnswer, explanation
      FROM questions
      ORDER BY RAND()
      LIMIT 150
    `);

    return res.json(questions);
  } catch (err) {
    console.error("Error fetching exam questions:", err);
    return res.status(500).json({
      message: "Something went wrong. Please try again.",
    });
  }
});

// ---- RANDOM FLASHCARDS ----
app.get("/api/randomFlashcards", async (req, res) => {
  try {
    const limit = Math.min(
      Math.max(parseInt(req.query.limit, 10) || 10, 1),
      100,
    );
    const [flashcards] = await pool.query(
      `
      SELECT flashcardId, flashcardFront, flashcardBack, domainId
      FROM Flashcards
      ORDER BY RAND()
      LIMIT ?`,
      [limit],
    );

    return res.json(flashcards);
  } catch (err) {
    console.error("Error fetching random flashcards:", err);
    return res.status(500).json({
      message: "Something went wrong. Please try again.",
    });
  }
});

// ---- DOMAIN FLASHCARDS ----
app.get("/api/domainFlashcards", async (req, res) => {
  try {
    const domainId = Number(req.query.domain);

    const limit = Math.min(
      Math.max(parseInt(req.query.limit, 10) || 10, 1),
      100,
    );

    // Validate the selected domain
    if (!Number.isSafeInteger(domainId) || domainId < 1) {
      return res.status(400).json({
        message: "Invalid domain selected.",
      });
    }

    const [flashcards] = await pool.query(
      `SELECT flashcardId, flashcardFront, flashcardBack, domainId
       FROM Flashcards
       WHERE domainId = ?
       ORDER BY RAND()
       LIMIT ?`,
      [domainId, limit],
    );

    return res.json(flashcards);
  } catch (err) {
    console.error("Error fetching domain flashcards:", err);
    return res.status(500).json({
      message: "Something went wrong. Please try again.",
    });
  }
});

// ---- CREATE FLASHCARD DECK ----
app.post("/api/createFlashcards", requireAuth, async (req, res) => {
  const userId = req.session.userId;
  const { deckTitle, flashcards } = req.body;

  if (typeof deckTitle !== "string" || !deckTitle.trim()) {
    return res.status(400).json({ message: "Deck title is required." });
  }

  if (deckTitle.trim().length > 200) {
    return res
      .status(400)
      .json({ message: "Deck title must be 200 characters or fewer." });
  }

  if (!Array.isArray(flashcards) || flashcards.length === 0) {
    return res
      .status(400)
      .json({ message: "Please add at least one flashcard." });
  }

  for (const card of flashcards) {
    if (
      typeof card.front !== "string" ||
      typeof card.back !== "string" ||
      !card.front.trim() ||
      !card.back.trim()
    ) {
      return res.status(400).json({
        message: "All flashcards must have both front and back text.",
      });
    }

    if (card.front.trim().length > 500 || card.back.trim().length > 500) {
      return res.status(400).json({
        message:
          "Flashcard front and back text must be 500 characters or fewer.",
      });
    }
  }

  let connection;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();

    const [deckResult] = await connection.query(
      "INSERT INTO UserDecks (userId, deckTitle) VALUES (?, ?)",
      [userId, deckTitle.trim()],
    );
    const deckId = deckResult.insertId;

    const cardValues = flashcards.map((card, index) => [
      deckId,
      card.front.trim(),
      card.back.trim(),
      index + 1,
    ]);

    await connection.query(
      "INSERT INTO UserFlashcards (deckId, flashcardFront, flashcardBack, cardOrder) VALUES ?",
      [cardValues],
    );

    await connection.commit();

    return res.status(201).json({
      message: "Flashcard deck created successfully",
      deckId,
    });
  } catch (err) {
    if (connection) await connection.rollback();
    console.error("Error creating flashcard deck:", err);
    return res
      .status(500)
      .json({ message: "Something went wrong. Please try again." });
  } finally {
    if (connection) connection.release();
  }
});

// ---- VIEW USER DECKS ----
app.get("/api/viewUserDecks", requireAuth, async (req, res) => {
  try {
    const [userDecks] = await pool.query(
      `SELECT ud.deckId, ud.userId, ud.deckTitle, COUNT(uf.userFlashcardId) AS cardCount
       FROM UserDecks ud
       LEFT JOIN UserFlashcards uf ON ud.deckId = uf.deckId
       WHERE ud.userId = ?
       GROUP BY ud.deckId, ud.userId, ud.deckTitle
       ORDER BY ud.deckId DESC`,
      [req.session.userId],
    );

    return res.json(userDecks);
  } catch (err) {
    console.error("Error fetching user decks:", err);
    return res.status(500).json({
      message: "Something went wrong. Please try again.",
    });
  }
});

// ---- GET USER DECK ----
app.get("/api/getUserDecks/:deckId", requireAuth, async (req, res) => {
  const deckId = Number(req.params.deckId);
  if (!Number.isSafeInteger(deckId) || deckId < 1) {
    return res.status(400).json({ message: "Invalid deck ID." });
  }
  try {
    const [decks] = await pool.query(
      "SELECT deckId, deckTitle FROM UserDecks WHERE deckId = ? AND userId = ?",
      [deckId, req.session.userId],
    );

    if (decks.length === 0) {
      return res.status(404).json({ message: "Deck not found." });
    }

    const [flashcards] = await pool.query(
      `SELECT userFlashcardId AS flashcardId, flashcardFront, flashcardBack, cardOrder
       FROM UserFlashcards
       WHERE deckId = ?
       ORDER BY cardOrder ASC`,
      [deckId],
    );

    return res.json({ deck: decks[0], flashcards });
  } catch (err) {
    console.error("Error fetching user deck flashcards:", err);
    return res
      .status(500)
      .json({ message: "Something went wrong. Please try again." });
  }
});

// ---- DELETE USER DECK ----
app.delete("/api/deleteUserDeck/:deckId", requireAuth, async (req, res) => {
  const deckId = Number(req.params.deckId);
  if (!Number.isSafeInteger(deckId) || deckId < 1) {
    return res.status(400).json({ message: "Invalid deck ID." });
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [decks] = await connection.query(
      "SELECT deckId FROM UserDecks WHERE deckId = ? AND userId = ?",
      [deckId, req.session.userId],
    );

    if (decks.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: "Deck not found." });
    }

    await connection.query("DELETE FROM UserFlashcards WHERE deckId = ?", [
      deckId,
    ]);

    await connection.query(
      "DELETE FROM UserDecks WHERE deckId = ? AND userId = ?",
      [deckId, req.session.userId],
    );

    await connection.commit();
    return res.json({ message: "Deck deleted successfully." });
  } catch (err) {
    await connection.rollback();
    console.error("Error deleting user deck:", err);
    return res.status(500).json({
      message: "Something went wrong. Please try again.",
    });
  } finally {
    connection.release();
  }
});

// ---- UPDATE EXISTING USER DECK ----
app.put("/api/updateUserDeck/:deckId", requireAuth, async (req, res) => {
  const deckId = Number(req.params.deckId);
  if (!Number.isSafeInteger(deckId) || deckId < 1) {
    return res.status(400).json({ message: "Invalid deck ID." });
  }

  const deckTitle =
    typeof req.body.deckTitle === "string" ? req.body.deckTitle.trim() : "";
  const flashcards = Array.isArray(req.body.flashcards)
    ? req.body.flashcards
    : [];

  if (!deckTitle || deckTitle.length > 255) {
    return res
      .status(400)
      .json({ message: "Deck title is required (max 255 characters)." });
  }

  if (flashcards.length === 0) {
    return res
      .status(400)
      .json({ message: "At least one flashcard is required." });
  }

  const validCards = flashcards.map((card) => ({
    front: typeof card.front === "string" ? card.front.trim() : "",
    back: typeof card.back === "string" ? card.back.trim() : "",
  }));

  if (validCards.some((c) => !c.front || !c.back)) {
    return res
      .status(400)
      .json({ message: "All flashcards must have front and back text." });
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [decks] = await connection.query(
      "SELECT deckId FROM UserDecks WHERE deckId = ? AND userId = ?",
      [deckId, req.session.userId],
    );

    if (decks.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: "Deck not found." });
    }

    await connection.query(
      "UPDATE UserDecks SET deckTitle = ? WHERE deckId = ? AND userId = ?",
      [deckTitle, deckId, req.session.userId],
    );

    await connection.query("DELETE FROM UserFlashcards WHERE deckId = ?", [
      deckId,
    ]);

    const values = validCards.map((card, index) => [
      deckId,
      card.front,
      card.back,
      index + 1,
    ]);

    await connection.query(
      "INSERT INTO UserFlashcards (deckId, flashcardFront, flashcardBack, cardOrder) VALUES ?",
      [values],
    );

    await connection.commit();
    return res.json({ message: "Deck updated successfully." });
  } catch (err) {
    await connection.rollback();
    console.error("Error updating user deck:", err);
    return res
      .status(500)
      .json({ message: "Something went wrong. Please try again." });
  } finally {
    connection.release();
  }
});
// Retrieve the logged-in user's exam date
app.get("/api/examDate", requireAuth, async (req, res) => {
  const userId = req.session.userId;

  try {
    const [rows] = await pool.query(
      `SELECT DATE_FORMAT(dateOfExam, '%Y-%m-%d') AS examDate
       FROM ExamDate
       WHERE userId = ?`,
      [userId],
    );

    res.json({
      examDate: rows.length > 0 ? rows[0].examDate : null,
    });
  } catch (error) {
    console.error("Error retrieving exam date:", error);

    res.status(500).json({
      message: "Unable to retrieve exam date.",
    });
  }
});

// Save or update the logged-in user's exam date
app.put("/api/examDate", requireAuth, async (req, res) => {
  const userId = req.session.userId;
  const { examDate } = req.body;

  // Validate exam date
  if (typeof examDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(examDate)) {
    return res.status(400).json({
      message: "Please provide a valid exam date.",
    });
  }

  const parsedDate = new Date(examDate + "T00:00:00Z");

  if (
    Number.isNaN(parsedDate.getTime()) ||
    parsedDate.toISOString().slice(0, 10) !== examDate
  ) {
    return res.status(400).json({
      message: "Please provide a valid exam date.",
    });
  }

  try {
    await pool.query(
      `INSERT INTO ExamDate (userId, dateOfExam)
       VALUES (?, ?)
       ON DUPLICATE KEY UPDATE dateOfExam = ?`,
      [userId, examDate, examDate],
    );

    res.json({
      message: "Exam date saved successfully.",
      examDate: examDate,
    });
  } catch (error) {
    console.error("Error saving exam date:", error);

    res.status(500).json({
      message: "Unable to save exam date.",
    });
  }
});

// Remove the logged-in user's exam date
app.delete("/api/examDate", requireAuth, async (req, res) => {
  const userId = req.session.userId;

  try {
    await pool.query("DELETE FROM ExamDate WHERE userId = ?", [userId]);

    res.json({
      message: "Exam date cleared successfully.",
    });
  } catch (error) {
    console.error("Error clearing exam date:", error);

    res.status(500).json({
      message: "Unable to clear exam date.",
    });
  }
});

// ---- RETRIEVE USER NOTE ----

app.get("/api/notes", requireAuth, async (req, res) => {
  const userId = req.session.userId;

  try {
    const [rows] = await pool.query(
      "SELECT noteText FROM Notes WHERE userId = ?",
      [userId],
    );

    res.json({
      noteText: rows.length > 0 ? rows[0].noteText || "" : "",
    });
  } catch (error) {
    console.error("Error retrieving note:", error);

    res.status(500).json({
      message: "Unable to retrieve note.",
    });
  }
});

// ---- SAVE USER NOTE ----
app.put("/api/notes", requireAuth, async (req, res) => {
  const userId = req.session.userId;
  const { noteText } = req.body;

  // Validate note
  if (typeof noteText !== "string" || noteText.length > 1000) {
    return res.status(400).json({
      message: "Note must be 1000 characters or less.",
    });
  }

  try {
    await pool.query(
      `INSERT INTO Notes (userId, noteText)
       VALUES (?, ?)
       ON DUPLICATE KEY UPDATE noteText = ?`,
      [userId, noteText, noteText],
    );

    res.json({
      message: "Note saved successfully.",
    });
  } catch (error) {
    console.error("Error saving note:", error);

    res.status(500).json({
      message: "Unable to save note.",
    });
  }
});

app.put("/api/notes", (req, res) => {
  console.log("PUT notes endpoint reached");
  console.log("Received data:", req.body);

  res.json({
    message: "Note saved successfully.",
  });
});

// ---- SAVE COMPLETED QUIZ ----
app.post("/api/quizAttempts", requireAuth, async (req, res) => {
  const userId = req.session.userId;

  const { quizType, domainId, totalQuestions, correctAnswers } = req.body;

  // Validate quiz type
  const validQuizTypes = ["domain", "random", "practiceExam"];

  if (!validQuizTypes.includes(quizType)) {
    return res.status(400).json({
      message: "Invalid quiz type.",
    });
  }

  // Validate quiz score
  if (
    !Number.isInteger(totalQuestions) ||
    totalQuestions <= 0 ||
    !Number.isInteger(correctAnswers) ||
    correctAnswers < 0 ||
    correctAnswers > totalQuestions
  ) {
    return res.status(400).json({
      message: "Invalid quiz results.",
    });
  }

  // Validate domain ID for domain quizzes
  if (quizType === "domain" && (!Number.isInteger(domainId) || domainId < 1)) {
    return res.status(400).json({
      message: "Invalid domain ID.",
    });
  }

  try {
    const [result] = await pool.query(
      `INSERT INTO QuizHistory
       (userId, quizType, domainId, totalQuestions, correctAnswers)
       VALUES (?, ?, ?, ?, ?)`,
      [
        userId,
        quizType,
        quizType === "domain" ? domainId : null,
        totalQuestions,
        correctAnswers,
      ],
    );

    console.log("Quiz saved for user:", userId);

    res.status(201).json({
      message: "Quiz history saved successfully.",
      quizId: result.insertId,
    });
  } catch (error) {
    console.error("Error saving quiz history:", error);

    res.status(500).json({
      message: "Unable to save quiz history.",
    });
  }
});

// ---- RETRIEVE RECENT QUIZ HISTORY ----
app.get("/api/quizAttempts/recent", requireAuth, async (req, res) => {
  const userId = req.session.userId;

  try {
    const [rows] = await pool.query(
      `SELECT
         q.quizId,
         q.quizType,
         q.domainId,
         d.domainName,
         q.totalQuestions,
         q.correctAnswers,
         q.completedAt
       FROM QuizHistory q
       LEFT JOIN Domains d
         ON q.domainId = d.domainId
       WHERE q.userId = ?
       ORDER BY q.completedAt DESC, q.quizId DESC
       LIMIT 10`,
      [userId],
    );

    res.json(rows);
  } catch (error) {
    console.error("Error retrieving quiz history:", error);

    res.status(500).json({
      message: "Unable to retrieve quiz history.",
    });
  }
});

// ---- CONFIDENCE PULSE ----
app.post("/api/confidencePulse", requireAuth, async (req, res) => {
  const userId = req.session.userId;
  const { confidenceRating } = req.body;

  // Validate confidence rating
  if (
    !Number.isInteger(confidenceRating) ||
    confidenceRating < 1 ||
    confidenceRating > 5
  ) {
    return res.status(400).json({
      message: "Invalid confidence rating.",
    });
  }

  try {
    await pool.query(
      `INSERT INTO ConfidencePulse (userId, confidenceRating)
       VALUES (?, ?)`,
      [userId, confidenceRating],
    );

    res.status(201).json({
      message: "Confidence rating saved successfully.",
    });
  } catch (error) {
    console.error("Error saving confidence rating:", error);

    res.status(500).json({
      message: "Unable to save confidence rating.",
    });
  }
});

app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});

// give to supertest
module.exports = { app, pool };
