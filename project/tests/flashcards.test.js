const request = require("supertest");
const bcrypt = require("bcrypt");
const { app, pool, server } = require("../server");

afterAll(async () => {
  if (pool && pool.end) await pool.end();
  if (server && server.close) server.close();
});

// integration testing
describe("Flashcards Integration Tests", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test("GET /api/randomFlashcards respects custom limit and clamps values above 100", async () => {
    const spy = jest.spyOn(pool, "query").mockResolvedValue([[]]);

    const resCustom = await request(app).get("/api/randomFlashcards?limit=25");
    expect(resCustom.status).toBe(200);
    expect(spy).toHaveBeenNthCalledWith(
      1,
      expect.stringContaining("LIMIT ?"),
      [25],
    );

    const resClamped = await request(app).get(
      "/api/randomFlashcards?limit=500",
    );
    expect(resClamped.status).toBe(200);
    expect(spy).toHaveBeenNthCalledWith(
      2,
      expect.stringContaining("LIMIT ?"),
      [100],
    );
  });

  test("GET /api/randomFlashcards returns 500 when database query fails", async () => {
    jest
      .spyOn(pool, "query")
      .mockRejectedValueOnce(new Error("Database connection error"));

    const res = await request(app).get("/api/randomFlashcards");

    expect(res.status).toBe(500);
    expect(res.body.message).toBe("Something went wrong. Please try again.");
  });

  test("GET /api/domainFlashcards returns matching domain flashcards from MySQL", async () => {
    const res = await request(app).get(
      "/api/domainFlashcards?domain=3&limit=10",
    );

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
    expect(res.body.length).toBeLessThanOrEqual(10);

    res.body.forEach((card) => {
      expect(card).toEqual(
        expect.objectContaining({
          flashcardId: expect.any(Number),
          flashcardFront: expect.any(String),
          flashcardBack: expect.any(String),
          domainId: 3,
        }),
      );
    });
  });

  test("GET /api/domainFlashcards returns 500 when database query fails", async () => {
    jest
      .spyOn(pool, "query")
      .mockRejectedValueOnce(new Error("Database connection error"));

    const res = await request(app).get("/api/domainFlashcards?domain=1");

    expect(res.status).toBe(500);
    expect(res.body.message).toBe("Something went wrong. Please try again.");
  });
});

