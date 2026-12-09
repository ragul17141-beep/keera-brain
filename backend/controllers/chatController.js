
const mongoose = require('mongoose')
const Conversation = require('../models/Conversation')
const Project = require('../models/Project')
const Document = require('../models/Document')
const generateEmbedding = require('../utils/geminiService')
const { generateAnswer } = require('../utils/geminiService')
const searchSimilarChunks = require('../utils/vectorSearch')

const sendMessage = async (req, res) => {
  try {
    const { projectId, conversationId, message } = req.body

    if (
      !projectId ||
      !mongoose.Types.ObjectId.isValid(projectId) ||
      !message ||
      typeof message !== 'string' ||
      !message.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: 'Valid Project ID and message are required'
      })
    }

    const project = await Project.findById(projectId)

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      })
    }

    let conversation

    if (conversationId) {
      if (!mongoose.Types.ObjectId.isValid(conversationId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid Conversation ID'
        })
      }

      conversation = await Conversation.findOne({
        _id: conversationId,
        user: req.user.id,
        project: projectId
      })

      if (!conversation) {
        return res.status(404).json({
          success: false,
          message: 'Conversation not found'
        })
      }
    } else {
      conversation = await Conversation.create({
        user: req.user.id,
        project: projectId,
        title: message.trim().slice(0, 50)
      })
    }

    const queryEmbedding = await generateEmbedding(
      message.trim(),
      'RETRIEVAL_QUERY'
    )

    const relevantChunks = await searchSimilarChunks(
      queryEmbedding,
      new mongoose.Types.ObjectId(projectId),
      5
    )

    if (!relevantChunks.length) {
      return res.status(200).json({
        success: true,
        conversationId: conversation._id,
        answer: "I couldn't find relevant information in this project's documents.",
        sources: []
      })
    }

    const context = relevantChunks
      .map(chunk => chunk.content)
      .join('\n\n')

    console.log('CHAT DEBUG: Starting Gemini answer generation')
    const answer = await generateAnswer(message.trim(), context)
    console.log('CHAT DEBUG: Gemini answer generation completed')

    const sourceIds = [
      ...new Set(relevantChunks.map(chunk => chunk.document.toString()))
    ]

    conversation.messages.push({
      role: 'user',
      content: message.trim()
    })

    conversation.messages.push({
      role: 'assistant',
      content: answer,
      sources: sourceIds
    })

    console.log('CHAT DEBUG: Saving conversation')
    await conversation.save()
    console.log('CHAT DEBUG: Conversation saved')

    console.log('CHAT DEBUG: Fetching source documents')
    const sourceDocuments = await Document.find({
      _id: { $in: sourceIds }
    }).select('title fileName')
    console.log('CHAT DEBUG: Source documents fetched')

    return res.status(200).json({
      success: true,
      conversationId: conversation._id,
      answer,
      sources: sourceDocuments
    })
  } catch (error) {
    console.error(
      'AI chat error:',
      error.stack || error.message || error
    )

    return res.status(500).json({
      success: false,
      message: 'Failed to generate AI response'
    })
  }
}

// Get all conversations for a project
const getConversations = async (req, res) => {
  try {
    const { projectId } = req.params

    if (!mongoose.Types.ObjectId.isValid(projectId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid Project ID'
      })
    }

    const project = await Project.findById(projectId)

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      })
    }

    const conversations = await Conversation.find({
      project: projectId,
      user: req.user.id
    })
      .select('title project createdAt updatedAt')
      .sort({ updatedAt: -1 })

    return res.status(200).json({
      success: true,
      count: conversations.length,
      conversations
    })
  } catch (error) {
console.error('Get conversation error:', error.stack || error)

    return res.status(500).json({
      success: false,
      message: 'Failed to fetch conversations'
    })
  }
}

// Get a single conversation with all messages
const getConversationById = async (req, res) => {
  try {
    const { conversationId } = req.params

    if (!mongoose.Types.ObjectId.isValid(conversationId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid Conversation ID'
      })
    }

    const conversation = await Conversation.findOne({
      _id: conversationId,
      user: req.user.id
    }).populate('messages.sources', 'title fileName')

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found'
      })
    }

    const project = await Project.findById(conversation.project)

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      })
    }

    const userId = req.user.id
    const role = req.user.role

    const hasAccess =
      role === 'admin' ||
      (role === 'manager' && project.owner.toString() === userId) ||
      (role === 'employee' &&
        (project.assignedUsers || []).some(id => id.toString() === userId))

    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: 'You do not have access to this project'
      })
    }

    return res.status(200).json({
      success: true,
      conversation
    })
  } catch (error) {
    console.error('Get conversation error:', error.message)

    return res.status(500).json({
      success: false,
      message: 'Failed to fetch conversation'
    })
  }
}

module.exports = {
  sendMessage,
  getConversations,
  getConversationById
}
