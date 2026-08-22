const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

// Triggered by the Chrome Extension
router.get('/instagram', authController.instagramLogin);

// Triggered by Meta redirecting back to your Render server
router.get('/callback', authController.instagramCallback);

module.exports = router;