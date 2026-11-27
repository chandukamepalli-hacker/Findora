
require('dotenv').config();

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const { User, Item } = require('../src/models');

const sampleItems = [
    {
        name: 'Black wallet',
        category: 'Accessories',
        description: 'Black leather wallet',
        location: 'Library',
        type: 'lost'
    },
    {
        name: 'Blue water bottle',
        category: 'Accessories',
        description: 'Blue water bottle',
        location: 'Cafeteria',
        type: 'found'
    },
    {
        name: 'Calculus textbook',
        category: 'Books',
        description: 'Mathematics textbook',
        location: 'Classroom',
        type: 'lost'
    },
    {
        name: 'USB flash drive',
        category: 'Electronics',
        description: 'Small USB drive',
        location: 'Computer Lab',
        type: 'found'
    },
    {
        name: 'Campus ID card',
        category: 'Documents',
        description: 'Student identification card',
        location: 'Main Block',
        type: 'lost'
    },
    {
        name: 'Wireless earbuds',
        category: 'Electronics',
        description: 'Wireless earbuds in a case',
        location: 'Auditorium',
        type: 'found'
    },
    {
        name: 'Red umbrella',
        category: 'Accessories',
        description: 'Red folding umbrella',
        location: 'Entrance',
        type: 'lost'
    },
    {
        name: 'Notebook',
        category: 'Stationery',
        description: 'Notebook with class notes',
        location: 'Library',
        type: 'found'
    },
    {
        name: 'Sports shoes',
        category: 'Clothing',
        description: 'Pair of sports shoes',
        location: 'Sports Ground',
        type: 'lost'
    },
    {
        name: 'Laptop charger',
        category: 'Electronics',
        description: 'Laptop charging adapter',
        location: 'Computer Lab',
        type: 'found'
    },
    {
        name: 'Watch',
        category: 'Accessories',
        description: 'Wrist watch',
        location: 'Cafeteria',
        type: 'lost'
    },
    {
        name: 'Keychain',
        category: 'Accessories',
        description: 'Keys attached to a keychain',
        location: 'Parking Area',
        type: 'found'
    }
];

async function createOrUpdateUser({
    name,
    email,
    password,
    role
}) {
    const normalizedEmail = email.toLowerCase().trim();

    let user = await User.findOne({
        email: normalizedEmail
    });

    const hashedPassword = await bcrypt.hash(password, 12);

    if (!user) {
        user = new User({
            name,
            email: normalizedEmail,
            password: hashedPassword,
            role
        });

        await user.save();

        console.log(`${role} account created: ${normalizedEmail}`);

    } else {
        user.name = name;
        user.email = normalizedEmail;
        user.password = hashedPassword;
        user.role = role;

        await user.save();

        console.log(`${role} account updated: ${normalizedEmail}`);
    }

    return user;
}

async function seed() {
    try {

        if (!process.env.MONGODB_URI) {
            throw new Error('MONGODB_URI is missing');
        }

        if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
            throw new Error('ADMIN_EMAIL or ADMIN_PASSWORD is missing');
        }

        if (process.env.ADMIN_PASSWORD.length < 12) {
            throw new Error('Admin password must be at least 12 characters');
        }

        await mongoose.connect(process.env.MONGODB_URI);

        console.log('Connected to MongoDB');

        // Create or update demo student
        const demoUser = await createOrUpdateUser({
            name: 'Demo Student',
            email: 'demo.student@example.edu',
            password: 'DemoPassword123!',
            role: 'user'
        });

        // Create or update admin
        const adminUser = await createOrUpdateUser({
            name: 'Campus Admin',
            email: process.env.ADMIN_EMAIL,
            password: process.env.ADMIN_PASSWORD,
            role: 'admin'
        });

        // Seed sample items for demo account
        for (const item of sampleItems) {

            const exists = await Item.findOne({
                name: item.name,
                owner: demoUser._id
            });

            if (!exists) {
                await Item.create({
                    ...item,
                    date: new Date(),
                    status: 'open',
                    owner: demoUser._id,
                    image: ''
                });
            }
        }

        console.log('Sample items seeded successfully');
        console.log('Admin account ready:', adminUser.email);
        console.log('Seed completed successfully');

    } catch (error) {

        console.error('Seed error:', error.message);
        process.exitCode = 1;

    } finally {

        await mongoose.disconnect();

        console.log('MongoDB disconnected');
    }
}

seed();
