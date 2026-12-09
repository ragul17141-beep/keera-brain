const express = require('express')
const router = express.Router()

const { protect } = require('../middleware/authMiddleware')
const checkProjectAccess = require('../middleware/projectAccessMiddleware')

const {
  sendMessage,
  getConversations,
  getConversationById
} = require('../controllers/chatController')

router.post('/message', protect, checkProjectAccess, sendMessage)

// Get all conversations for a project
router.get('/conversations/:projectId', protect, checkProjectAccess, getConversations)

// Get one conversation with messages
router.get('/conversation/:conversationId', protect, getConversationById)

module.exports = router
