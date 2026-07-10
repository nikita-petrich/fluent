// Shared character limits for the auth forms' inputs, applied as client-side
// `maxLength` (Supabase enforces its own limits server-side). Kept here so
// login / sign-up / forgot-password / update-password stay consistent.

// RFC 5321 caps a full email address at 254 characters.
export const EMAIL_MAX = 254;

// Supabase Auth hashes passwords with bcrypt, which only considers the first 72
// bytes — anything beyond that is silently ignored, so cap the input there.
export const PASSWORD_MAX = 72;
