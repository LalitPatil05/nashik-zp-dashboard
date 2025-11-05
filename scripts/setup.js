require('dotenv').config({ path: '.env.local' });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const MONGODB_URI = process.env.MONGODB_URI;

const UserSchema = new mongoose.Schema({
  name: String,
  email: String,
  password: String,
  role: String,
  isActive: Boolean,
  createdAt: Date,
  updatedAt: Date,
});

async function setup() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');

    const User = mongoose.model('User', UserSchema);

    const existingAdmin = await User.findOne({ email: 'admin@nashikzp.gov.in' });
    
    if (existingAdmin) {
      console.log('Admin user already exists!');
      console.log('Email: admin@nashikzp.gov.in');
    } else {
      const hashedPassword = await bcrypt.hash('admin123', 12);
      
      await User.create({
        name: 'Admin User',
        email: 'admin@nashikzp.gov.in',
        password: hashedPassword,
        role: 'admin',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      console.log('✓ Admin user created successfully!');
      console.log('Email: admin@nashikzp.gov.in');
      console.log('Password: admin123');
      console.log('\n⚠️  Please change this password after first login!');
    }

    console.log('\n✓ Setup complete!');
    
    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('Setup error:', error);
    process.exit(1);
  }
}

setup();
