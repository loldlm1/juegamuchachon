import { test as base } from '@playwright/test';

// Playwright 1.64.1 otherwise creates an automatic ARIA page snapshot even with
// trace/screenshot/video disabled. Keep this set through context teardown.
process.env.PLAYWRIGHT_NO_COPY_PROMPT = '1';

export const test = base.extend<{ privateDiagnostics: void }>({
  trace: 'off', screenshot: 'off', video: 'off',
  privateDiagnostics: [async ({ context }, use, info) => {
    // Depend on context so this teardown runs before its artifact collection.
    void context;
    await use();
    for (const error of info.errors) {
      error.errorContext = undefined;
      for (const key of ['message', 'stack', 'value'] as const) {
        error[key] = error[key]
          ?.replace(/\/users\/(?:log-in|verify-email|reset-password)\/[^\s"'<>]+/g, '/users/credential/[REDACTED]')
          .replace(/otpauth:[^\s"'<>]+/g, '[REDACTED AUTHENTICATOR URI]')
          .replace(/\b[A-Z2-7]{26,32}\b/g, '[REDACTED MFA MATERIAL]')
          .replace(/\b[0-9]{6}\b/g, '[REDACTED CODE]')
          .replace(/(data-(?:csrf|phx-session|phx-static)=")[^"]+/g, '$1[REDACTED]');
      }
    }
  }, {auto: true}],
});
export * from '@playwright/test';
