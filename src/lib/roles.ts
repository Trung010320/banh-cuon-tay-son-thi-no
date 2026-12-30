/** ADMIN_EMAIL: the shop owner's Google email, or several separated by commas. */
export function ownerEmails(setting: string | undefined): string[] {
  return (setting || '')
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter((email) => email.includes('@'));
}

/**
 * The role a signed-in account has on this request. Only a verified email listed in ADMIN_EMAIL is an admin:
 * not the first account to sign in, and not an "admin" left in the database from when that was the rule.
 * "staff" is only ever set by hand in the database, and stays.
 */
export function resolveRole(
  storedRole: string,
  account: { email: string; emailVerified: boolean },
  setting: string | undefined,
): 'admin' | 'staff' | 'customer' {
  const email = account.email.trim().toLowerCase();
  if (account.emailVerified && ownerEmails(setting).includes(email)) return 'admin';
  return storedRole === 'staff' ? 'staff' : 'customer';
}
