import type { MonPayQrConfig, MonPayDeeplinkConfig } from "./types.js";

/**
 * Validates the QR client configuration, throwing if any required field is missing.
 */
export function validateQrConfig(config: MonPayQrConfig): void {
  if (!config.endpoint) {
    throw new Error("MonPayQrConfig: endpoint is required");
  }
  if (!config.username) {
    throw new Error("MonPayQrConfig: username is required");
  }
  if (!config.accountId) {
    throw new Error("MonPayQrConfig: accountId is required");
  }
  if (!config.callbackUrl) {
    throw new Error("MonPayQrConfig: callbackUrl is required");
  }
}

/**
 * Validates the Deeplink client configuration, throwing if any required field is missing.
 */
export function validateDeeplinkConfig(config: MonPayDeeplinkConfig): void {
  if (!config.endpoint) {
    throw new Error("MonPayDeeplinkConfig: endpoint is required");
  }
  if (!config.clientId) {
    throw new Error("MonPayDeeplinkConfig: clientId is required");
  }
  if (!config.clientSecret) {
    throw new Error("MonPayDeeplinkConfig: clientSecret is required");
  }
  if (!config.grantType) {
    throw new Error("MonPayDeeplinkConfig: grantType is required");
  }
  if (!config.webhookUrl) {
    throw new Error("MonPayDeeplinkConfig: webhookUrl is required");
  }
  if (!config.redirectUrl) {
    throw new Error("MonPayDeeplinkConfig: redirectUrl is required");
  }
}
