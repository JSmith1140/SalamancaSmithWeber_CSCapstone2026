const request = require("supertest");
const { app, pool, server } = require("../server");

describe("Resource Library API Integration Tests", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  afterAll(async () => {
    if (pool && pool.end) await pool.end();
    if (server && server.close) server.close();
  });

  test("GET /resources returns resources and hasMore boolean from MySQL", async () => {
    const res = await request(app).get("/resources");

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.resources)).toBe(true);
    expect(typeof res.body.hasMore).toBe("boolean");
    expect(res.body.resources.length).toBeLessThanOrEqual(8);

    res.body.resources.forEach((resource) => {
      expect(resource).toEqual(
        expect.objectContaining({
          resourceId: expect.any(Number),
          title: expect.any(String),
          mediaType: expect.any(String),
          contentUrl: expect.any(String),
          domainName: expect.any(String),
        }),
      );
    });
  });

  test("GET /resources returns 400 for invalid parameters", async () => {
    const invalidQueries = [
      "/resources?page=0",
      "/resources?page=-2",
      "/resources?page=abc",
      "/resources?limit=0",
      "/resources?limit=101",
      "/resources?limit=xyz",
    ];

    for (const url of invalidQueries) {
      const res = await request(app).get(url);
      expect(res.status).toBe(400);
      expect(res.body.error).toBe("Invalid pagination parameters");
    }
  });

  test("GET /resources returns 400 for invalid domainIds", async () => {
    const invalidDomainQueries = [
      "/resources?domainIds=0",
      "/resources?domainIds=-1",
      "/resources?domainIds=1,abc",
      "/resources?domainIds=01",
    ];

    for (const url of invalidDomainQueries) {
      const res = await request(app).get(url);
      expect(res.status).toBe(400);
      expect(res.body.error).toBe("Invalid domain selection");
    }
  });

  test("GET /resources returns 400 for invalid or duplicate mediaTypes", async () => {
    const resInvalid = await request(app).get(
      "/resources?mediaTypes=video,invalidType",
    );
    expect(resInvalid.status).toBe(400);
    expect(resInvalid.body.error).toBe("Invalid media type selection");

    const resDuplicate = await request(app).get(
      "/resources?mediaTypes=video,video",
    );
    expect(resDuplicate.status).toBe(400);
    expect(resDuplicate.body.error).toBe("Invalid media type selection");
  });

  test("GET /resources builds search, domainIds, and mediaTypes SQL filters and computes hasMore", async () => {
    // Return 3 rows for limit=2 to verify hasMore === true and slicing to 2 items
    const mockRows = [
      {
        resourceId: 1,
        title: "Test 1",
        resourceDescription: "Desc 1",
        mediaType: "guide",
        contentUrl: "https://example.com/1",
        domainName: "All Domains",
      },
      {
        resourceId: 2,
        title: "Test 2",
        resourceDescription: "Desc 2",
        mediaType: "video",
        contentUrl: "https://example.com/2",
        domainName: "All Domains",
      },
      {
        resourceId: 3,
        title: "Test 3",
        resourceDescription: "Desc 3",
        mediaType: "guide",
        contentUrl: "https://example.com/3",
        domainName: "All Domains",
      },
    ];

    const spy = jest.spyOn(pool, "query").mockResolvedValueOnce([mockRows]);

    const res = await request(app).get(
      "/resources?page=2&limit=2&search=Test&domainIds=1,3&mediaTypes=guide,video",
    );

    expect(res.status).toBe(200);
    expect(res.body.hasMore).toBe(true);
    expect(res.body.resources).toHaveLength(2);
    expect(res.body.resources[0].resourceId).toBe(1);
    expect(res.body.resources[1].resourceId).toBe(2);

    expect(spy).toHaveBeenCalledWith(
      expect.stringContaining("LIMIT 3 OFFSET 2"),
      ["%Test%", "1", "3", "guide", "video"],
    );
  });

  test("GET /resources sets hasMore to false when returned rows do not exceed limit", async () => {
    jest.spyOn(pool, "query").mockResolvedValueOnce([
      [
        {
          resourceId: 10,
          title: "Test Worksheet",
          resourceDescription: null,
          mediaType: "worksheet",
          contentUrl: "https://example.com/ws",
          domainName: "General",
        },
      ],
    ]);

    const res = await request(app).get("/resources?limit=8");

    expect(res.status).toBe(200);
    expect(res.body.hasMore).toBe(false);
    expect(res.body.resources).toHaveLength(1);
  });

  test("GET /resources returns 500 when the database query fails", async () => {
    jest
      .spyOn(pool, "query")
      .mockRejectedValueOnce(new Error("Database connection error"));

    const res = await request(app).get("/resources");

    expect(res.status).toBe(500);
    expect(res.body.error).toBe("Failed to retrieve resources");
  });
});
