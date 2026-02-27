// ── Constants ──

/** Invoice type for deeplink invoices */
export type InvoiceType = "P2P" | "P2B" | "B2B";

/** Supported bank identifiers */
export type Bank =
  | "KHAN"
  | "GOLOMT"
  | "STATE"
  | "ULAANBAATAR"
  | "XAC"
  | "CAPITRON"
  | "ARIG"
  | "CHINGGIS"
  | "BOGD"
  | "CREDIT"
  | "HUGJIL"
  | "TURIIN_SAN";

// ── Configuration ──

/** Configuration for MonPayQrClient */
export interface MonPayQrConfig {
  /** MonPay API base endpoint */
  endpoint: string;
  /** Username for HTTP Basic Auth */
  username: string;
  /** Account ID used as password for HTTP Basic Auth */
  accountId: string;
  /** Callback URL for payment notifications */
  callbackUrl: string;
}

/** Configuration for MonPayDeeplinkClient */
export interface MonPayDeeplinkConfig {
  /** MonPay API base endpoint */
  endpoint: string;
  /** OAuth2 client ID */
  clientId: string;
  /** OAuth2 client secret */
  clientSecret: string;
  /** OAuth2 grant type (typically "client_credentials") */
  grantType: string;
  /** Webhook URL for payment notifications */
  webhookUrl: string;
  /** Redirect URL after payment */
  redirectUrl: string;
}

// ── QR Types ──

/** Request body for generating a QR code */
export interface MonPayQrRequest {
  /** Payment amount */
  amount: number;
  /** Display name */
  string: string;
  /** Whether to generate a UUID */
  generateUuid: boolean;
  /** Callback URL */
  callbackUrl: string;
}

/** Response from QR code generation */
export interface MonPayQrResponse {
  /** Response code */
  code: number;
  /** Response info message */
  info: string;
  /** QR result containing the QR code and UUID */
  result: {
    /** Base64 QR code image */
    qrcode: string;
    /** Unique identifier for this QR payment */
    uuid: string;
  };
}

/** Response from checking QR payment status */
export interface MonPayCheckResponse {
  /** Response code */
  code: number;
  /** Response info message */
  info: string;
  /** Payment check result */
  result: {
    /** Unique identifier */
    uuid: string;
    /** Timestamp when the QR was used */
    usedAt: number;
    /** User ID who used the QR */
    usedById: number;
    /** Transaction ID */
    transactionId: string;
    /** Payment amount */
    amount: number;
    /** Timestamp when the QR was created */
    createdAt: number;
    /** Phone number of the payer */
    userPhone: string;
    /** Account number of the payer */
    userAccountNo: string;
    /** VAT ID of the payer */
    userVatId: string;
    /** Human-readable used-at date */
    usedAtUI: string;
    /** Human-readable created-at date */
    createdAtUI: string;
    /** Human-readable amount */
    amountUI: string;
  };
}

/** QR callback payload (from callback URL query params) */
export interface MonPayCallback {
  /** Payment amount */
  amount: number;
  /** Unique identifier */
  uuid: string;
  /** Payment status */
  status: string;
  /** Transaction ID */
  tnxId: string;
}

// ── Deeplink Types ──

/** @internal OAuth2 token response */
export interface MonPayTokenResponse {
  /** Access token */
  access_token: string;
  /** Token type (e.g. "Bearer") */
  token_type: string;
}

/** Request body for creating a deeplink invoice */
export interface DeeplinkCreateRequest {
  /** Redirect URI after payment */
  redirectUri: string;
  /** Payment amount */
  amount: number;
  /** Webhook URL for notifications */
  clientServiceUrl: string;
  /** Receiver identifier (branch username) */
  receiver: string;
  /** Type of invoice */
  invoiceType: InvoiceType;
  /** Invoice description */
  description: string;
}

/** Response from creating a deeplink invoice */
export interface DeeplinkCreateResponse {
  /** Response code */
  code: string;
  /** Integer response code */
  intCode: number;
  /** Response info message */
  info: string;
  /** Invoice result */
  result: {
    /** Invoice ID */
    id: number;
    /** Receiver identifier */
    receiver: string;
    /** Payment amount */
    amount: number;
    /** User ID */
    userId: number;
    /** Mini app ID */
    miniAppId: number;
    /** Creation date */
    createDate: string;
    /** Last update date */
    updateDate: string;
    /** Invoice status */
    status: string;
    /** Invoice description */
    description: string;
    /** Redirect URI */
    redirectUri: string;
    /** Type of invoice */
    invoiceType: InvoiceType;
  };
}

/** Response from checking a deeplink invoice */
export interface DeeplinkCheckResponse {
  /** Response code */
  code: string;
  /** Integer response code */
  intCode: number;
  /** Response info message */
  info: string;
  /** Invoice check result */
  result: {
    /** Invoice ID */
    id: number;
    /** Receiver identifier */
    receiver: string;
    /** Payment amount */
    amount: number;
    /** User ID */
    userId: number;
    /** Mini app ID */
    miniAppId: number;
    /** Creation date */
    createDate: string;
    /** Last update date */
    updateDate: string;
    /** Invoice status */
    status: string;
    /** Invoice description */
    description: string;
    /** Status info */
    statusInfo: string;
    /** Redirect URI */
    redirectUri: string;
    /** Type of invoice */
    invoiceType: InvoiceType;
    /** Bank name */
    bankName: Bank;
    /** Bank account number */
    bankAccount: string;
    /** Bank account holder name */
    bankAccountName: string;
  };
}

/** Deeplink callback payload (from callback URL query params) */
export interface DeeplinkCallback {
  /** Payment amount */
  amount: number;
  /** Invoice ID */
  invoiceId: string;
  /** Payment status */
  status: string;
  /** Transaction ID */
  tnxId: string;
  /** Additional info */
  info: string;
}
