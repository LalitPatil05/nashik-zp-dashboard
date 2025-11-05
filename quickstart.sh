#!/bin/bash

echo "=========================================="
echo "Nashik Zilla Parishad Dashboard Setup"
echo "=========================================="
echo ""

# Check if MongoDB is running
echo "Step 1: Checking MongoDB status..."
if systemctl is-active --quiet mongod; then
    echo "✓ MongoDB is running"
else
    echo "⚠ MongoDB is not running. Starting MongoDB..."
    sudo systemctl start mongod
    if [ $? -eq 0 ]; then
        echo "✓ MongoDB started successfully"
    else
        echo "✗ Failed to start MongoDB. Please start it manually."
        exit 1
    fi
fi

echo ""

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    echo "Step 2: Installing dependencies..."
    npm install
    echo "✓ Dependencies installed"
else
    echo "Step 2: Dependencies already installed"
fi

echo ""

# Setup admin user
echo "Step 3: Setting up admin user..."
npm run setup

echo ""
echo "=========================================="
echo "Setup Complete!"
echo "=========================================="
echo ""
echo "To start the dashboard, run:"
echo "  npm run dev"
echo ""
echo "Then open your browser at:"
echo "  http://localhost:3000"
echo ""
echo "Default admin credentials:"
echo "  Email: admin@nashikzp.gov.in"
echo "  Password: admin123"
echo ""
echo "⚠️  IMPORTANT: Change the password after first login!"
echo ""
