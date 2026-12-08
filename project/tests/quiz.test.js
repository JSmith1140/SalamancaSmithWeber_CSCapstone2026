const request = require("supertest");
const { app, pool, server } = require("../server");

// integration tests
describe("Quiz Integration Tests", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  afterAll(async () => {
    if (pool && pool.end) await pool.end();
    if (server && server.close) server.close();
  });

  test("GET /api/randomQuiz returns up to 20 valid question objects from MySQL", async () => {
    const res = await request(app).get("/api/randomQuiz");

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
    expect(res.body.length).toBeLessThanOrEqual(20);

    res.body.forEach((question) => {
      expect(question).toEqual(
        expect.objectContaining({
          questionId: expect.any(Number),
          questionText: expect.any(String),
          possibleAnswers: expect.any(String),
          domainId: expect.any(Number),
          questionAnswer: expect.any(String),
        }),
      );
    });
  });

  test("GET /api/domainQuiz returns 400 for invalid domain IDs", async () => {
    const res = await request(app).get("/api/domainQuiz?domain=abc");

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Invalid domain selected.");
  });

  test("GET /api/domainQuiz returns 400 when a domain has fewer than 20 questions", async () => {
    jest.spyOn(pool, "query").mockResolvedValueOnce([
      Array.from({ length: 5 }, (_, i) => ({
        questionId: i + 1,
        questionText: `Q${i + 1}`,
        possibleAnswers: "A|B",
        domainId: 1,
        questionAnswer: "A",
        explanation: null,
      })),
    ]);

    const res = await request(app).get("/api/domainQuiz?domain=1");

    expect(res.status).toBe(400);
    expect(res.body.message).toContain(
      "This domain only has 5 questions available.",
    );
  });

  test("GET /api/domainQuiz returns 20 questions when domain has enough rows", async () => {
    const res = await request(app).get("/api/domainQuiz?domain=3");

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body).toHaveLength(20);
    res.body.forEach((q) => {
      expect(q.domainId).toBe(3);
    });
  });

  test("GET /api/randomQuiz returns 500 when the database fails", async () => {
    jest
      .spyOn(pool, "query")
      .mockRejectedValueOnce(new Error("Database connection error"));

    const res = await request(app).get("/api/randomQuiz");

    expect(res.status).toBe(500);
    expect(res.body.message).toBe("Something went wrong. Please try again.");
  });
});
