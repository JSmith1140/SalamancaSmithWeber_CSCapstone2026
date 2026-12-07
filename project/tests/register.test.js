const request = require("supertest");
const bcrypt = require("bcrypt");
const { randomUUID } = require("crypto");

const { app, pool } = require("../server");

const password = "PlateTest1!";
const testEmail = `test-${randomUUID()}@example.com`;

// delete test user after completing test
afterAll(async () => {
  if (pool) {
    await pool.query("DELETE FROM Users WHERE email LIKE ?", [
      "test-%@example.com",
    ]);
    await pool.end();
  }
});

// TC-REG-001: USER REGISTRATION

describe("TC-REG-001: User Registration", () => {
  test("PASS: A new user can successfully register", async () => {
    const response = await request(app).post("/register").send({
      firstName: "Test",
      lastName: "User",
      email: testEmail,
      password: password,
    });

    expect(response.status).toBe(201);
    expect(response.body.message).toBe("Account created successfully");

    // Verify account was actually saved in MySQL
    const [users] = await pool.query("SELECT * FROM Users WHERE email = ?", [
      testEmail,
    ]);

    expect(users.length).toBe(1);

    // Verify password was hashed, not stored as plain text
    expect(users[0].passwordHash).not.toBe(password);
    expect(await bcrypt.compare(password, users[0].passwordHash)).toBe(true);
  });

  test("FAIL: Registration should reject an existing email", async () => {
    const response = await request(app).post("/register").send({
      firstName: "Test",
      lastName: "User",
      email: testEmail,
      password: password,
    });

    expect(response.status).toBe(409);
    expect(response.body.message).toBe(
      "An account with that email already exists",
    );
  });

  test("FAIL: Registration should reject missing fields", async () => {
    const response = await request(app)
      .post("/register")
      .send({
        firstName: "Test",
        email: `missing-${randomUUID()}@example.com`,
      });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Please fill in all fields");
  });

  test("FAIL: Registration should reject passwords shorter than 8 characters", async () => {
    const response = await request(app)
      .post("/register")
      .send({
        firstName: "Test",
        lastName: "User",
        email: `short-${randomUUID()}@example.com`,
        password: "123",
      });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe(
      "Password must be at least 8 characters",
    );
  });
});
