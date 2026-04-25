# 🧪 TEST ADMIN LOGIN - QUICK GUIDE

## ✅ Server Status

The development server should be running. If not, run:
```bash
npm run dev
```

---

## 🎯 QUICK TEST (2 minutes)

### Step 1: Open Login Page
1. Navigate to: **http://localhost:3000/admin/login**
2. **Expected:** Login form displays (no sidebar)

### Step 2: Login
1. Enter credentials:
   - **Email:** `scolarite@ecole.ma`
   - **Password:** `admin123`
2. Click **"Se connecter"**
3. **Expected:**
   - ✅ Loading spinner appears
   - ✅ Console logs: `[admin/login ui] submit`, `status 200`, `redirecting`
   - ✅ **Redirects to `/admin/dashboard`** (NOT login page again)
   - ✅ Dashboard displays with sidebar

### Step 3: Verify Cookie
1. Open DevTools (F12)
2. Go to **Application → Cookies → http://localhost:3000**
3. **Expected:**
   - ✅ Cookie `admin-token` exists
   - ✅ Path = `/`
   - ✅ HttpOnly = true
   - ✅ SameSite = Lax

### Step 4: Verify Network
1. Open DevTools → **Network** tab
2. Filter: **Fetch/XHR**
3. Look for: **POST `/api/admin/auth/login`**
4. **Expected:**
   - ✅ Status: **200**
   - ✅ Response Headers: `Set-Cookie: admin-token=...; Path=/; HttpOnly`
   - ✅ Response Body: `{ "success": true, "data": { "admin": {...} } }`

### Step 5: Test Session Persistence
1. While on `/admin/dashboard`
2. Press **F5** (refresh)
3. **Expected:**
   - ✅ Stays on dashboard (no redirect to login)
   - ✅ Dashboard data loads

### Step 6: Test Protection
1. Open **Incognito/Private** window
2. Navigate to: **http://localhost:3000/admin/dashboard**
3. **Expected:**
   - ✅ Redirects to `/admin/login`

---

## 🐛 TROUBLESHOOTING

### Issue: Login loops (stays on login page)

**Check:**
1. Open DevTools → Console
2. Look for errors
3. Check Network tab → POST `/api/admin/auth/login`
   - If **401/403**: Wrong credentials or admin not active
   - If **500**: Prisma error (run `npm run prisma:regen`)
   - If **200 but no redirect**: Check console for JavaScript errors

**Fix:**
- Verify admin exists: Check database or run `npm run seed:admin`
- Verify Prisma client: Run `npm run prisma:regen`
- Clear browser cache/cookies
- Check console for errors

### Issue: Cookie not set

**Check:**
1. DevTools → Network → POST `/api/admin/auth/login` → Headers
2. Look for `Set-Cookie` header
3. If missing: Check server logs for errors

**Fix:**
- Verify `ADMIN_AUTH_COOKIE` constant is `'admin-token'`
- Verify cookie path is `/` (not `/admin`)
- Check server console for errors

### Issue: Middleware redirect loop

**Check:**
1. DevTools → Network
2. Look for multiple redirects (301/302)
3. Check middleware logs in server console

**Fix:**
- Verify middleware matcher is `/admin/:path*` (not `/api/*`)
- Verify middleware bypasses `/api/*` routes
- Check token verification in middleware

---

## ✅ SUCCESS CRITERIA

After clicking "Se connecter" with correct credentials:

1. ✅ **Network:** POST `/api/admin/auth/login` → Status 200
2. ✅ **Cookie:** `admin-token` set with Path=/, HttpOnly=true
3. ✅ **Redirect:** Navigates to `/admin/dashboard` (not login)
4. ✅ **Dashboard:** Displays with sidebar, KPIs, charts
5. ✅ **Session:** Refresh keeps you logged in
6. ✅ **Protection:** Incognito redirects to login

---

## 📝 NOTES

- **Hard Redirect:** Uses `window.location.assign()` for reliability
- **Cookie Path:** `/` ensures middleware can always read it
- **Token Type:** Admin-specific tokens (`userType: 'admin'`)
- **Dev Logs:** Console logs only in development mode

---

**If all tests pass → Admin auth is working correctly! ✅**

