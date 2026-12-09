const multer = require('multer')
const path = require('path')
const fs = require('fs')
const crypto = require('crypto')
// Create uploads directory automatically
const uploadDir = path.join(__dirname, '../uploads')
fs.mkdirSync(uploadDir, { recursive: true })

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
   cb(null, uploadDir)
  },
  filename: (req, file, cb) => {
    const safeName = path.basename(file.originalname)
      .replace(/[^a-zA-Z0-9._-]/g, '_')
      .replace(/^\.+/, '')
      .slice(-100) || 'document.pdf'

    cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}-${safeName}`)
  }
})

const fileFilter = (req, file, cb) => {
  if (file.mimetype === 'application/pdf') {
    cb(null, true)
  } else {
    cb(new Error('Only PDF files are allowed'))
  }
}

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024,
    files: 1,
    fields: 10,
    parts: 11,
    fieldSize: 1024 * 1024
  }
})

upload.validatePDFSignature = async (req, res, next) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: 'Please upload a PDF file'
    })
  }

  try {
    const handle = await fs.promises.open(req.file.path, 'r')
    let validPDF = false

    try {
      const buffer = Buffer.alloc(5)
      const { bytesRead } = await handle.read(buffer, 0, 5, 0)
      validPDF = bytesRead === 5 && buffer.toString() === '%PDF-'
    } finally {
      await handle.close()
    }

    if (!validPDF) {
      await fs.promises.unlink(req.file.path)

      return res.status(400).json({
        success: false,
        message: 'Invalid PDF file signature'
      })
    }

    next()
  } catch (error) {
    console.error('PDF signature validation error:', error.message)

    try {
      await fs.promises.unlink(req.file.path)
    } catch {}

    return res.status(500).json({
      success: false,
      message: 'Failed to validate uploaded PDF'
    })
  }
}

module.exports = upload
