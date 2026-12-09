
const mongoose = require('mongoose')

const sourceSchema = new mongoose.Schema({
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
  visibility: {
    type: String,
    enum: ['PRIVATE', 'PROJECT', 'SHARED'],
    default: 'PROJECT'
  },
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, {
  timestamps: true
})

module.exports = mongoose.model('Source', sourceSchema)
