
require('dotenv').config();

const mongoose = require('mongoose');
const app = require('./src/app');

// Validate environment variables
if (!process.env.MONGODB_URI) {
    console.error('MONGODB_URI is missing');
    process.exit(1);
}

if (
    !process.env.JWT_SECRET ||
    process.env.JWT_SECRET.length < 32
) {
    console.error('JWT_SECRET must contain at least 32 characters');
    process.exit(1);
}

const PORT = process.env.PORT || 5000;
const HOST = '0.0.0.0';
const LOCAL_URL = `http://localhost:${PORT}`;

// Connect to MongoDB before starting the server
async function startServer() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);

        console.log('MongoDB connected successfully');

        app.listen(PORT, HOST, () => {
            console.log(`Findora server running at: ${LOCAL_URL}`);
        });

    } catch (error) {
        console.error('Server startup failed:', error.message);
        process.exit(1);
    }
}

startServer();
