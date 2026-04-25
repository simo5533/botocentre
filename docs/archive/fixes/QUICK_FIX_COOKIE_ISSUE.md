# 🔧 QUICK FIX - Cookie Not Persisting

## Problem
After login, cookie is set but when reloading `/admin/dashboard`, user is redirected back to login.

## Root Cause
The `Set-Cookie` header is being set correctly, but HttpOnly cookies are **NOT visible** in JavaScript's `res.headers.get('set-cookie')` - this is **NORMAL** and **SECURE**.

The real issue is likely:
1. Cookie is set but middleware isn't reading it on reload
2. Cookie path/domain issue
3. Browser not sending cookie on subsequent requests

## Test Steps

### 1. After Login, Check Network Tab
- Open DevTools → Network
- Look for GET `/admin/dashboard` request
- Check **Request Headers** → Should have `Cookie: admin-token=...`
- If missing → Browser isn't sending the cookie

### 2. Check Application → Cookies
- DevTools → Application → Cookies → http://localhost:3000
- Look for `admin-token` cookie
- ✅ Should exist
- ✅ Path should be `/`
- ✅ HttpOnly should be checked

### 3. Check Server Console (Terminal)
After reloading `/admin/dashboard`, look for:
- `[middleware] admin route` with `hasToken: true/false`
- If `hasToken: false` → Cookie not being sent by browser
- If `hasToken: true` but `TOKEN INVALID` → Token verification failing

## Quick Fix to Try

1. **Clear ALL cookies** for localhost:3000
2. **Login again**
3. **Check Application → Cookies** - should see `admin-token`
4. **Reload `/admin/dashboard`**
5. **Check server console** - should see `hasToken: true` and `TOKEN VALID`

If cookie exists but middleware doesn't see it:
- Check cookie path (must be `/`)
- Check cookie domain (should be empty or `localhost`)
- Check if browser is blocking cookies

