
require('dotenv').config();

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const { User, Item } = require('../src/models');

// Sample lost and found items
const samples = [
    [
        'Black wallet',
        'Accessories',
        'Black leather wallet with student ID',
        'Library',
        'lost'
    ],
    [
        'Blue water bottle',
        'Accessories',
        'Steel blue water bottle',
        'Cafeteria',
        'found'
    ],
    [
        'Calculus textbook',
        'Books',
        'First year calculus book',
        'Block A',
        'lost'
    ],
    [
        'USB flash drive',
        'Electronics',
        'Silver 32GB drive',
        'Computer Lab',
        'found'
    ],
    [
        'Campus ID card',
        'Documents',
        'Student ID card in holder',
        'Main Gate',
        'found'
    ],
    [
        'Wireless earbuds',
        'Electronics',
        'White charging case',
        'Auditorium',
        'lost'
    ],
    [
        'Red umbrella',
        'Accessories',
        'Compact red umbrella',
        'Bus Stop',
        'found'
    ],
    [
        'Notebook',
        'Stationery',
        'Green ruled notebook',
        'Room 204',
        'lost'
    ],
    [
        'Sports shoes',
        'Clothing',
        'Black running shoes',
        'Sports Ground',
        'found'
    ],
    [
        'Laptop charger',
        'Electronics',
        '65W laptop charger',
        'Study Hall',
        'lost'
    ],
    [
        'Watch',
        'Accessories',
        'Analog wristwatch',
        'Canteen',
        'found'
    ],
    [
        'Keychain',
        'Accessories',
        'Three keys with ring',
        'Parking Area',
        'lost'
    ]
];

// Main seed function
(async () => {

    if (!process.env.MONGODB_URI) {
        throw Error('Set MONGODB_URI');
    }

    await mongoose.connect(process.env.MONGODB_URI);

    // Create demo student
    let user = await User.findOne({
        email: 'demo.student@example.edu'
    });

    if (!user) {
        user = await User.create({
            name: 'Demo Student',
            email: 'demo.student@example.edu',
            password: await bcrypt.hash('DemoPassword123!', 12)
        });
    }

    // Create admin account if credentials are configured
   
    // Create or update admin account
    if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {

        if (process.env.ADMIN_PASSWORD.length < 12) {
            throw Error('ADMIN_PASSWORD must be 12+ characters');
        }

        const adminEmail = process.env.ADMIN_EMAIL.toLowerCase();

        let admin = await User.findOne({ email: adminEmail });

        if (!admin) {
            admin = new User({
                name: 'Campus Admin',
                email: adminEmail,
                password: await bcrypt.hash(
                    process.env.ADMIN_PASSWORD,
                    12
                ),
                role: 'admin'
            });
        } else {
            admin.name = 'Campus Admin';
            admin.password = await bcrypt.hash(
                process.env.ADMIN_PASSWORD,
                12
            );
            admin.role = 'admin';
        }

        await admin.save();

        console.log('Admin account created or updated successfully');
    }


    // Insert sample items
    let count = 0;

    for (let n = 0; n < samples.length; n++) {

        const [
            name,
            category,
            description,
            location,
            type
        ] = samples[n];

        const existingItem = await Item.exists({
            name,
            owner: user.id
        });

        if (!existingItem) {

            await Item.create({
                name,
                category,
                description,
                location,
                type,
                owner: user.id,
                date: new Date(Date.now() - n * 86400000)
            });

            count++;
        }
    }

    console.log(
        'Added',
        count,
        'sample items; total seed set',
        samples.length
    );

    await mongoose.disconnect();

})().catch(error => {
    console.error(error);
    process.exit(1);
});
