
const mongoose = require('mongoose')

const chunkSchema = new mongoose.Schema({
  document: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Document',
    required: true
  },
  project: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: true
  },
  content: {
    type: String,
    required: true
  },
  chunkIndex: {
    type: Number,
    required: true
  },
  embedding: {
    type: [Number],
    default: []
  }
}, {
  timestamps: true
})

module.exports = mongoose.model('Chunk', chunkSchema)
