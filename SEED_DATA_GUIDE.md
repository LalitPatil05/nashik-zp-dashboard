# Database Seeding Guide

## Overview
This guide explains how to populate the database with sample data for testing and development.

## Prerequisites
- MongoDB running locally or connection string in `.env.local`
- Node.js installed
- Project dependencies installed (`npm install`)

## Running the Seed Script

### Quick Start
```bash
npm run seed
```

### Manual Execution
```bash
node scripts/seedData.js
```

## What Gets Seeded

The seed script populates the following collections with realistic sample data:

### 1. Farmer Subsidy (350 records)
- **SCP (Dr. Babasaheb Ambedkar Scheme)**: 100 records
- **TSP (Birsa Munda Scheme)**: 100 records
- **OTSP (Birsa Munda Scheme - General)**: 150 records

Each record includes:
- Beneficiary name, mobile, village, taluka
- Status (Approved, Pending, Disbursed, etc.)
- Approved subsidy amount (₹50,000 - ₹5,00,000)
- Fund disbursed amount
- Desk number and RFT reference

### 2. Water Quality JJM (80 records)
Jal Jeevan Mission schemes covering:
- Village water supply schemes
- House connections (planned and provided)
- Expenditure tracking
- Source types (Ground Water, Surface Water, Mixed)
- Distribution types (Piped, Tank, Bore Well)
- Completion dates and progress tracking

### 3. Water Quality TCL (120 records)
TCL sample inspection reports with:
- Water quality parameters (pH, turbidity, fluoride, chloride, etc.)
- Test results (Passed/Failed)
- Sample dates and types
- Taluka-wise distribution

### 4. Water Biological Samples (180 records)
Taluka-wise biological inspection metrics capturing:
- Monthly tested vs contaminated sample counts
- Contamination rates for each taluka
- Alert signal when contamination exceeds safe limits
- Trend-ready data (month index, year) for dashboards

### 5. Water Supply (100 records)
Village-level water supply data:
- Population and household counts
- Supply status and hours
- Water source types
- Pipeline and storage infrastructure
- Quality status monitoring

### 6. Social Welfare (120 records)
Two categories:
- **5% Disabled Cess**: 60 records (housing schemes)
- **SC & Neo-Buddhist Settlement Development**: 60 records

Each record includes:
- Project details (year, taluka, institution)
- Work type and grant amount
- Status tracking
- Student/beneficiary counts (for education schemes)

## Taluka Coverage

Data is distributed across all 15 talukas of Nashik district:
- Nashik, Igatpuri, Dindori, Peth, Trimbakeshwar
- Kalwan, Deola, Surgana, Baglan, Malegaon
- Nandgaon, Chandwad, Niphad, Sinnar, Yeola

## Data Characteristics

- **Realistic amounts**: Based on actual scheme ranges
- **Status distribution**: Mixed statuses for comprehensive testing
- **Random but consistent**: Each run generates different but valid data
- **Indexed fields**: Key fields are indexed for performance
- **Date ranges**: Recent dates (2020-2024) for relevance

## After Seeding

Once seeded, you can:

1. **View dashboards**:
   - Agriculture SCP: `/dashboard/analytics/agriculture-scp`
   - Agriculture TSP: `/dashboard/analytics/agriculture-tsp`
   - Agriculture OTSP: `/dashboard/analytics/agriculture-otsp`
   - Water JJM: `/dashboard/analytics/water-jjm`
   - Water TCL: `/dashboard/analytics/water-tcl-testing`
   - Water Biological: `/dashboard/analytics/water-biological`
   - Social Disability: `/dashboard/analytics/social-disability`
   - Social Settlement: `/dashboard/analytics/social-settlement`

2. **Test API endpoints**:
   ```bash
   curl http://localhost:3000/api/krushi-scp?limit=10
   curl http://localhost:3000/api/water-quality-jjm?limit=10
   curl http://localhost:3000/api/water-quality-tcl?limit=10
   ```

3. **Export data**: Use the download buttons on each dashboard to export to CSV/Excel/PDF

## Re-seeding

The seed script **clears existing data** before inserting new records. To re-seed:

```bash
npm run seed
```

**Warning**: This will delete all existing data in the collections!

## Troubleshooting

### Connection Error
```
Error: connect ECONNREFUSED 127.0.0.1:27017
```
**Solution**: Make sure MongoDB is running:
```bash
sudo systemctl start mongod  # Linux
brew services start mongodb-community  # macOS
```

### Environment Variable Error
```
Error: Please define the MONGODB_URI environment variable
```
**Solution**: Create `.env.local` with:
```
MONGODB_URI=mongodb://localhost:27017/zilla_dashboard
```

### Permission Error
```
MongoServerError: not authorized
```
**Solution**: Check MongoDB user permissions or use connection string with credentials

## Production Note

**DO NOT run this seed script in production!** It will delete all real data. This script is for development and testing only.

For production data:
1. Use the CSV import feature in the dashboard
2. Import data via the `/dashboard/import` page
3. Use proper data migration scripts
