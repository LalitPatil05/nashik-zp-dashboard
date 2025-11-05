# Login Troubleshooting Guide

## Default Credentials
- **Email**: `admin@nashikzp.gov.in`
- **Password**: `admin123`

## Issue: "Invalid email or password"

### Quick Fixes

#### 1. Restart the Development Server
```bash
# Stop the server (Ctrl+C)
# Then restart
npm run dev
```

#### 2. Clear Browser Data
- Open DevTools (F12)
- Go to Application tab
- Clear Site Data
- Refresh the page

#### 3. Verify Admin User Exists
```bash
npm run setup
```

#### 4. Test Login Credentials
```bash
node test-login.js
```

### Common Causes

#### A. Development Server Not Restarted
After creating the admin user, you MUST restart the dev server:
```bash
Ctrl+C
npm run dev
```

#### B. Browser Cache
Clear your browser cache or try:
- Incognito/Private window
- Different browser
- Hard refresh (Ctrl+Shift+R)

#### C. Environment Variables Not Loaded
Ensure `.env.local` exists and restart server

#### D. MongoDB Not Running
```bash
sudo systemctl status mongod
sudo systemctl start mongod
```

### Step-by-Step Login Process

1. **Ensure MongoDB is Running**
   ```bash
   sudo systemctl start mongod
   ```

2. **Create/Verify Admin User**
   ```bash
   npm run setup
   ```
   Should output: "Admin user created successfully!"

3. **Restart Dev Server**
   ```bash
   # Stop existing server (Ctrl+C)
   npm run dev
   ```

4. **Open Browser**
   - Go to: http://localhost:3000
   - Click "Login to Dashboard"

5. **Enter Credentials**
   - Email: `admin@nashikzp.gov.in`
   - Password: `admin123`
   - Click "Sign In"

6. **Check Browser Console**
   - Press F12
   - Look for any errors in Console tab
   - Look for "SignIn result:" log

### Debugging

#### Check if user exists in database:
```bash
mongosh nashik-zilla-parishad --eval "db.users.findOne({email: 'admin@nashikzp.gov.in'})"
```

#### Test password validation:
```bash
node test-login.js admin@nashikzp.gov.in admin123
```

#### Check server logs:
Look at terminal where `npm run dev` is running for:
- "Login attempt for: admin@nashikzp.gov.in"
- "User found: admin@nashikzp.gov.in"
- "Password valid: true"
- "Login successful for: admin@nashikzp.gov.in"

### Still Not Working?

1. **Delete and Recreate User**
   ```bash
   mongosh nashik-zilla-parishad --eval "db.users.deleteMany({email: 'admin@nashikzp.gov.in'})"
   npm run setup
   ```

2. **Check Network Tab in DevTools**
   - F12 → Network tab
   - Try to login
   - Look for `/api/auth/callback/credentials` request
   - Check response

3. **Verify NextAuth Configuration**
   - Check `src/app/api/auth/[...nextauth]/route.js` exists
   - Verify NEXTAUTH_SECRET in `.env.local`

4. **Test API Endpoint Directly**
   Use Postman or curl:
   ```bash
   curl -X POST http://localhost:3000/api/auth/callback/credentials \
     -H "Content-Type: application/json" \
     -d '{"email":"admin@nashikzp.gov.in","password":"admin123"}'
   ```

## Success Indicators

When login works, you should see:
- ✓ Toast notification: "Login successful!"
- ✓ Redirect to `/dashboard`
- ✓ User info in top right corner
- ✓ Sidebar with menu items

## Alternative: Create Another Admin User

If default admin doesn't work, create a new one:

```javascript
// Run in MongoDB shell
use nashik-zilla-parishad

db.users.insertOne({
  name: "Test Admin",
  email: "test@admin.com",
  password: "$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5lW.4sXQKqgOi",
  role: "admin",
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date()
})
```

Then login with:
- Email: `test@admin.com`
- Password: `admin123`

---

**Remember**: Always restart the dev server after creating users or changing environment variables!
