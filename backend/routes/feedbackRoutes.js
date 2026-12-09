
const express = require('express')
const router = express.Router()

const {
  createFeedback,
  getAllFeedback
} = require('../controllers/feedbackController')

const { protect } = require('../middleware/authMiddleware')
const { authorizeRoles } = require('../middleware/roleMiddleware')

// All feedback routes require authentication
router.use(protect)

// Submit feedback
router.post('/', createFeedback)

// Only Admin can view all feedback
router.get('/', authorizeRoles('admin'), getAllFeedback)

module.exports = router
