import { MonPayError } from "./errors.js";
import { validateQrConfig, validateDeeplinkConfig } from "./config.js";
import type {
  MonPayQrConfig,
  MonPayDeeplinkConfig,
  MonPayQrRequest,
  MonPayQrResponse,
  MonPayCheckResponse,
  MonPayCallback,
  MonPayTokenResponse,
  DeeplinkCreateRequest,
  DeeplinkCreateResponse,
  DeeplinkCheckResponse,
  DeeplinkCallback,
  InvoiceType,
} from "./types.js";

// ── QR Client ──

/**
 * MonPay QR payment client.
 *
 * Uses HTTP Basic Auth (username:accountId) to generate and check QR payments.
 *
 * @example
 * ```ts
 * const client = new MonPayQrClient({
 *   endpoint: "https://api.monpay.mn",
 *   username: "my-username",
 *   accountId: "my-account-id",
 *   callbackUrl: "https://example.com/callback",
 * });
 *
 * const qr = await client.generateQr(5000);
 * console.log(qr.result.qrcode, qr.result.uuid);
 * ```
 */
export class MonPayQrClient {
  private readonly config: MonPayQrConfig;
  private readonly authHeader: string;

  constructor(config: MonPayQrConfig) {
    validateQrConfig(config);
    this.config = config;
    this.authHeader = "Basic " + btoa(`${config.username}:${config.accountId}`);
  }

  /**
   * Generate a QR code for a payment.
   *
   * @param amount - Payment amount in MNT
   * @returns QR code response containing the QR image and UUID
   */
  async generateQr(amount: number): Promise<MonPayQrResponse> {
    const body: MonPayQrRequest = {
      amount,
      string: this.config.username,
      generateUuid: true,
      callbackUrl: this.config.callbackUrl,
    };

    const url = `${this.config.endpoint}/rest/branch/qrpurchase/generate`;

    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: this.authHeader,
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new MonPayError(
        `QR generate failed: ${res.status} ${res.statusText}`,
        res.status,
        text,
      );
    }

    return (await res.json()) as MonPayQrResponse;
  }

  /**
   * Check the payment status of a QR code by its UUID.
   *
   * @param uuid - The UUID returned from generateQr
   * @returns Payment check response
   */
  async checkQr(uuid: string): Promise<MonPayCheckResponse> {
    const url = `${this.config.endpoint}/rest/branch/qrpurchase/check?uuid=${encodeURIComponent(uuid)}`;

    const res = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: this.authHeader,
      },
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new MonPayError(
        `QR check failed: ${res.status} ${res.statusText}`,
        res.status,
        text,
      );
    }

    return (await res.json()) as MonPayCheckResponse;
  }

  /**
   * Parse a MonPay QR callback URL into a typed object.
   *
   * @param url - The callback URL with query parameters
   * @returns Parsed callback data
   */
  parseCallback(url: URL): MonPayCallback {
    return {
      amount: Number(url.searchParams.get("amount") ?? "0"),
      uuid: url.searchParams.get("uuid") ?? "",
      status: url.searchParams.get("status") ?? "",
      tnxId: url.searchParams.get("tnxId") ?? "",
    };
  }
}

// ── Deeplink Client ──

/**
 * MonPay Deeplink payment client.
 *
 * Uses OAuth2 client_credentials to obtain a Bearer token, then creates
 * and checks deeplink invoices.
 *
 * @example
 * ```ts
 * const client = new MonPayDeeplinkClient({
 *   endpoint: "https://api.monpay.mn",
 *   clientId: "my-client-id",
 *   clientSecret: "my-client-secret",
 *   grantType: "client_credentials",
 *   webhookUrl: "https://example.com/webhook",
 *   redirectUrl: "https://example.com/redirect",
 * });
 *
 * const invoice = await client.createDeeplink(5000, "P2B", "branch1", "Order #123");
 * console.log(invoice.result.id);
 * ```
 */
export class MonPayDeeplinkClient {
  private readonly config: MonPayDeeplinkConfig;
  private accessToken: string | null = null;

  constructor(config: MonPayDeeplinkConfig) {
    validateDeeplinkConfig(config);
    this.config = config;
  }

  /**
   * Obtain or refresh the OAuth2 access token.
   *
   * This is called automatically before each API request.
   * You can also call it manually to pre-authenticate.
   */
  async authenticate(): Promise<void> {
    const url = `${this.config.endpoint}/oauth/token`;

    const body = new URLSearchParams({
      client_id: this.config.clientId,
      client_secret: this.config.clientSecret,
      grant_type: this.config.grantType,
    });

    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: body.toString(),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new MonPayError(
        `OAuth token request failed: ${res.status} ${res.statusText}`,
        res.status,
        text,
      );
    }

    const data = (await res.json()) as MonPayTokenResponse;
    this.accessToken = data.access_token;
  }

  /**
   * Ensure we have a valid access token, fetching one if needed.
   */
  private async ensureAuth(): Promise<string> {
    if (!this.accessToken) {
      await this.authenticate();
    }
    return this.accessToken!;
  }

  /**
   * Create a deeplink invoice.
   *
   * @param amount - Payment amount in MNT
   * @param invoiceType - Type of invoice (P2P, P2B, or B2B)
   * @param branchUsername - Receiver branch username
   * @param description - Invoice description
   * @param invoiceId - Optional existing invoice ID to include in the redirect
   * @returns Created invoice response
   */
  async createDeeplink(
    amount: number,
    invoiceType: InvoiceType,
    branchUsername: string,
    description: string,
    invoiceId?: string,
  ): Promise<DeeplinkCreateResponse> {
    const token = await this.ensureAuth();

    let redirectUri = this.config.redirectUrl;
    if (invoiceId) {
      redirectUri = `${this.config.redirectUrl}?invoiceId=${encodeURIComponent(invoiceId)}`;
    }

    const body: DeeplinkCreateRequest = {
      redirectUri,
      amount,
      clientServiceUrl: this.config.webhookUrl,
      receiver: branchUsername,
      invoiceType,
      description,
    };

    const url = `${this.config.endpoint}/api/oauth/invoice`;

    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new MonPayError(
        `Deeplink create failed: ${res.status} ${res.statusText}`,
        res.status,
        text,
      );
    }

    return (await res.json()) as DeeplinkCreateResponse;
  }

  /**
   * Check the status of a deeplink invoice.
   *
   * @param invoiceId - The invoice ID to check
   * @returns Invoice status response
   */
  async checkInvoice(invoiceId: number): Promise<DeeplinkCheckResponse> {
    const token = await this.ensureAuth();

    const url = `${this.config.endpoint}/api/oauth/invoice/${invoiceId}`;

    const res = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new MonPayError(
        `Invoice check failed: ${res.status} ${res.statusText}`,
        res.status,
        text,
      );
    }

    return (await res.json()) as DeeplinkCheckResponse;
  }

  /**
   * Parse a MonPay deeplink callback URL into a typed object.
   *
   * @param url - The callback URL with query parameters
   * @returns Parsed callback data
   */
  parseCallback(url: URL): DeeplinkCallback {
    return {
      amount: Number(url.searchParams.get("amount") ?? "0"),
      invoiceId: url.searchParams.get("invoiceId") ?? "",
      status: url.searchParams.get("status") ?? "",
      tnxId: url.searchParams.get("tnxId") ?? "",
      info: url.searchParams.get("info") ?? "",
    };
  }
}
