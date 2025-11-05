# Nashik Zilla Parishad Dashboard - Setup Guide

## Quick Start Guide

Follow these steps to get your dashboard up and running:

### Step 1: Verify MongoDB is Running

```bash
# Check if MongoDB is running
sudo systemctl status mongod

# If not running, start it
sudo systemctl start mongod

# Enable MongoDB to start on boot
sudo systemctl enable mongod
```

### Step 2: Setup Admin User

Run the setup script to create the default admin user:

```bash
cd /home/asdf/Documents/nextjs/zill-d
npm run setup
```

This will create an admin user with:
- **Email**: `admin@nashikzp.gov.in`
- **Password**: `admin123`

⚠️ **IMPORTANT**: Change this password immediately after first login!

### Step 3: Start the Development Server

```bash
npm run dev
```

The application will start at: **http://localhost:3000**

### Step 4: First Login

1. Open your browser and go to `http://localhost:3000`
2. Click on "Login to Dashboard"
3. Use the credentials:
   - Email: `admin@nashikzp.gov.in`
   - Password: `admin123`
4. After login, go to "Users" menu and change the admin password

### Step 5: Import CSV Data

1. Make sure your CSV files are in the `/csv` folder
2. In the dashboard, navigate to "Import Data"
3. Click "Start Import"
4. Wait for the import to complete
5. CSV files will be automatically deleted after successful import

---

## Detailed Configuration

### Environment Variables

The `.env.local` file contains:

```env
MONGODB_URI=mongodb://localhost:27017/nashik-zilla-parishad
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your-super-secret-key-change-this-in-production-min-32-chars
TZ=Asia/Kolkata
```

**For Production**:
1. Generate a secure `NEXTAUTH_SECRET`:
   ```bash
   openssl rand -base64 32
   ```
2. Update `NEXTAUTH_URL` to your production domain
3. Update `MONGODB_URI` if using remote MongoDB

### Creating Additional Users

After logging in as admin:

1. Go to "Users" in the dashboard
2. Click "Add User"
3. Fill in the details:
   - Name
   - Email
   - Password
   - Role (Admin/Moderator/User)
4. Click "Create"

### User Roles Explained

**Admin**
- Full system access
- User management
- Data import/export
- Delete records
- View audit logs

**Moderator**
- Create and update records
- Export data
- Cannot delete records
- Cannot manage users

**User**
- Read-only access
- Can export selected records
- Cannot create/update/delete

---

## CSV File Formats

### Farmer Subsidies CSV

Required columns:
- Name
- Mobile
- Village
- Taluka
- District
- Status
- Approved Subsidy (In Rs.)
- Fund Disbursed (In Rs.)

Optional columns:
- Desk
- RFT Number / File name

**Example**:
```csv
Name,Mobile,Village,Taluka,District,Status,Approved Subsidy (In Rs.),Fund Disbursed (In Rs.)
Vikas Shivaji Korade,9284294551,Khed,Igatpuri,Nashik,Fund Disbursed,"100,000","88,842"
```

### Water Quality JJM CSV

Key columns:
- S. No.
- District
- Village
- Scheme Name
- Sanction Year
- Total Est. Cost
- Physical progress
- House connections planned
- House connections provided

Place files in `/csv` folder:
- `Krushi - ZP Nashik.csv` (General category)
- `Krushi - ZP Nashik - scp.csv` (SCP category)
- `Krushi - ZP Nashik - TSPs.csv` (TSP category)
- `Pani Gunvatta - Nashik Zilla Parishad JJM.csv` (JJM schemes)

---

## Troubleshooting

### MongoDB Connection Failed

**Problem**: Cannot connect to MongoDB

**Solution**:
```bash
# Check MongoDB status
sudo systemctl status mongod

# Check if port 27017 is in use
sudo netstat -tulpn | grep 27017

# Check MongoDB logs
sudo tail -f /var/log/mongodb/mongod.log

# Restart MongoDB
sudo systemctl restart mongod
```

### Port 3000 Already in Use

**Problem**: Port 3000 is occupied

