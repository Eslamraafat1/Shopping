export type SmsSender = { name: string; send: (to: string, text: string) => Promise<void> };

/** Prints to the server console so the product runs with no accounts. */
const consoleSms: SmsSender = {
  name: 'console',
  async send(to, text) {
    if (process.env.NODE_ENV === 'production') throw new Error('The console SMS driver refuses to run in production');
    console.info(`[sms to ${to}] ${text}`);
  },
};

/** Twilio Messages API. Needs TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN and TWILIO_FROM. */
const twilio: SmsSender = {
  name: 'twilio',
  async send(to, text) {
    const { TWILIO_ACCOUNT_SID: sid, TWILIO_AUTH_TOKEN: token, TWILIO_FROM: from, TWILIO_API_BASE: base = 'https://api.twilio.com' } = process.env;
    if (!sid || !token || !from) throw new Error('Twilio is selected but TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN or TWILIO_FROM is missing');
    const res = await fetch(`${base}/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: 'POST', signal: AbortSignal.timeout(10_000),
      headers: { authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString('base64')}`, 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ To: to, From: from, Body: text }),
    });
    if (!res.ok) throw new Error(`Twilio answered ${res.status}`);
  },
};

export { twilio };
export const sms = (): SmsSender => (process.env.SMS_DRIVER === 'twilio' ? twilio : consoleSms);
