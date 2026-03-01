const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { updateMeetingByBody } = require('../controllers/meetingsController');

// PUT /api/meetings/update
router.put('/update', protect, authorize('guide','admin'), updateMeetingByBody);

module.exports = router;
