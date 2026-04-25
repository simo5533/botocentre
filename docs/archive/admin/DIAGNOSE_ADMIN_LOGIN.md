# 🔍 DIAGNOSE ADMIN LOGIN ISSUE

## Problem
After clicking "Se connecter", page stays on login when reloaded.

## Step-by-Step Diagnosis

### 1. Open Browser DevTools (F12)

### 2. Go to Network Tab
- Check "Preserve log"
- Clear network log

### 3. Try to Login
- Enter email: `scolarite@ecole.ma`
- Enter password: `admin123`
- Click "Se connecter"

### 4. Check Network Tab

**Look for POST `/api/admin/auth/login`:**
- ✅ Status should be **200**
- ✅ Response Headers should contain: `Set-Cookie: admin-token=...`
- ✅ Response Body should be: `{ "success": true, "data": { "admin": {...} } }`

**If Status is NOT 200:**
- 401 = Wrong credentials
- 500 = Server error (check server console)

**If Status is 200 but NO Set-Cookie header:**
- Cookie is not being set (API issue)

### 5. Check Console Tab (Client)

**Look for these logs:**
- `[admin/login ui] submit`
- `[admin/login ui] status 200`
- `[admin/login ui] login success, redirecting to /admin/dashboard`
- `[admin/login ui] response headers` (should show Set-Cookie)

**If you see an error:**
- Copy the error message

### 6. Check Application → Cookies

**After login attempt:**
- Go to DevTools → Application → Cookies → http://localhost:3000
- Look for cookie named: `admin-token`
- ✅ Should exist
- ✅ Path should be `/`
- ✅ HttpOnly should be checked

**If cookie does NOT exist:**
- Cookie is not being set by server

### 7. Check Server Console (Terminal)

**Look for these logs:**
- `[admin/login api] hit`
- `[admin/login api] attempt`
- `[admin/login api] success set-cookie admin-token`
- `[middleware] admin route` (when redirecting)

**If you see errors:**
- Copy the error message

### 8. After Redirect Attempt

**Check Network Tab for GET `/admin/dashboard`:**
- ✅ Status should be **200** (not 307/302 redirect)
- ✅ Request Headers should contain: `Cookie: admin-token=...`

**If Status is 307/302 redirect to `/admin/login`:**
- Middleware is rejecting the token
- Check middleware logs for error

---

## Common Issues & Fixes

### Issue 1: Cookie Not Set
**Symptom:** No `Set-Cookie` header in response
**Fix:** Check API route - cookie setting code

### Issue 2: Cookie Set But Not Persisting
**Symptom:** Cookie appears in response but not in Application → Cookies
**Fix:** Check cookie options (path, domain, secure)

### Issue 3: Middleware Rejecting Token
**Symptom:** Redirect to `/admin/dashboard` → 302 → `/admin/login`
**Fix:** Check token verification in middleware

### Issue 4: Redirect Not Happening
**Symptom:** Status 200 but page doesn't change
**Fix:** Check JavaScript console for errors

---

## Quick Test Commands

### Test 1: Check if admin exists
```bash
# In server console or database
# Should return admin user
```

### Test 2: Check cookie manually
```javascript
// In browser console (after login attempt)
document.cookie
// Note: HttpOnly cookies won't show, but check Application → Cookies
```

### Test 3: Test API directly
```bash
curl -X POST http://localhost:3000/api/admin/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"scolarite@ecole.ma","password":"admin123"}' \
  -v
# Check for Set-Cookie header in response
```

---

## What to Report

Please provide:
1. **Network Tab screenshot** of POST `/api/admin/auth/login` response
2. **Console Tab screenshot** (client errors)
3. **Application → Cookies screenshot** (after login attempt)
4. **Server console logs** (terminal output)
5. **Any error messages** you see

This will help identify the exact issue.

