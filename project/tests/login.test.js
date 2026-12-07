const request = require("supertest");
const { randomUUID } = require("crypto");

const { app, pool } = require("../server");

const password = "PlateTest1!";
let registeredEmail;

// delete test user after completing test
afterAll(async () => {
  if (pool) {
    await pool.query("DELETE FROM Users WHERE email LIKE ?", [
      "login-%@example.com",
    ]);
    await pool.end();
  }
});

// TC-LOG-001: USER LOGIN

describe("TC-LOG-001: User Login", () => {
  beforeAll(async () => {
    registeredEmail = `login-${randomUUID()}@example.com`;

    // Create a registered account for login tests
    await request(app).post("/register").send({
      firstName: "Login",
      lastName: "Tester",
      email: registeredEmail,
      password: password,
    });
  });

  test("PASS: A registered user can successfully login", async () => {
    const agent = request.agent(app);

    const response = await agent.post("/login").send({
      email: registeredEmail,
      password: password,
    });

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Login successful");

    const userResponse = await agent.get("/api/me");

    expect(userResponse.status).toBe(200);
    expect(userResponse.body.firstName).toBe("Login");
  });

  test("FAIL: Login should reject an incorrect password", async () => {
    const response = await request(app).post("/login").send({
      email: registeredEmail,
      password: "WrongPassword1!",
    });

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Invalid email or password");
  });

  test("FAIL: Login should reject an email that does not exist", async () => {
    const response = await request(app)
      .post("/login")
      .send({
        email: `unknown-${randomUUID()}@example.com`,
        password: password,
      });

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Invalid email or password");
  });

  test("FAIL: Login should reject missing fields", async () => {
    const response = await request(app).post("/login").send({
      email: registeredEmail,
    });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Please fill in all fields");
  });
});
