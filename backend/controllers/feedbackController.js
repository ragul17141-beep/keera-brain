
const mongoose = require('mongoose')
const Feedback = require('../models/Feedback')
const Conversation = require('../models/Conversation')

// Submit feedback
const createFeedback = async (req, res) => {
  try {
    const { conversationId, rating, comment } = req.body

    if (!conversationId || !mongoose.Types.ObjectId.isValid(conversationId)) {
      return res.status(400).json({
        success: false,
        message: 'Valid conversation ID is required'
      })
    }

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({
        success: false,
        message: 'Rating must be between 1 and 5'
      })
    }

    const conversation = await Conversation.findOne({
      _id: conversationId,
      user: req.user.id
    })

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found'
      })
    }

    const feedback = await Feedback.create({
      user: req.user.id,
      conversation: conversationId,
      rating,
      comment: typeof comment === 'string' ? comment.trim() : ''
    })

    return res.status(201).json({
      success: true,
      message: 'Feedback submitted successfully',
      feedback
    })
  } catch (error) {
    console.error('Create feedback error:', error)

    return res.status(500).json({
      success: false,
      message: 'Failed to submit feedback'
    })
  }
}

// Get feedback (Admin only)
const getAllFeedback = async (req, res) => {
  try {
    const feedback = await Feedback.find()
      .populate('user', 'name email')
      .populate('conversation', 'title')
      .sort({ createdAt: -1 })

    return res.status(200).json({
      success: true,
      count: feedback.length,
      feedback
    })
  } catch (error) {
    console.error('Get feedback error:', error)

    return res.status(500).json({
      success: false,
      message: 'Failed to fetch feedback'
    })
  }
}

module.exports = {
  createFeedback,
  getAllFeedback
}
