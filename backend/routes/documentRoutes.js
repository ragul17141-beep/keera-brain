
const express = require('express')
const router = express.Router()

const { protect } = require('../middleware/authMiddleware')
const { authorizeRoles } = require('../middleware/roleMiddleware')
const upload = require('../middleware/uploadMiddleware')
const checkProjectAccess = require('../middleware/projectAccessMiddleware')

const {
  uploadDocument,
  getProjectDocuments,
  getRecentDocuments,
  searchDocuments,
  deleteDocument
} = require('../controllers/documentController')

// Upload PDF
router.post(
  '/upload',
  protect,
  authorizeRoles('admin', 'manager'),
  (req, res, next) => {
    upload.single('file')(req, res, (err) => {
      if (err) {
        return res.status(400).json({
          success: false,
          message: err.message
        })
      }

      next()
    })
  },
  upload.validatePDFSignature,
  uploadDocument
)

// Get recent documents for dashboard
router.get('/recent', protect, getRecentDocuments)

// Get all documents for a project
router.get('/project/:projectId', protect, checkProjectAccess, getProjectDocuments)

// Semantic search
router.post('/search', protect, checkProjectAccess, searchDocuments)

router.delete('/:documentId', protect, authorizeRoles('admin'), deleteDocument)

module.exports = router






