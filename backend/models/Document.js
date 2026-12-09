const mongoose = require('mongoose')

const documentSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true
  },
  fileName: {
    type: String,
    required: true
  },
  fileSize: {
    type: Number,
    default: 0
  },
  fileType: {
    type: String,
    enum: ['pdf', 'docx', 'md'],
    required: true
  },
  project: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: true
  },
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  extractedText: {
    type: String,
    default: ''
  },
  status: {
    type: String,
    enum: ['UPLOADED', 'PARSING', 'CHUNKING', 'EMBEDDING', 'INDEXED', 'FAILED', 'RETIRED'],
    default: 'UPLOADED'
  },
  errorMessage: {
    type: String,
    default: ''
  }
}, {
  timestamps: true
})

module.exports = mongoose.model('Document', documentSchema)
