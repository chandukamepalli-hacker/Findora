
require('dotenv').config();

const mongoose = require('mongoose');
const app = require('./src/app');

// Validate environment variables
if (
    !process.env.MONGODB_URI ||
    !process.env.JWT_SECRET ||
    process.env.JWT_SECRET.length < 32
) {
    console.error(
        'Set MONGODB_URI and JWT_SECRET (32+ chars) in .env'
    );

    process.exit(1);
}

// Connect to MongoDB and start server
mongoose.connect(process.env.MONGODB_URI)
    .then(() => {
        const PORT = process.env.PORT || 5000;

        app.listen(PORT, () => {
            console.log('MongoDB connected successfully');
            console.log(
                `Findora website: http://localhost:${PORT}`
            );
        });
    })
    .catch(error => {
        console.error(
            'Database connection failed:',
            error.message
        );

        process.exit(1);
    });
