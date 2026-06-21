# @mongolian-payment/monpay

MonPay payment SDK for Node.js — QR payments and deeplink invoices, zero dependencies.

[![npm version](https://img.shields.io/npm/v/@mongolian-payment/monpay.svg)](https://www.npmjs.com/package/@mongolian-payment/monpay)
[![license](https://img.shields.io/npm/l/@mongolian-payment/monpay.svg)](./LICENSE)

> Part of the **[mongolian-payment](https://github.com/mongolian-payment)** SDK suite.
> Also available for Python: **[mongolian-payment-monpay](https://pypi.org/project/mongolian-payment-monpay/)** ([source](https://github.com/mongolian-payment/monpay-py)).

## Requirements

- Node.js >= 18.0.0 (uses native `fetch`)

## Installation

```bash
npm install @mongolian-payment/monpay
```

## Quick Start

MonPay supports two payment flows: QR payments (HTTP Basic Auth) and deeplink
invoices (OAuth2).

### QR Payments

```typescript
import { MonPayQrClient } from "@mongolian-payment/monpay";

const client = new MonPayQrClient({
  endpoint: "https://api.monpay.mn",
  username: "YOUR_USERNAME",
  accountId: "YOUR_ACCOUNT_ID",
  callbackUrl: "https://yourapp.com/monpay/callback",
});

// Generate a QR code
const qr = await client.generateQr(5000);
console.log(qr.result.qrcode); // base64 QR image
console.log(qr.result.uuid);   // UUID for tracking

// Check payment status
const status = await client.checkQr(qr.result.uuid);
console.log(status.result.transactionId);

// Parse a callback URL
const callback = client.parseCallback(new URL(callbackUrl));
console.log(callback.amount, callback.status);
```

### Deeplink Invoices

```typescript
import { MonPayDeeplinkClient } from "@mongolian-payment/monpay";

const client = new MonPayDeeplinkClient({
  endpoint: "https://api.monpay.mn",
  clientId: "YOUR_CLIENT_ID",
  clientSecret: "YOUR_CLIENT_SECRET",
  grantType: "client_credentials",
  webhookUrl: "https://yourapp.com/monpay/webhook",
  redirectUrl: "https://yourapp.com/monpay/redirect",
});

// Create a deeplink invoice (auto-authenticates)
const invoice = await client.createDeeplink(
  10000,       // amount
  "P2B",       // invoiceType: "P2P" | "P2B" | "B2B"
  "branch1",   // branchUsername (receiver)
  "Order #42", // description
);
console.log(invoice.result.id);

// Check invoice status
const status = await client.checkInvoice(invoice.result.id);
console.log(status.result.status, status.result.bankName);

// Parse a callback URL
const callback = client.parseCallback(new URL(webhookUrl));
console.log(callback.invoiceId, callback.status);
```

## Configuration from Environment Variables

| Variable               | Description                            |
| ---------------------- | -------------------------------------- |
| `MONPAY_ENDPOINT`      | MonPay API base endpoint               |
| `MONPAY_USERNAME`      | Username for QR HTTP Basic Auth        |
| `MONPAY_ACCOUNT_ID`    | Account ID for QR HTTP Basic Auth      |
| `MONPAY_CALLBACK_URL`  | QR payment notification callback URL   |
| `MONPAY_CLIENT_ID`     | OAuth2 client ID (deeplink)            |
| `MONPAY_CLIENT_SECRET` | OAuth2 client secret (deeplink)        |
| `MONPAY_GRANT_TYPE`    | OAuth2 grant type (deeplink)           |
| `MONPAY_WEBHOOK_URL`   | Deeplink payment notification URL      |
| `MONPAY_REDIRECT_URL`  | Redirect URL after deeplink payment    |

> Never hard-code credentials — load them from the environment or a secrets vault.

## API Reference

For deeplink invoices, authentication is automatic — the client obtains an OAuth2
Bearer token on the first request. Call `authenticate()` to pre-authenticate.

### `MonPayQrClient`

| Method | Description |
|--------|-------------|
| `generateQr(amount)` | Generate a QR code → `{ result: { qrcode, uuid } }` |
| `checkQr(uuid)` | Check payment status for a QR UUID |
| `parseCallback(url)` | Parse a QR callback `URL` → `{ amount, uuid, status, tnxId }` |

### `MonPayDeeplinkClient`

| Method | Description |
|--------|-------------|
| `authenticate()` | Obtain or refresh the OAuth2 access token |
| `createDeeplink(amount, invoiceType, branchUsername, description, invoiceId?)` | Create a deeplink invoice |
| `checkInvoice(invoiceId)` | Check the status of a deeplink invoice |
| `parseCallback(url)` | Parse a deeplink callback `URL` → `{ amount, invoiceId, status, tnxId, info }` |

All request/response types are exported, including `InvoiceType`, `Bank`,
`MonPayQrConfig`, `MonPayDeeplinkConfig`, `MonPayQrResponse`,
`MonPayCheckResponse`, `MonPayCallback`, `DeeplinkCreateResponse`,
`DeeplinkCheckResponse`, and `DeeplinkCallback`.

## Error Handling

All API errors throw `MonPayError`, which includes the HTTP status code and response body:

```typescript
import { MonPayError } from "@mongolian-payment/monpay";

try {
  await client.generateQr(5000);
} catch (err) {
  if (err instanceof MonPayError) {
    console.error(err.message);    // Human-readable message
    console.error(err.statusCode); // HTTP status code
    console.error(err.response);   // Raw response body
  }
}
```

## License

MIT
