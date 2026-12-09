const Project = require('../models/Project')
const Document = require('../models/Document')
const Chunk = require('../models/Chunk')
const User = require('../models/User')

const getDashboardStats = async (req, res) => {
  try {
    const totalProjects = await Project.countDocuments()

    const totalDocuments = await Document.countDocuments()

    const indexedDocuments = await Document.countDocuments({
      status: 'INDEXED'
    })

    const failedDocuments = await Document.countDocuments({
      status: 'FAILED'
    })

    const indexedDocs = await Document.find({
      status: 'INDEXED'
    }).select('_id')

    const knowledgeSources = await Chunk.distinct('document', {
      document: { $in: indexedDocs.map(doc => doc._id) }
    })

    const teamMembers = await User.countDocuments({
      _id: { $ne: req.user.id }
    })

    res.status(200).json({
      success: true,
      stats: {
        totalProjects,
        totalDocuments,
        indexedDocuments,
        failedDocuments,
        knowledgeSources: knowledgeSources.length,
        teamMembers
      }
    })
  } catch (error) {
    console.error('Dashboard stats error:', error)

    res.status(500).json({
      success: false,
      message: 'Failed to fetch dashboard statistics'
    })
  }
}

module.exports = { getDashboardStats }
