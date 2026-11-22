
const jwt = require('jsonwebtoken');
const { User } = require('./models');

// Authentication Middleware
async function auth(req, res, next) {
    try {
        const token = (req.headers.authorization || '')
            .match(/^Bearer (.+)$/)?.[1];

        if (!token) {
            return res.status(401).json({
                error: 'Login required'
            });
        }

        const data = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        const user = await User.findById(data.id);

        if (!user) {
            return res.status(401).json({
                error: 'Invalid account'
            });
        }

        req.user = user;
        next();

    } catch (e) {
        res.status(401).json({
            error: 'Invalid or expired token'
        });
    }
}

// Admin Authorization Middleware
function admin(req, res, next) {

    if (req.user.role !== 'admin') {
        return res.status(403).json({
            error: 'Admin only'
        });
    }

    next();
}

// Export Middleware
module.exports = {
    auth,
    admin
};
