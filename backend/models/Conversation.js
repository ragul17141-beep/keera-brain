
const mongoose = require('mongoose')

const conversationSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  project: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project'
  },
  title: {
    type: String,
    default: 'New Conversation'
  },
  messages: [{
    role: {
      type: String,
      enum: ['user', 'assistant'],
      required: true
    },
    content: {
      type: String,
      required: true
    },
    sources: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Document'
    }]
  }]
}, {
  timestamps: true
})

module.exports = mongoose.model('Conversation', conversationSchema)
