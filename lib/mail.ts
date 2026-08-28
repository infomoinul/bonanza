import 'server-only';

/**
 * Outbound email.
 *
 * No provider is wired up: sending transactional email needs an account
 * (Resend, SES, Postmark…) and a verified sending domain, which is a
 * deployment decision rather than a code one. Until then the default sender
 * logs the message on the server so password reset still works end to end in
 * development, and `mailer.send` is the single place to swap in a provider.
 */

export interface OutboundEmail {
  to: string;
  subject: string;
  text: string;
}

export interface Mailer {
  send(message: OutboundEmail): Promise<void>;
}

const consoleMailer: Mailer = {
  async send(message: OutboundEmail): Promise<void> {
    console.info(
      [
        '',
        '──────── EMAIL (not sent — no provider configured) ────────',
        `To:      ${message.to}`,
        `Subject: ${message.subject}`,
        '',
        message.text,
        '───────────────────────────────────────────────────────────',
        '',
      ].join('\n'),
    );
  },
};

export const mailer: Mailer = consoleMailer;

export function passwordResetEmail(
  to: string,
  resetUrl: string,
  restaurantName: string,
): OutboundEmail {
  return {
    to,
    subject: `Reset your ${restaurantName} password`,
    text: [
      `Someone asked to reset the password for your ${restaurantName} account.`,
      '',
      'Open this link to choose a new password (valid for 60 minutes):',
      resetUrl,
      '',
      'If this was not you, you can safely ignore this email — nothing has changed.',
    ].join('\n'),
  };
}
