
const mongoose = require('mongoose');

// User Schema
const userSchema = new mongoose.Schema({

    name: {
        type: String,
        required: true,
        trim: true,
        maxlength: 80
    },

    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },

    password: {
        type: String,
        required: true
    },

    role: {
        type: String,
        enum: ['user', 'admin'],
        default: 'user'
    }

}, {
    timestamps: true
});

// Item Schema
const itemSchema = new mongoose.Schema({

    name: {
        type: String,
        required: true,
        trim: true,
        maxlength: 120
    },

    category: {
        type: String,
        required: true,
        trim: true,
        maxlength: 60
    },

    description: {
        type: String,
        required: true,
        trim: true,
        maxlength: 2000
    },

    location: {
        type: String,
        required: true,
        trim: true,
        maxlength: 120
    },

    date: {
        type: Date,
        required: true
    },

    type: {
        type: String,
        enum: ['lost', 'found'],
        required: true
    },

    image: {
        type: String,
        default: ''
    },

    status: {
        type: String,
        enum: ['open', 'resolved'],
        default: 'open'
    },

    owner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    }

}, {
    timestamps: true
});

// Claim Schema
const claimSchema = new mongoose.Schema({

    item: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Item',
        required: true
    },

    claimant: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },

    message: {
        type: String,
        required: true,
        trim: true,
        maxlength: 1000
    },

    status: {
        type: String,
        enum: ['pending', 'approved', 'rejected'],
        default: 'pending'
    }

}, {
    timestamps: true
});

// Prevent duplicate claims by the same user
claimSchema.index(
    { item: 1, claimant: 1 },
    { unique: true }
);

// Export Models
module.exports = {
    User: mongoose.model('User', userSchema),
    Item: mongoose.model('Item', itemSchema),
    Claim: mongoose.model('Claim', claimSchema)
};
