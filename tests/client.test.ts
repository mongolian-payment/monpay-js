import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  MonPayQrClient,
  MonPayDeeplinkClient,
  MonPayError,
} from "../src/index.js";
import type {
  MonPayQrResponse,
  MonPayCheckResponse,
  DeeplinkCreateResponse,
  DeeplinkCheckResponse,
} from "../src/index.js";

// ── Helpers ──

function mockFetch(body: unknown, status = 200) {
  return vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    statusText: status === 200 ? "OK" : "Error",
    json: () => Promise.resolve(body),
    text: () => Promise.resolve(JSON.stringify(body)),
  });
}

// ── QR Client Tests ──

describe("MonPayQrClient", () => {
  const config = {
    endpoint: "https://api.monpay.mn",
    username: "testuser",
    accountId: "testacc123",
    callbackUrl: "https://example.com/callback",
  };

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("should throw if config is missing required fields", () => {
    expect(() => new MonPayQrClient({ ...config, endpoint: "" })).toThrow(
      "endpoint is required",
    );
    expect(() => new MonPayQrClient({ ...config, username: "" })).toThrow(
      "username is required",
    );
    expect(() => new MonPayQrClient({ ...config, accountId: "" })).toThrow(
      "accountId is required",
    );
    expect(() => new MonPayQrClient({ ...config, callbackUrl: "" })).toThrow(
      "callbackUrl is required",
    );
  });

  it("should generate a QR code", async () => {
    const mockResponse: MonPayQrResponse = {
      code: 0,
      info: "success",
      result: {
        qrcode: "base64-qr-data",
        uuid: "test-uuid-123",
      },
    };

    const fetchSpy = mockFetch(mockResponse);
    vi.stubGlobal("fetch", fetchSpy);

    const client = new MonPayQrClient(config);
    const result = await client.generateQr(5000);

    expect(result).toEqual(mockResponse);
    expect(fetchSpy).toHaveBeenCalledOnce();

    const [url, options] = fetchSpy.mock.calls[0];
    expect(url).toBe(
      "https://api.monpay.mn/rest/branch/qrpurchase/generate",
    );
    expect(options.method).toBe("POST");
    expect(options.headers["Content-Type"]).toBe("application/json");
    expect(options.headers["Authorization"]).toMatch(/^Basic /);

    const body = JSON.parse(options.body);
    expect(body.amount).toBe(5000);
    expect(body.string).toBe("testuser");
    expect(body.generateUuid).toBe(true);
    expect(body.callbackUrl).toBe("https://example.com/callback");
  });

  it("should check QR payment status", async () => {
    const mockResponse: MonPayCheckResponse = {
      code: 0,
      info: "success",
      result: {
        uuid: "test-uuid-123",
        usedAt: 1700000000,
        usedById: 42,
        transactionId: "txn-456",
        amount: 5000,
        createdAt: 1699999000,
        userPhone: "99001122",
        userAccountNo: "1234567890",
        userVatId: "VAT123",
        usedAtUI: "2024-01-01",
        createdAtUI: "2024-01-01",
        amountUI: "5,000",
      },
    };

    const fetchSpy = mockFetch(mockResponse);
    vi.stubGlobal("fetch", fetchSpy);

    const client = new MonPayQrClient(config);
    const result = await client.checkQr("test-uuid-123");

    expect(result).toEqual(mockResponse);

    const [url, options] = fetchSpy.mock.calls[0];
    expect(url).toBe(
      "https://api.monpay.mn/rest/branch/qrpurchase/check?uuid=test-uuid-123",
    );
    expect(options.method).toBe("GET");
    expect(options.headers["Authorization"]).toMatch(/^Basic /);
  });

  it("should throw MonPayError on failed QR generate", async () => {
    const fetchSpy = mockFetch({ error: "unauthorized" }, 401);
    vi.stubGlobal("fetch", fetchSpy);

    const client = new MonPayQrClient(config);

    await expect(client.generateQr(5000)).rejects.toThrow(MonPayError);
    await expect(client.generateQr(5000)).rejects.toThrow("QR generate failed");
  });

  it("should throw MonPayError on failed QR check", async () => {
    const fetchSpy = mockFetch({ error: "not found" }, 404);
    vi.stubGlobal("fetch", fetchSpy);

    const client = new MonPayQrClient(config);

    await expect(client.checkQr("invalid")).rejects.toThrow(MonPayError);
    await expect(client.checkQr("invalid")).rejects.toThrow("QR check failed");
  });

  it("should parse QR callback URL", () => {
    const client = new MonPayQrClient(config);
    const url = new URL(
      "https://example.com/callback?amount=5000&uuid=abc-123&status=paid&tnxId=txn-456",
    );

    const result = client.parseCallback(url);

    expect(result).toEqual({
      amount: 5000,
      uuid: "abc-123",
      status: "paid",
      tnxId: "txn-456",
    });
  });

  it("should use correct Basic Auth encoding", () => {
    const fetchSpy = mockFetch({ code: 0, info: "", result: { qrcode: "", uuid: "" } });
    vi.stubGlobal("fetch", fetchSpy);

    const client = new MonPayQrClient(config);
    client.generateQr(1000);

    const expectedAuth = "Basic " + btoa("testuser:testacc123");
    const [, options] = fetchSpy.mock.calls[0];
    expect(options.headers["Authorization"]).toBe(expectedAuth);
  });
});

