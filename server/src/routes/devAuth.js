import express, { Router } from "express";
import crypto from 'crypto';

// fake ligin for testing soketing
// only mounted when DEV_AUTH=true
const router = Router();
router.use(express.json());

// POST /dev/login
router.post('/login', async(req, res) => {
    let userId = req.body?.userId;
    if (userId !== undefined && (typeof userId !== 'string' || userId.trim().length === 0)) {
        return res.status(400).json({ error: 'userId must be a non-empty string' });
    }
    userId = userId?.trim() || `dev-${crypto.randomUUID().slice(0, 8)}`;

    req.session.userId = userId;
    res.json({userId});
});

// GET /dev/me
router.get('/me', (req, res) => {
    res.json({userId: req.session.userId ?? null});
});

// POST /dev/logout
router.post('/logout', async (req, res, next) => {
    req.session.destroy((err) => {
        if (err) return next(err);
        res.clearCookie('sid');
        res.json({ok: true});
    });
});

export default router;

