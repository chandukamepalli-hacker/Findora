
const express = require('express');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const multer = require('multer');
const fs = require('fs');
const mongoose = require('mongoose');
const cloudinary = require('cloudinary').v2;

const { User, Item, Claim } = require('./models');
const { auth, admin } = require('./auth');

const app = express();

// ============================================================
// CLOUDINARY CONFIGURATION
// ============================================================

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});

// Middleware
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: '100kb' }));

app.use(express.static(path.join(__dirname, '../public')));

// Keep serving old local uploads if they still exist
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Rate limiter
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: 'draft-7',
    legacyHeaders: false
});

// ============================================================
// HELPER FUNCTIONS
// ============================================================

const emailOK = x =>
    typeof x === 'string' &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x) &&
    x.length <= 254;

const validId = x =>
    typeof x === 'string' && mongoose.isValidObjectId(x);

const clean = x =>
    typeof x === 'string' ? x.trim() : '';

const wrap = fn =>
    (req, res, next) =>
        Promise.resolve(fn(req, res, next)).catch(next);

// ============================================================
// CLOUDINARY IMAGE UPLOAD
// ============================================================

// Store uploaded image temporarily in memory.
// The image will be sent to Cloudinary instead of Render disk.
const upload = multer({
    storage: multer.memoryStorage(),

    limits: {
        fileSize: 2 * 1024 * 1024
    },

    fileFilter: (req, file, cb) => {
        const allowedTypes = ['image/jpeg', 'image/png'];

        if (!allowedTypes.includes(file.mimetype)) {
            return cb(
                new Error('Only JPG, JPEG and PNG images are allowed')
            );
        }

        cb(null, true);
    }
});

// Upload buffer to Cloudinary
function uploadToCloudinary(buffer) {
    return new Promise((resolve, reject) => {

        const stream = cloudinary.uploader.upload_stream(
            {
                folder: 'findora/items',
                resource_type: 'image'
            },
            (error, result) => {
                if (error) {
                    return reject(error);
                }

                resolve(result);
            }
        );

        stream.end(buffer);
    });
}

// ============================================================
// USER REGISTRATION
// ============================================================

app.post('/api/auth/register', limiter, wrap(async (req, res) => {

    const { name, email, password } = req.body;

    if (
        !clean(name) ||
        clean(name).length > 80 ||
        !emailOK(email) ||
        typeof password !== 'string' ||
        password.length < 8 ||
        password.length > 72
    ) {
        return res.status(400).json({
            error: 'Valid name, email and password (8-72 characters) required'
        });
    }

    if (await User.exists({ email: email.toLowerCase() })) {
        return res.status(409).json({
            error: 'Email already registered'
        });
    }

    const user = await User.create({
        name: clean(name),
        email: email.toLowerCase(),
        password: await bcrypt.hash(password, 12)
    });

    res.status(201).json({
        message: 'Registered',
        user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role
        }
    });
}));

// ============================================================
// USER LOGIN
// ============================================================

app.post('/api/auth/login', limiter, wrap(async (req, res) => {

    const { email, password } = req.body;

    if (!emailOK(email) || typeof password !== 'string') {
        return res.status(400).json({
            error: 'Invalid credentials'
        });
    }

    const user = await User.findOne({
        email: email.toLowerCase()
    });

    if (!user || !await bcrypt.compare(password, user.password)) {
        return res.status(401).json({
            error: 'Invalid credentials'
        });
    }

    res.json({
        token: jwt.sign(
            { id: user.id },
            process.env.JWT_SECRET,
            { expiresIn: '12h' }
        ),
        user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role
        }
    });
}));

// ============================================================
// GET LOGGED-IN USER
// ============================================================

app.get('/api/me', auth, (req, res) => {
    res.json({
        id: req.user.id,
        name: req.user.name,
        email: req.user.email,
        role: req.user.role
    });
});

// ============================================================
// ITEM VALIDATION
// ============================================================

const fields = [
    'name',
    'category',
    'description',
    'location',
    'date',
    'type'
];

function itemInput(body) {

    const d = {};

    for (const k of fields) {
        if (!clean(body[k])) {
            return { error: `${k} required` };
        }

        d[k] = clean(body[k]);
    }

    if (
        d.name.length > 120 ||
        d.category.length > 60 ||
        d.description.length > 2000 ||
        d.location.length > 120 ||
        !['lost', 'found'].includes(d.type) ||
        !/^\d{4}-\d{2}-\d{2}$/.test(d.date) ||
        Number.isNaN(new Date(d.date).getTime())
    ) {
        return { error: 'Invalid item data' };
    }

    d.date = new Date(d.date);

    return { data: d };
}

// ============================================================
// GET ALL ITEMS WITH SEARCH AND FILTERS
// ============================================================

