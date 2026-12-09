
const mongoose = require('mongoose')

const generateEmbedding = require('../utils/geminiService')
const searchSimilarChunks = require('../utils/vectorSearch')

const Document = require('../models/Document')
const Project = require('../models/Project')
const Chunk = require('../models/Chunk')
const extractPDFText = require('../utils/pdfExtractor')
const chunkText = require('../utils/textChunker')

 // Upload document, extract text, create chunks and generate embeddings
const uploadDocument = async (req, res) => {
  let document = null
  let uploadPath = req.file?.path
  let keepUploadedFile = false

  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please upload a PDF file'
      })
    }

    const { projectId, title } = req.body

    if (!projectId) {
      return res.status(400).json({
        success: false,
        message: 'Project ID is required'
      })
    }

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

    const userId = req.user.id
    const userRole = req.user.role

    if (userRole === 'employee') {
      return res.status(403).json({
        success: false,
        message: 'Employees cannot upload documents'
      })
    }

    if (
      userRole === 'manager' &&
      project.owner.toString() !== userId
    ) {
      return res.status(403).json({
        success: false,
        message: 'You can upload documents only to your own projects'
      })
    }

    document = await Document.create({
      title: title || req.file.originalname,
      fileName: req.file.filename,
      fileSize: req.file.size,
      fileType: 'pdf',
      project: projectId,
      uploadedBy: userId,
      status: 'PARSING'
    })

    // Retain the PDF if processing fails after document creation.
    keepUploadedFile = true

    const extractedText = await extractPDFText(uploadPath)

    if (!extractedText || !extractedText.trim()) {
      throw new Error('PDF contains no extractable text')
    }

    document.extractedText = extractedText
    document.status = 'CHUNKING'
    await document.save()

    const chunks = chunkText(extractedText, 1000, 200)
    const chunkDocuments = []

    for (let index = 0; index < chunks.length; index++) {
      const embedding = await generateEmbedding(chunks[index])

      chunkDocuments.push({
        document: document._id,
        project: projectId,
        content: chunks[index],
        chunkIndex: index,
        embedding
      })
    }

    if (chunkDocuments.length > 0) {
      document.status = 'EMBEDDING'
      await document.save()
      await Chunk.insertMany(chunkDocuments)
    }

    document.status = 'INDEXED'
    document.errorMessage = ''
    await document.save()

    return res.status(201).json({
      success: true,
      message: 'PDF uploaded, extracted, chunked and embedded successfully',
      document: {
        _id: document._id,
        title: document.title,
        fileName: document.fileName,
        fileType: document.fileType,
        status: document.status,
        textLength: extractedText.length,
        chunkCount: chunks.length
      }
    })
  } catch (error) {
    console.error('Document upload error:', error)

    if (document?._id) {
      try {
        await Chunk.deleteMany({ document: document._id })
      } catch (cleanupError) {
        console.error('Failed to remove incomplete chunks:', cleanupError.message)
      }

      document.status = 'FAILED'
      document.errorMessage = String(
        error.message || 'Unknown document processing error'
      ).slice(0, 1000)

      try {
        await document.save()
        console.log('Failed document record retained:', document._id)
      } catch (saveError) {
        console.error('Failed to save FAILED document status:', saveError.message)
      }
    }

    return res.status(500).json({
      success: false,
      message: 'Document processing failed. The uploaded document has been retained for review where possible.',
      documentId: document?._id || null
    })
  } finally {
    // Delete temporary files only when no document record was created.
    if (!keepUploadedFile && uploadPath) {
      try {
        await fs.promises.unlink(uploadPath)
        console.log('Temporary upload file cleaned up successfully')
      } catch (cleanupError) {
        if (cleanupError.code !== 'ENOENT') {
          console.error('Uploaded file cleanup error:', cleanupError.message)
        }
      }
    }
  }
}