describe("User Flashcard Decks Integration Tests", () => {
  const agent = request.agent(app);
  const testEmail = `decks-${Date.now()}@example.com`;
  const testPassword = "Password123!";
  let testUserId;
  let createdDeckId;

  beforeAll(async () => {
    const hashedPassword = await bcrypt.hash(testPassword, 10);
    const [userRes] = await pool.query(
      `INSERT INTO Users (firstName, lastName, email, passwordHash)
       VALUES (?, ?, ?, ?)`,
      ["Deck", "Tester", testEmail, hashedPassword],
    );
    testUserId = userRes.insertId;

    await agent
      .post("/login")
      .send({ email: testEmail, password: testPassword })
      .expect(200);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  afterAll(async () => {
    if (testUserId) {
      await pool.query(
        `DELETE uf FROM UserFlashcards uf
         JOIN UserDecks ud ON uf.deckId = ud.deckId
         WHERE ud.userId = ?`,
        [testUserId],
      );
      await pool.query("DELETE FROM UserDecks WHERE userId = ?", [testUserId]);
      await pool.query("DELETE FROM Users WHERE userId = ?", [testUserId]);
    }
  });

  test("rejects unauthenticated requests with 401", async () => {
    const res = await request(app)
      .post("/api/createFlashcards")
      .send({
        deckTitle: "Unauth Deck",
        flashcards: [{ front: "F1", back: "B1" }],
      });

    expect(res.status).toBe(401);
  });

  test("POST /api/createFlashcards validates deck title and flashcards", async () => {
    const resNoTitle = await agent.post("/api/createFlashcards").send({
      deckTitle: "   ",
      flashcards: [{ front: "F1", back: "B1" }],
    });
    expect(resNoTitle.status).toBe(400);
    expect(resNoTitle.body.message).toBe("Deck title is required.");

    const resLongTitle = await agent.post("/api/createFlashcards").send({
      deckTitle: "a".repeat(51),
      flashcards: [{ front: "F1", back: "B1" }],
    });
    expect(resLongTitle.status).toBe(400);
    expect(resLongTitle.body.message).toBe(
      "Deck title must be 50 characters or fewer.",
    );

    const resEmptyCards = await agent.post("/api/createFlashcards").send({
      deckTitle: "Valid Title",
      flashcards: [],
    });
    expect(resEmptyCards.status).toBe(400);
    expect(resEmptyCards.body.message).toBe(
      "Please add at least one flashcard.",
    );

    const resBlankCard = await agent.post("/api/createFlashcards").send({
      deckTitle: "Valid Title",
      flashcards: [{ front: "Front text", back: "   " }],
    });
    expect(resBlankCard.status).toBe(400);
    expect(resBlankCard.body.message).toBe(
      "All flashcards must have both front and back text.",
    );

    const resLongCard = await agent.post("/api/createFlashcards").send({
      deckTitle: "Valid Title",
      flashcards: [{ front: "x".repeat(501), back: "Back text" }],
    });
    expect(resLongCard.status).toBe(400);
    expect(resLongCard.body.message).toBe(
      "Flashcard front and back text must be 100 characters or fewer.",
    );
  });

  test("POST /api/createFlashcards creates a deck and cards in MySQL", async () => {
    const res = await agent.post("/api/createFlashcards").send({
      deckTitle: "  Test  ",
      flashcards: [
        { front: "What is Test?", back: "Test" },
        { front: "What is Testing?", back: "Testing" },
      ],
    });

    expect(res.status).toBe(201);
    expect(res.body.message).toBe("Flashcard deck created successfully");
    expect(typeof res.body.deckId).toBe("number");
    createdDeckId = res.body.deckId;
  });

  test("GET /api/viewUserDecks returns the logged-in user's decks with cardCount", async () => {
    const res = await agent.get("/api/viewUserDecks");

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);

    const deck = res.body.find((d) => d.deckId === createdDeckId);
    expect(deck).toMatchObject({
      deckId: createdDeckId,
      userId: testUserId,
      deckTitle: "Test",
      cardCount: 2,
    });
  });

  test("GET /api/getUserDecks/:deckId returns deck metadata and ordered flashcards", async () => {
    const res = await agent.get(`/api/getUserDecks/${createdDeckId}`);

    expect(res.status).toBe(200);
    expect(res.body.deck).toEqual({
      deckId: createdDeckId,
      deckTitle: "Test",
    });
    expect(res.body.flashcards).toHaveLength(2);
    expect(res.body.flashcards[0]).toMatchObject({
      flashcardFront: "What is Test?",
      flashcardBack: "Test",
      cardOrder: 1,
    });
    expect(res.body.flashcards[1]).toMatchObject({
      flashcardFront: "What is Testing?",
      flashcardBack: "Testing",
      cardOrder: 2,
    });
  });

  test("GET /api/getUserDecks/:deckId returns 400 for invalid ID and 404 for nonexistent deck", async () => {
    const resInvalid = await agent.get("/api/getUserDecks/not-a-number");
    expect(resInvalid.status).toBe(400);

    const resMissing = await agent.get("/api/getUserDecks/99999999");
    expect(resMissing.status).toBe(404);
    expect(resMissing.body.message).toBe("Deck not found.");
  });

  test("PUT /api/updateUserDeck/:deckId updates title and replaces flashcards", async () => {
    const res = await agent.put(`/api/updateUserDeck/${createdDeckId}`).send({
      deckTitle: "Test",
      flashcards: [{ front: "What is Test?", back: "Test" }],
    });

    expect(res.status).toBe(200);
    expect(res.body.message).toBe("Deck updated successfully.");

    const getRes = await agent.get(`/api/getUserDecks/${createdDeckId}`);
    expect(getRes.body.deck.deckTitle).toBe("Test");
    expect(getRes.body.flashcards).toHaveLength(1);
    expect(getRes.body.flashcards[0]).toMatchObject({
      flashcardFront: "What is Test?",
      flashcardBack: "Test",
      cardOrder: 1,
    });
  });

  test("POST /api/createFlashcards returns 500 on DB failure", async () => {
    const mockConn = {
      beginTransaction: jest.fn().mockResolvedValue(),
      query: jest
        .fn()
        .mockResolvedValueOnce([{ insertId: 555 }])
        .mockRejectedValueOnce(new Error("Card insert failed")),
      commit: jest.fn(),
      rollback: jest.fn().mockResolvedValue(),
      release: jest.fn(),
    };

    jest.spyOn(pool, "getConnection").mockResolvedValueOnce(mockConn);

    const res = await agent.post("/api/createFlashcards").send({
      deckTitle: "Test",
      flashcards: [{ front: "T1", back: "T1" }],
    });

    expect(res.status).toBe(500);
    expect(mockConn.rollback).toHaveBeenCalledTimes(1);
    expect(mockConn.commit).not.toHaveBeenCalled();
    expect(mockConn.release).toHaveBeenCalledTimes(1);
  });

  test("DELETE /api/deleteUserDeck/:deckId removes deck and its flashcards", async () => {
    const res = await agent.delete(`/api/deleteUserDeck/${createdDeckId}`);

    expect(res.status).toBe(200);
    expect(res.body.message).toBe("Deck deleted successfully.");

    const checkRes = await agent.get(`/api/getUserDecks/${createdDeckId}`);
    expect(checkRes.status).toBe(404);
  });
});
