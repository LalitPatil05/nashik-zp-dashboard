# Nashik Zilla Parishad Dashboard

A production-grade Next.js dashboard for monitoring social welfare, water quality, JJM schemes, and farmer subsidies for Nashik Zilla Parishad.

## Features

- **Role-Based Authentication**: Admin, Moderator, and User roles with NextAuth
- **Dashboard Analytics**: KPIs, charts, and real-time statistics
- **CSV Import**: Automated import of Excel/CSV data with MongoDB storage
- **CRUD Operations**: Full create, read, update, delete functionality
- **Export Functionality**: Export data to Excel/CSV with cart-based selection
- **Audit Logs**: Complete tracking of all user actions
- **Responsive Design**: Mobile-friendly interface with Material-UI
- **India Timezone**: All timestamps synced to Asia/Kolkata
- **Public/Private Access**: Public dashboard with restricted data access

## Tech Stack

- **Framework**: Next.js 15 (App Router, JavaScript)
- **Database**: MongoDB (Local)
- **Authentication**: NextAuth.js
- **UI Libraries**: Material-UI, Tailwind CSS
- **State Management**: Redux Toolkit
- **Charts**: Chart.js, react-chartjs-2
- **Forms & Data**: React Hook Form, Papaparse, XLSX
- **Notifications**: React Toastify

## Prerequisites

- Node.js 18+ 
- MongoDB (local installation)
- npm or yarn

## Installation

1. **Clone or navigate to the project directory**
   ```bash
   cd /home/asdf/Documents/nextjs/zill-d
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start MongoDB**
   ```bash
   sudo systemctl start mongod
   # or
   mongod --dbpath /path/to/your/db
   ```

4. **Environment Configuration**
   
   The `.env.local` file is already configured with:
   ```
   MONGODB_URI=mongodb://localhost:27017/nashik-zilla-parishad
   NEXTAUTH_URL=http://localhost:3000
   NEXTAUTH_SECRET=your-super-secret-key-change-this-in-production-min-32-chars
   TZ=Asia/Kolkata
   ```

   **Important**: Change `NEXTAUTH_SECRET` in production!

5. **Create Initial Admin User**
   
   Run the following in MongoDB shell or MongoDB Compass:
   ```javascript
   use nashik-zilla-parishad
   
   db.users.insertOne({
     name: "Admin User",
     email: "admin@nashikzp.gov.in",
     password: "$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5lW.4sXQKqgOi", // password: admin123
     role: "admin",
     isActive: true,
     createdAt: new Date(),
     updatedAt: new Date()
   })
   ```
   
   **Default Login Credentials:**
   - Email: `admin@nashikzp.gov.in`
   - Password: `admin123`
   
   **Change this password immediately after first login!**

## Running the Application

### Development Mode
```bash
npm run dev
```

The application will be available at `http://localhost:3000`

### Production Build
```bash
npm run build
npm start
```

## CSV Import

1. Place your CSV files in the `/csv` folder
2. Login as admin
3. Navigate to "Import Data" in the dashboard
4. Click "Start Import"
5. CSV files will be imported and automatically deleted

**Supported CSV Files:**
- `Krushi - ZP Nashik.csv` - Farmer Subsidies (General)
- `Krushi - ZP Nashik - scp.csv` - Farmer Subsidies (SCP)
- `Krushi - ZP Nashik - TSPs.csv` - Farmer Subsidies (TSP)
- `Pani Gunvatta - Nashik Zilla Parishad JJM.csv` - Water Quality JJM Schemes

## User Roles & Permissions

### Admin
- Full access to all features
- User management
- CSV import/export
- Delete records
- View audit logs

### Moderator
- Create and update records
- Export data
- View all data

### User
- Read-only access to data
- Export selected records
- View public dashboard

## Project Structure

```
zill-d/
├── csv/                      # CSV files for import
├── src/
│   ├── app/
│   │   ├── api/             # API routes
│   │   ├── dashboard/       # Dashboard pages
│   │   ├── login/           # Login page
│   │   ├── layout.js        # Root layout
│   │   ├── page.js          # Home page
│   │   └── globals.css      # Global styles
│   ├── components/
│   │   ├── charts/          # Chart components
│   │   ├── dashboard/       # Dashboard components
│   │   └── Providers.js     # Context providers
│   ├── lib/
│   │   └── mongodb.js       # MongoDB connection
│   ├── models/              # Mongoose models
│   ├── store/               # Redux store
│   ├── utils/               # Helper functions
│   └── middleware/          # Middleware (if any)
├── .env.local               # Environment variables
├── package.json
├── next.config.js
├── tailwind.config.js
└── README.md
```

## API Routes

- `/api/auth/[...nextauth]` - Authentication
- `/api/dashboard` - Dashboard statistics
- `/api/farmer-subsidy` - Farmer subsidy CRUD
- `/api/water-quality` - Water quality JJM CRUD
- `/api/users` - User management
- `/api/import` - CSV import
- `/api/export` - Data export
- `/api/audit` - Audit logs

## Features in Detail

### Dashboard Overview
- Total farmers registered
- Subsidy approved and disbursed
- JJM schemes and completion rates
- House connections provided
- Charts and visualizations

### Farmer Subsidies Management
- Search and filter by name, mobile, village, taluka, category
- View subsidy details
- Export to Excel
- CRUD operations (admin/moderator)

### Water Quality JJM Schemes
- Track scheme progress
- View house connections
- Monitor expenditure
- Filter by district, block, village

### User Management
- Create/edit/delete users
- Assign roles
- Activate/deactivate accounts

### Audit Logs
- Track all user actions
- View timestamps in India timezone
- Filter by action type
- IP address logging

## Security Features

- Bcrypt password hashing
- JWT-based authentication
- Role-based access control
- Server-side validation
- Audit logging
- Environment variable protection

## Performance Optimizations

- MongoDB indexing
- Server-side pagination
- React component optimization
- Lazy loading
- Image optimization
- Code splitting

## Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## Troubleshooting

### MongoDB Connection Error
```bash
# Check if MongoDB is running
sudo systemctl status mongod

# Start MongoDB
sudo systemctl start mongod
```

### Port Already in Use
```bash
# Kill process on port 3000
npx kill-port 3000

# Or use different port
npm run dev -- -p 3001
```

### CSV Import Fails
- Check CSV file encoding (UTF-8)
- Verify column headers match expected format
- Check MongoDB connection
- Review logs for specific errors

## Development

### Adding New Models
1. Create model in `/src/models`
2. Add API routes in `/src/app/api`
3. Create UI components
4. Update navigation

### Adding New Features
1. Create new page in `/src/app/dashboard`
2. Add to navigation in `DashboardLayout.js`
3. Update role permissions if needed

## License

Government of Maharashtra - Nashik Zilla Parishad

## Support

For technical support, contact the IT department of Nashik Zilla Parishad.

## Version

1.0.0 - Initial Release

## Contributors

Developed for Nashik Zilla Parishad
