const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const examCode = fs.readFileSync(
  path.resolve(__dirname, "../public/exam.js"),
  "utf8",
);

// simulate browser so tests can run correctly
function createExamEnvironment() {
  const dom = new JSDOM(
    `<!DOCTYPE html>
     <body>
       <span id="timeRemaining"></span>
       <span id="timer"></span>
       <div id="examArea" hidden></div>
       <div id="questionProgress"></div>
       <div id="questionContainer"></div>
       <button id="nextQuestion"></button>
       <div id="examMessage"></div>
     </body>`,
    { runScripts: "dangerously" },
  );

  dom.window.fetch = jest.fn(() =>
    Promise.resolve({
      ok: true,
      json: () => Promise.resolve([]),
    }),
  );

  const scriptEl = dom.window.document.createElement("script");
  scriptEl.textContent = examCode;
  dom.window.document.body.appendChild(scriptEl);

  return dom.window;
}

// unit testing
describe("Exam unit tests", () => {
  let win;

  beforeEach(() => {
    jest.useFakeTimers();
    win = createExamEnvironment();
  });

  afterEach(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
    win.close();
  });

  test("normalize() trims whitespace and lowercases strings", () => {
    expect(win.normalize("  Answer A  ")).toBe("answer a");
    expect(win.normalize(null)).toBe("");
    expect(win.normalize(undefined)).toBe("");
  });

  test("buildReviewCard() highlights correct and chosen answers", () => {
    const question = {
      questionText: "What is 2 + 2?",
      possibleAnswers: ["3", "4"],
      questionAnswer: "4",
      explanation: "Basic addition.",
    };

    const card = win.buildReviewCard(question, "3", 1);

    expect(card.textContent).toContain("1. What is 2 + 2?");
    expect(card.textContent).toContain("Correct answer");
    expect(card.textContent).toContain("Your answer");
    expect(card.textContent).toContain("Explanation: Basic addition.");
  });

  test("updateTimer() formats countdown and auto-submits at 00:00:00", async () => {
    await Promise.resolve();

    expect(win.document.getElementById("timer").textContent).toBe("03:00:00");

    jest.advanceTimersByTime(1000);
    expect(win.document.getElementById("timer").textContent).toBe("02:59:59");

    jest.advanceTimersByTime(3 * 60 * 60 * 1000);
    expect(win.document.getElementById("questionProgress").textContent).toBe(
      "Exam Complete",
    );
    expect(win.document.getElementById("timer").style.display).toBe("none");
  });
});

const request = require("supertest");
const { app, pool, server } = require("../server");

// integration testing
describe("Integration Test", () => {
  afterAll(async () => {
    if (pool && pool.end) await pool.end();
    if (server && server.close) server.close();
  });

  test("GET /api/exam queries MySQL and returns valid question objects", async () => {
    const res = await request(app).get("/api/exam");

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
    expect(res.body.length).toBeLessThanOrEqual(150);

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
      expect(
        typeof question.explanation === "string" ||
          question.explanation === null,
      ).toBe(true);
    });
  });
});
