# 🧪 TEST COOKIE FLOW - Step by Step

## Current Issue
Login succeeds but page stays on login (doesn't redirect to dashboard).

## What to Check

### 1. Server Console (Terminal)
After clicking "Se connecter", look for:
- `[admin/login api] ✅✅✅ Cookie SET and VERIFIED!` → Cookie is set correctly
- `[admin/login api] ❌❌❌ Cookie SET FAILED!` → Cookie is NOT set

### 2. After Redirect Attempt
When page tries to go to `/admin/dashboard`, check server console for:
- `[middleware] admin route` with `hasToken: true/false`
- If `hasToken: false` → Cookie not being sent by browser
- If `hasToken: true` but `TOKEN INVALID` → Token verification failing

### 3. Browser DevTools → Network
1. Clear network log
2. Click "Se connecter"
3. Look for:
   - **POST `/api/admin/auth/login`** → Check Response Headers for `Set-Cookie: admin-token=...`
   - **GET `/admin/dashboard`** → Check Request Headers for `Cookie: admin-token=...`

### 4. Browser DevTools → Application → Cookies
After login attempt:
- Should see cookie `admin-token`
- Path should be `/`
- HttpOnly should be checked

## Quick Fix to Try

1. **Clear ALL cookies** for localhost:3000
2. **Restart dev server** (Ctrl+C, then `npm run dev`)
3. **Login again**
4. **Check server console** for cookie verification message

## If Cookie is Set But Middleware Doesn't See It

The issue might be:
- Cookie domain mismatch
- Cookie path issue
- Browser blocking cookies
- Middleware running before cookie is available

**Solution:** Add a small delay before redirect, or ensure cookie is set synchronously.