app.get('/api/items', wrap(async (req, res) => {

    const q = {};

    if (['lost', 'found'].includes(req.query.type)) {
        q.type = req.query.type;
    }

    if (req.query.category) {
        q.category = new RegExp(
            escapeRegex(String(req.query.category).slice(0, 60)),
            'i'
        );
    }

    if (req.query.location) {
        q.location = new RegExp(
            escapeRegex(String(req.query.location).slice(0, 100)),
            'i'
        );
    }

    if (req.query.search) {
        const re = new RegExp(
            escapeRegex(String(req.query.search).slice(0, 100)),
            'i'
        );

        q.$or = [
            { name: re },
            { description: re }
        ];
    }

    const sort =
        req.query.sort === 'oldest'
            ? { date: 1 }
            : { date: -1 };

    const items = await Item.find(q)
        .sort(sort)
        .limit(100)
        .populate('owner', 'name');

    res.json(items);
}));

// Escape Regular Expressions
function escapeRegex(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// ============================================================
// GET SINGLE ITEM
// ============================================================

app.get('/api/items/:id', wrap(async (req, res) => {

    if (!validId(req.params.id)) {
        return res.status(400).json({ error: 'Invalid ID' });
    }

    const item = await Item.findById(req.params.id)
        .populate('owner', 'name');

    if (!item) {
        return res.status(404).json({ error: 'Not found' });
    }

    res.json(item);
}));

// ============================================================
// CREATE ITEM WITH CLOUDINARY IMAGE
// ============================================================

app.post(
    '/api/items',
    auth,
    upload.single('image'),
    wrap(async (req, res) => {

        const v = itemInput(req.body);

        if (v.error) {
            return res.status(400).json({
                error: v.error
            });
        }

        let imageUrl = '';

        // Upload image to Cloudinary if an image was selected
        if (req.file) {

            if (
                !process.env.CLOUDINARY_CLOUD_NAME ||
                !process.env.CLOUDINARY_API_KEY ||
                !process.env.CLOUDINARY_API_SECRET
            ) {
                return res.status(500).json({
                    error: 'Cloudinary configuration is missing'
                });
            }

            const result = await uploadToCloudinary(req.file.buffer);

            imageUrl = result.secure_url;
        }

        const item = await Item.create({
            ...v.data,
            owner: req.user.id,
            image: imageUrl
        });

        res.status(201).json(item);
    })
);

// ============================================================
// UPDATE ITEM
// ============================================================

app.put('/api/items/:id', auth, wrap(async (req, res) => {

    if (!validId(req.params.id)) {
        return res.status(400).json({ error: 'Invalid ID' });
    }

    const item = await Item.findById(req.params.id);

    if (!item) {
        return res.status(404).json({ error: 'Not found' });
    }

    if (
        String(item.owner) !== req.user.id &&
        req.user.role !== 'admin'
    ) {
        return res.status(403).json({ error: 'Forbidden' });
    }

    const v = itemInput(req.body);

    if (v.error) {
        return res.status(400).json({
            error: v.error
        });
    }

    Object.assign(item, v.data);

    if (req.body.status && ['open', 'resolved'].includes(req.body.status)) {
        item.status = req.body.status;
    }

    await item.save();

    res.json(item);
}));

// ============================================================
// UPDATE ITEM STATUS
// ============================================================

app.patch('/api/items/:id/status', auth, wrap(async (req, res) => {

    if (!validId(req.params.id)) {
        return res.status(400).json({ error: 'Invalid ID' });
    }

    const item = await Item.findById(req.params.id);

    if (!item) {
        return res.status(404).json({ error: 'Not found' });
    }

    if (
        String(item.owner) !== req.user.id &&
        req.user.role !== 'admin'
    ) {
        return res.status(403).json({ error: 'Forbidden' });
    }

    if (!['open', 'resolved'].includes(req.body.status)) {
        return res.status(400).json({
            error: 'Invalid status'
        });
    }

    item.status = req.body.status;

    await item.save();

    res.json(item);
}));

// ============================================================
// DELETE ITEM
// ============================================================

app.delete('/api/items/:id', auth, wrap(async (req, res) => {

    if (!validId(req.params.id)) {
        return res.status(400).json({ error: 'Invalid ID' });
    }

    const item = await Item.findById(req.params.id);

    if (!item) {
        return res.status(404).json({ error: 'Not found' });
    }

    if (
        String(item.owner) !== req.user.id &&
        req.user.role !== 'admin'
    ) {
        return res.status(403).json({ error: 'Forbidden' });
    }

    await Claim.deleteMany({ item: item.id });
    await item.deleteOne();

    res.json({ message: 'Deleted' });
}));

// ============================================================
// SUBMIT CLAIM
// ============================================================

app.post('/api/claims', auth, wrap(async (req, res) => {

    const { itemId, message } = req.body;

    if (
        !validId(itemId) ||
        !clean(message) ||
        clean(message).length > 1000
    ) {
        return res.status(400).json({
            error: 'Valid item and message required'
        });
    }

    const item = await Item.findById(itemId);

    if (!item) {
        return res.status(404).json({
            error: 'Item not found'
        });
    }

    if (item.status !== 'open') {
        return res.status(409).json({
            error: 'Item resolved'
        });
    }

    if (String(item.owner) === req.user.id) {
        return res.status(403).json({
            error: 'Cannot claim own item'
        });
    }

    if (await Claim.exists({
        item: itemId,
        claimant: req.user.id
    })) {
        return res.status(409).json({
            error: 'Already claimed'
        });
    }

    const claim = await Claim.create({
        item: itemId,
        claimant: req.user.id,
        message: clean(message)
    });

    res.status(201).json(claim);
}));

// ============================================================
// GET CLAIMS
// ============================================================

app.get('/api/claims', auth, wrap(async (req, res) => {

    const q = req.user.role === 'admin'
        ? {}
        : {
            $or: [
                { claimant: req.user.id },
                {
                    item: {
                        $in: await Item.find({
                            owner: req.user.id
                        }).distinct('_id')
                    }
                }
            ]
        };

    const claims = await Claim.find(q)
        .populate('item', 'name type owner status')
        .populate('claimant', 'name email')
        .sort({ createdAt: -1 });

    res.json(claims);
}));

// ============================================================
// APPROVE OR REJECT CLAIM
// ============================================================

app.patch('/api/claims/:id', auth, wrap(async (req, res) => {

    if (!validId(req.params.id)) {
        return res.status(400).json({ error: 'Invalid ID' });
    }

    if (!['approved', 'rejected'].includes(req.body.status)) {
        return res.status(400).json({
            error: 'Invalid status'
        });
    }

    const claim = await Claim.findById(req.params.id)
        .populate('item');

    if (!claim) {
        return res.status(404).json({ error: 'Not found' });
    }

    if (
        String(claim.item.owner) !== req.user.id &&
        req.user.role !== 'admin'
    ) {
        return res.status(403).json({ error: 'Forbidden' });
    }

    if (
        claim.status !== 'pending' ||
        claim.item.status === 'resolved'
    ) {
        return res.status(409).json({
            error: 'Claim already processed or item resolved'
        });
    }

    claim.status = req.body.status;

    await claim.save();

    if (claim.status === 'approved') {

        await Item.findByIdAndUpdate(
            claim.item.id,
            { status: 'resolved' }
        );

        await Claim.updateMany(
            {
                item: claim.item.id,
                _id: { $ne: claim.id },
                status: 'pending'
            },
            { status: 'rejected' }
        );
    }

    res.json(claim);
}));

// ============================================================
// USER DASHBOARD
// ============================================================

app.get('/api/dashboard', auth, wrap(async (req, res) => {

    const [items, claims] = await Promise.all([

        Item.find({
            owner: req.user.id
        }).sort({ createdAt: -1 }),

        Claim.find({
            claimant: req.user.id
        })
        .populate('item', 'name status')
        .sort({ createdAt: -1 })

    ]);

    res.json({ items, claims });
}));

// ============================================================
// ADMIN STATISTICS
// ============================================================

app.get('/api/admin/stats', auth, admin, wrap(async (req, res) => {

    const [
        users,
        items,
        claims,
        open,
        resolved
    ] = await Promise.all([

        User.countDocuments(),
        Item.countDocuments(),
        Claim.countDocuments(),
        Item.countDocuments({ status: 'open' }),
        Item.countDocuments({ status: 'resolved' })

    ]);

    res.json({
        users,
        items,
        claims,
        open,
        resolved
    });
}));

// ============================================================
// API NOT FOUND
// ============================================================

app.use('/api', (req, res) => {
    res.status(404).json({
        error: 'API route not found'
    });
});

// ============================================================
// ERROR HANDLING
// ============================================================

app.use((err, req, res, next) => {

    console.error('Findora error:', err);

    if (err instanceof multer.MulterError) {

        if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({
                error: 'Image must be smaller than 2 MB'
            });
        }

        return res.status(400).json({
            error: err.message
        });
    }

    if (err.code === 11000) {
        return res.status(409).json({
            error: 'Duplicate record'
        });
    }

    if (err.message && err.message.includes('Only JPG')) {
        return res.status(400).json({
            error: err.message
        });
    }

    res.status(500).json({
        error: 'Server error'
    });
}));

module.exports = app;
