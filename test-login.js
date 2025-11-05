const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');

async function testLogin(email, password) {
  try {
    await mongoose.connect('mongodb://localhost:27017/nashik-zilla-parishad');
    console.log('Connected to MongoDB');

    const UserSchema = new mongoose.Schema({
      email: String,
      password: String,
      name: String,
      role: String,
      isActive: Boolean
    });

    const User = mongoose.models.User || mongoose.model('User', UserSchema);

    const user = await User.findOne({ email }).select('+password');

    if (!user) {
      console.log('❌ User not found');
      return false;
    }

    console.log('✓ User found');
    console.log('  Email:', user.email);
    console.log('  Name:', user.name);
    console.log('  Role:', user.role);
    console.log('  Active:', user.isActive);

    const isValid = await bcrypt.compare(password, user.password);
    
    if (isValid) {
      console.log('✓ Password is correct');
      console.log('\n🎉 Login would succeed!');
      return true;
    } else {
      console.log('❌ Password is incorrect');
      return false;
    }
  } catch (error) {
    console.error('Error:', error.message);
    return false;
  } finally {
    await mongoose.disconnect();
  }
}

// Test the login
const email = process.argv[2] || 'admin@nashikzp.gov.in';
const password = process.argv[3] || 'admin123';

console.log('\n=== Testing Login ===');
console.log('Email:', email);
console.log('Password:', password);
console.log('====================\n');

testLogin(email, password);