**Solution**:
```bash
# Kill process on port 3000
npx kill-port 3000

# Or use a different port
npm run dev -- -p 3001
```

### Login Not Working

**Problem**: Cannot login with admin credentials

**Solution**:
1. Verify admin user exists in MongoDB:
   ```bash
   mongosh
   use nashik-zilla-parishad
   db.users.findOne({email: "admin@nashikzp.gov.in"})
   ```

2. If not found, run setup again:
   ```bash
   npm run setup
   ```

### CSV Import Fails

**Problem**: CSV files not importing

**Solution**:
1. Check file encoding (must be UTF-8)
2. Verify column headers match expected format
3. Check MongoDB connection
4. Review browser console for errors
5. Check server logs: `npm run dev` output

### Dependencies Issues

**Problem**: npm install fails

**Solution**:
```bash
# Clear npm cache
npm cache clean --force

# Delete node_modules and package-lock.json
rm -rf node_modules package-lock.json

# Reinstall
npm install
```

---

## Production Deployment

### 1. Build the Application

```bash
npm run build
```

### 2. Set Environment Variables

Create `.env.production` or set system environment variables:

```env
MONGODB_URI=mongodb://your-production-mongodb:27017/nashik-zilla-parishad
NEXTAUTH_URL=https://your-domain.com
NEXTAUTH_SECRET=your-secure-random-secret-min-32-chars
TZ=Asia/Kolkata
NODE_ENV=production
```

### 3. Start Production Server

```bash
npm start
```

### 4. Use Process Manager (Recommended)

Using PM2:
```bash
npm install -g pm2
pm2 start npm --name "nashik-dashboard" -- start
pm2 save
pm2 startup
```

### 5. Nginx Configuration (Optional)

```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

---

## Backup & Maintenance

### Database Backup

```bash
# Backup MongoDB
mongodump --db nashik-zilla-parishad --out /path/to/backup

# Restore MongoDB
mongorestore --db nashik-zilla-parishad /path/to/backup/nashik-zilla-parishad
```

### Regular Maintenance

1. **Review Audit Logs**: Check for suspicious activity
2. **Update Dependencies**: `npm update` (test in dev first)
3. **Database Cleanup**: Remove old audit logs if needed
4. **Backup Data**: Regular MongoDB backups
5. **Monitor Performance**: Check server logs and metrics

---

## Security Checklist

- [ ] Changed default admin password
- [ ] Generated secure NEXTAUTH_SECRET
- [ ] Enabled HTTPS in production
- [ ] Set up firewall rules
- [ ] Configured MongoDB authentication
- [ ] Regular security updates
- [ ] Limited user permissions
- [ ] Enabled audit logging
- [ ] Regular backups configured

---

## Support & Resources

### Common Commands

```bash
# Development
npm run dev          # Start dev server
npm run build        # Build for production
npm start            # Start production server
npm run setup        # Setup admin user
npm run lint         # Run ESLint

# MongoDB
sudo systemctl start mongod    # Start MongoDB
sudo systemctl stop mongod     # Stop MongoDB
sudo systemctl restart mongod  # Restart MongoDB
mongosh                        # MongoDB shell
```

### File Structure

```
zill-d/
├── csv/                    # CSV files (deleted after import)
├── src/
│   ├── app/               # Next.js pages and API routes
│   ├── components/        # React components
│   ├── models/            # MongoDB models
│   ├── store/             # Redux store
│   └── utils/             # Helper functions
├── scripts/               # Setup scripts
├── .env.local             # Environment variables
├── package.json
└── README.md
```

### Need Help?

1. Check the main README.md for detailed documentation
2. Review error logs in terminal
3. Check browser console for frontend errors
4. Verify MongoDB logs: `/var/log/mongodb/mongod.log`
5. Contact IT department for support

---

## Next Steps

After setup is complete:

1. ✅ Login as admin
2. ✅ Change default password
3. ✅ Create additional user accounts
4. ✅ Import CSV data
5. ✅ Explore the dashboard
6. ✅ Configure role-based access
7. ✅ Set up regular backups
8. ✅ Review security settings

**Your dashboard is ready to use!** 🎉

Access it at: http://localhost:3000