// ── Deeplink Client Tests ──

describe("MonPayDeeplinkClient", () => {
  const config = {
    endpoint: "https://api.monpay.mn",
    clientId: "test-client-id",
    clientSecret: "test-client-secret",
    grantType: "client_credentials",
    webhookUrl: "https://example.com/webhook",
    redirectUrl: "https://example.com/redirect",
  };

  const tokenResponse = {
    access_token: "test-token-abc",
    token_type: "Bearer",
  };

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("should throw if config is missing required fields", () => {
    expect(() => new MonPayDeeplinkClient({ ...config, endpoint: "" })).toThrow(
      "endpoint is required",
    );
    expect(() => new MonPayDeeplinkClient({ ...config, clientId: "" })).toThrow(
      "clientId is required",
    );
    expect(
      () => new MonPayDeeplinkClient({ ...config, clientSecret: "" }),
    ).toThrow("clientSecret is required");
    expect(
      () => new MonPayDeeplinkClient({ ...config, grantType: "" }),
    ).toThrow("grantType is required");
    expect(
      () => new MonPayDeeplinkClient({ ...config, webhookUrl: "" }),
    ).toThrow("webhookUrl is required");
    expect(
      () => new MonPayDeeplinkClient({ ...config, redirectUrl: "" }),
    ).toThrow("redirectUrl is required");
  });

  it("should authenticate and get access token", async () => {
    const fetchSpy = mockFetch(tokenResponse);
    vi.stubGlobal("fetch", fetchSpy);

    const client = new MonPayDeeplinkClient(config);
    await client.authenticate();

    const [url, options] = fetchSpy.mock.calls[0];
    expect(url).toBe("https://api.monpay.mn/oauth/token");
    expect(options.method).toBe("POST");
    expect(options.headers["Content-Type"]).toBe(
      "application/x-www-form-urlencoded",
    );
    expect(options.body).toContain("client_id=test-client-id");
    expect(options.body).toContain("client_secret=test-client-secret");
    expect(options.body).toContain("grant_type=client_credentials");
  });

  it("should throw MonPayError on failed authentication", async () => {
    const fetchSpy = mockFetch({ error: "invalid_client" }, 401);
    vi.stubGlobal("fetch", fetchSpy);

    const client = new MonPayDeeplinkClient(config);
    await expect(client.authenticate()).rejects.toThrow(MonPayError);
    await expect(client.authenticate()).rejects.toThrow("OAuth token request failed");
  });

  it("should create a deeplink invoice with auto-auth", async () => {
    const invoiceResponse: DeeplinkCreateResponse = {
      code: "SUCCESS",
      intCode: 0,
      info: "success",
      result: {
        id: 12345,
        receiver: "branch1",
        amount: 10000,
        userId: 1,
        miniAppId: 1,
        createDate: "2024-01-01",
        updateDate: "2024-01-01",
        status: "NEW",
        description: "Test order",
        redirectUri: "https://example.com/redirect",
        invoiceType: "P2B",
      },
    };

    let callCount = 0;
    const fetchSpy = vi.fn().mockImplementation(() => {
      callCount++;
      if (callCount === 1) {
        // First call: OAuth token
        return Promise.resolve({
          ok: true,
          status: 200,
          statusText: "OK",
          json: () => Promise.resolve(tokenResponse),
          text: () => Promise.resolve(JSON.stringify(tokenResponse)),
        });
      }
      // Second call: Create invoice
      return Promise.resolve({
        ok: true,
        status: 200,
        statusText: "OK",
        json: () => Promise.resolve(invoiceResponse),
        text: () => Promise.resolve(JSON.stringify(invoiceResponse)),
      });
    });
    vi.stubGlobal("fetch", fetchSpy);

    const client = new MonPayDeeplinkClient(config);
    const result = await client.createDeeplink(
      10000,
      "P2B",
      "branch1",
      "Test order",
    );

    expect(result).toEqual(invoiceResponse);
    expect(fetchSpy).toHaveBeenCalledTimes(2);

    // Verify OAuth call
    const [tokenUrl] = fetchSpy.mock.calls[0];
    expect(tokenUrl).toBe("https://api.monpay.mn/oauth/token");

    // Verify invoice creation call
    const [invoiceUrl, invoiceOptions] = fetchSpy.mock.calls[1];
    expect(invoiceUrl).toBe("https://api.monpay.mn/api/oauth/invoice");
    expect(invoiceOptions.method).toBe("POST");
    expect(invoiceOptions.headers["Authorization"]).toBe(
      "Bearer test-token-abc",
    );

    const body = JSON.parse(invoiceOptions.body);
    expect(body.amount).toBe(10000);
    expect(body.invoiceType).toBe("P2B");
    expect(body.receiver).toBe("branch1");
    expect(body.description).toBe("Test order");
    expect(body.redirectUri).toBe("https://example.com/redirect");
    expect(body.clientServiceUrl).toBe("https://example.com/webhook");
  });

  it("should append invoiceId to redirect URL when provided", async () => {
    const invoiceResponse: DeeplinkCreateResponse = {
      code: "SUCCESS",
      intCode: 0,
      info: "success",
      result: {
        id: 12345,
        receiver: "branch1",
        amount: 10000,
        userId: 1,
        miniAppId: 1,
        createDate: "2024-01-01",
        updateDate: "2024-01-01",
        status: "NEW",
        description: "Test",
        redirectUri: "https://example.com/redirect?invoiceId=inv-99",
        invoiceType: "P2B",
      },
    };

    let callCount = 0;
    const fetchSpy = vi.fn().mockImplementation(() => {
      callCount++;
      if (callCount === 1) {
        return Promise.resolve({
          ok: true,
          status: 200,
          statusText: "OK",
          json: () => Promise.resolve(tokenResponse),
          text: () => Promise.resolve(JSON.stringify(tokenResponse)),
        });
      }
      return Promise.resolve({
        ok: true,
        status: 200,
        statusText: "OK",
        json: () => Promise.resolve(invoiceResponse),
        text: () => Promise.resolve(JSON.stringify(invoiceResponse)),
      });
    });
    vi.stubGlobal("fetch", fetchSpy);

    const client = new MonPayDeeplinkClient(config);
    await client.createDeeplink(10000, "P2B", "branch1", "Test", "inv-99");

    const [, invoiceOptions] = fetchSpy.mock.calls[1];
    const body = JSON.parse(invoiceOptions.body);
    expect(body.redirectUri).toBe(
      "https://example.com/redirect?invoiceId=inv-99",
    );
  });

  it("should check invoice status", async () => {
    const checkResponse: DeeplinkCheckResponse = {
      code: "SUCCESS",
      intCode: 0,
      info: "success",
      result: {
        id: 12345,
        receiver: "branch1",
        amount: 10000,
        userId: 1,
        miniAppId: 1,
        createDate: "2024-01-01",
        updateDate: "2024-01-01",
        status: "PAID",
        description: "Test",
        statusInfo: "Payment completed",
        redirectUri: "https://example.com/redirect",
        invoiceType: "P2B",
        bankName: "KHAN",
        bankAccount: "1234567890",
        bankAccountName: "Test User",
      },
    };

    let callCount = 0;
    const fetchSpy = vi.fn().mockImplementation(() => {
      callCount++;
      if (callCount === 1) {
        return Promise.resolve({
          ok: true,
          status: 200,
          statusText: "OK",
          json: () => Promise.resolve(tokenResponse),
          text: () => Promise.resolve(JSON.stringify(tokenResponse)),
        });
      }
      return Promise.resolve({
        ok: true,
        status: 200,
        statusText: "OK",
        json: () => Promise.resolve(checkResponse),
        text: () => Promise.resolve(JSON.stringify(checkResponse)),
      });
    });
    vi.stubGlobal("fetch", fetchSpy);

    const client = new MonPayDeeplinkClient(config);
    const result = await client.checkInvoice(12345);

    expect(result).toEqual(checkResponse);

    const [invoiceUrl, invoiceOptions] = fetchSpy.mock.calls[1];
    expect(invoiceUrl).toBe("https://api.monpay.mn/api/oauth/invoice/12345");
    expect(invoiceOptions.method).toBe("GET");
    expect(invoiceOptions.headers["Authorization"]).toBe(
      "Bearer test-token-abc",
    );
  });

  it("should reuse existing token on subsequent calls", async () => {
    const checkResponse: DeeplinkCheckResponse = {
      code: "SUCCESS",
      intCode: 0,
      info: "success",
      result: {
        id: 1,
        receiver: "b",
        amount: 100,
        userId: 1,
        miniAppId: 1,
        createDate: "",
        updateDate: "",
        status: "NEW",
        description: "",
        statusInfo: "",
        redirectUri: "",
        invoiceType: "P2B",
        bankName: "KHAN",
        bankAccount: "",
        bankAccountName: "",
      },
    };

    let callCount = 0;
    const fetchSpy = vi.fn().mockImplementation(() => {
      callCount++;
      if (callCount === 1) {
        return Promise.resolve({
          ok: true,
          status: 200,
          statusText: "OK",
          json: () => Promise.resolve(tokenResponse),
          text: () => Promise.resolve(JSON.stringify(tokenResponse)),
        });
      }
      return Promise.resolve({
        ok: true,
        status: 200,
        statusText: "OK",
        json: () => Promise.resolve(checkResponse),
        text: () => Promise.resolve(JSON.stringify(checkResponse)),
      });
    });
    vi.stubGlobal("fetch", fetchSpy);

    const client = new MonPayDeeplinkClient(config);

    // First call: triggers auth + check
    await client.checkInvoice(1);
    expect(fetchSpy).toHaveBeenCalledTimes(2);

    // Second call: reuses token, only check
    await client.checkInvoice(2);
    expect(fetchSpy).toHaveBeenCalledTimes(3);
  });

  it("should parse deeplink callback URL", () => {
    const client = new MonPayDeeplinkClient(config);
    const url = new URL(
      "https://example.com/webhook?amount=10000&invoiceId=inv-123&status=paid&tnxId=txn-789&info=success",
    );

    const result = client.parseCallback(url);

    expect(result).toEqual({
      amount: 10000,
      invoiceId: "inv-123",
      status: "paid",
      tnxId: "txn-789",
      info: "success",
    });
  });

  it("should handle missing callback params with defaults", () => {
    const client = new MonPayDeeplinkClient(config);
    const url = new URL("https://example.com/webhook");

    const result = client.parseCallback(url);

    expect(result).toEqual({
      amount: 0,
      invoiceId: "",
      status: "",
      tnxId: "",
      info: "",
    });
  });
});

// ── MonPayError Tests ──

describe("MonPayError", () => {
  it("should be an instance of Error", () => {
    const err = new MonPayError("test");
    expect(err).toBeInstanceOf(Error);
    expect(err).toBeInstanceOf(MonPayError);
  });

  it("should store statusCode and response", () => {
    const err = new MonPayError("failed", 500, { detail: "server error" });
    expect(err.message).toBe("failed");
    expect(err.statusCode).toBe(500);
    expect(err.response).toEqual({ detail: "server error" });
    expect(err.name).toBe("MonPayError");
  });
});
