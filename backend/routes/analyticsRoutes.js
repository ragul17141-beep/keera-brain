
const express = require('express')
const router = express.Router()

const { getAnalytics } = require('../controllers/analyticsController')
const { protect } = require('../middleware/authMiddleware')
const { authorizeRoles } = require('../middleware/roleMiddleware')

// Only authenticated Admins can view analytics
router.get('/', protect, authorizeRoles('admin'), getAnalytics)

module.exports = router
