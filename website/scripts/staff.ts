/**
 * npm run staff -- someone@example.com admin      (or finance, support, none)
 * Gives a role to an account that already signed up. This is how the first administrator is made; after that, use Admin > Users and roles.
 */
import './env.mjs';
import { eq } from 'drizzle-orm';
import { openDatabase } from '../src/db/client';
import { auditLogs, users } from '../src/db/schema';

const [email = '', role = 'admin'] = process.argv.slice(2), roles = ['admin', 'finance', 'support', 'none'];
if (!email.includes('@') || !roles.includes(role)) { console.error('Usage: npm run staff -- someone@example.com admin|finance|support|none'); process.exit(1); }
async function main(): Promise<void> {
  const handle = await openDatabase();
  try {
    const staffRole = role === 'none' ? null : (role as 'admin' | 'finance' | 'support');
    const [user] = await handle.db.update(users).set({ staffRole }).where(eq(users.email, email.toLowerCase())).returning({ id: users.id });
    if (user) { await handle.db.insert(auditLogs).values({ action: 'staff.role.cli', targetKind: 'user', targetId: user.id, data: { staffRole } }); console.log(`${email} is now: ${role}`); }
    else { console.error(`No account uses ${email}. Sign up on the website first, then run this again.`); process.exitCode = 1; }
  } finally { await handle.close(); }
}
void main();