// Get five most recently uploaded documents accessible to the user
const getRecentDocuments = async (req, res) => {
  try {
    const userId = req.user.id.toString()
    const role = req.user.role

    let projectFilter = {}

    if (role === 'manager') {
      projectFilter.owner = userId
    } else if (role === 'employee') {
      projectFilter.assignedUsers = userId
    }

    const accessibleProjects = await Project.find(projectFilter).select('_id')
    const projectIds = accessibleProjects.map(project => project._id)

    const documents = await Document.find({
      project: { $in: projectIds }
    })
      .populate('project', 'name code')
      .populate('uploadedBy', 'name email')
      .sort({ createdAt: -1 })
      .limit(5)

    return res.status(200).json({
      success: true,
      count: documents.length,
      documents
    })
  } catch (error) {
    console.error('Recent documents error:', error)

    return res.status(500).json({
      success: false,
      message: 'Failed to fetch recent documents'
    })
  }
}
// Get all documents belonging to a project
const getProjectDocuments = async (req, res) => {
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

    const documents = await Document.find({ project: projectId }).populate('uploadedBy', 'name email')
      .sort({ createdAt: -1 })

    res.status(200).json({
      success: true,
      count: documents.length,
      documents
    })
  } catch (error) {
    console.error('Get documents error:', error)

    res.status(500).json({
      success: false,
      message: 'Failed to fetch documents'
    })
  }
}


// Search project documents using semantic similarity
const searchDocuments = async (req, res) => {
  try {
    const { projectId, query } = req.body

    if (!projectId || !query || typeof query !== 'string' || !query.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Project ID and search query are required'
      })
    }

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

    const queryEmbedding = await generateEmbedding(
      query.trim(),
      'RETRIEVAL_QUERY'
    )

    const results = await searchSimilarChunks(
      queryEmbedding,
      new mongoose.Types.ObjectId(projectId),
      10
    )

    // Remove duplicate content and keep the best matching chunks
    const seenContent = new Set()

    const uniqueResults = results.filter(result => {
      const content = (result.content || '').trim().toLowerCase()

      if (!content || seenContent.has(content)) {
        return false
      }

      seenContent.add(content)
      return true
    })

    // Fetch document details for each result
    const documentIds = [
      ...new Set(
        uniqueResults
          .map(result => result.document?._id || result.document)
          .filter(Boolean)
          .map(id => id.toString())
      )
    ]

    const documents = await Document.find({
      _id: { $in: documentIds }
    }).select('title fileName')

    const documentMap = new Map(
      documents.map(document => [
        document._id.toString(),
        document
      ])
    )

    const formattedResults = uniqueResults.map(result => {
      const documentId = (
        result.document?._id || result.document
      )?.toString()

      const document = documentMap.get(documentId)

      return {
        _id: result._id,
        content: result.content,
        chunkIndex: result.chunkIndex,
        documentId,
        title: document?.title || 'Unknown document',
        fileName: document?.fileName || 'Unknown file'
      }
    })

    return res.status(200).json({
      success: true,
      query: query.trim(),
      count: formattedResults.length,
      results: formattedResults
    })

  } catch (error) {
    console.error('Semantic search error:', error)

    return res.status(500).json({
      success: false,
      message: 'Failed to search project documents'
    })
  }
}

const fs = require('fs')
const pathModule = require('path')

const deleteDocument = async (req, res) => {
  try {
    const { documentId } = req.params

    if (!mongoose.Types.ObjectId.isValid(documentId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid document ID.'
      })
    }

    const document = await Document.findById(documentId)

    if (!document) {
      return res.status(404).json({
        success: false,
        message: 'Document not found.'
      })
    }

    await Chunk.deleteMany({ document: document._id })

    const filePath = pathModule.join(__dirname, '../uploads', pathModule.basename(document.fileName))

    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath)
    }

    await Document.findByIdAndDelete(documentId)

    return res.status(200).json({
      success: true,
      message: 'Document and associated chunks deleted successfully.'
    })
  } catch (error) {
    console.error('Delete document error:', error)

    return res.status(500).json({
      success: false,
      message: 'Failed to delete document.'
    })
  }
}

module.exports = {
  uploadDocument,
  getProjectDocuments,
  getRecentDocuments,
  searchDocuments,
  deleteDocument
}




