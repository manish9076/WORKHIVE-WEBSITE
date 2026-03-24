// scripts/seedAdmin.js
// Run this script to create an admin user
// Usage: node scripts/seedAdmin.js

require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/ecom_services';

const adminUser = {
    name: 'Admin',
    email: 'admin@gmail.com',
    password: 'admin',
    role: 'admin'
};

const regularUser = {
    name: 'John Doe',
    email: 'user@gmail.com',
    password: 'user123',
    role: 'user'
};

const seedAdmin = async () => {
    try {
        // Connect to MongoDB
        await mongoose.connect(MONGO_URI, {
            useNewUrlParser: true,
            useUnifiedTopology: true,
        });
        console.log('Connected to MongoDB');

        // Check if admin already exists
        const existingAdmin = await User.findOne({ email: adminUser.email });

        if (existingAdmin) {
            console.log('Admin user already exists!');
            console.log(`Email: ${existingAdmin.email}`);
            console.log(`Role: ${existingAdmin.role}`);
        } else {
            // Create admin user
            const admin = new User(adminUser);
            await admin.save();

            console.log('✅ Admin user created successfully!');
            console.log('----------------------------');
            console.log(`Name: ${adminUser.name}`);
            console.log(`Email: ${adminUser.email}`);
            console.log(`Password: ${adminUser.password}`);
            console.log(`Role: ${adminUser.role}`);
            console.log('----------------------------');
        }

        // Check if regular user already exists
        const existingUser = await User.findOne({ email: regularUser.email });

        if (existingUser) {
            console.log('\nRegular user already exists!');
            console.log(`Email: ${existingUser.email}`);
            console.log(`Role: ${existingUser.role}`);
        } else {
            // Create regular user
            const user = new User(regularUser);
            await user.save();

            console.log('\n✅ Regular user created successfully!');
            console.log('----------------------------');
            console.log(`Name: ${regularUser.name}`);
            console.log(`Email: ${regularUser.email}`);
            console.log(`Password: ${regularUser.password}`);
            console.log(`Role: ${regularUser.role}`);
            console.log('----------------------------');
        }

    } catch (error) {
        console.error('Error seeding admin:', error.message);
    } finally {
        // Close the connection
        await mongoose.connection.close();
        console.log('MongoDB connection closed');
        process.exit(0);
    }
};

seedAdmin();
