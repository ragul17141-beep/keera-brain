
const mongoose = require('mongoose')

const unansweredQuestionSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  project: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project'
  },
  question: {
    type: String,
    required: true
  },
  reason: {
    type: String,
    default: 'No relevant source found'
  },
  resolved: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
})

module.exports = mongoose.model('UnansweredQuestion', unansweredQuestionSchema)
