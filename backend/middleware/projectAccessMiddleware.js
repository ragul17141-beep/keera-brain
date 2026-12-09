const Project = require('../models/Project')
const mongoose = require('mongoose')

const checkProjectAccess = async (req, res, next) => {
  try {
    const projectId = req.params.projectId || req.body.projectId

    if (!projectId || !mongoose.Types.ObjectId.isValid(projectId)) {
      return res.status(400).json({
        success: false,
        message: 'Valid Project ID is required'
      })
    }

    const project = await Project.findById(projectId)

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      })
    }

    const userId = req.user.id.toString()
    const role = req.user.role

    const hasAccess =
      role === 'admin' ||
      (role === 'manager' && project.owner.toString() === userId) ||
      (role === 'employee' &&
        project.assignedUsers.some(id => id.toString() === userId))

    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: 'You do not have access to this project'
      })
    }

    req.project = project
    next()
  } catch (error) {
    console.error('Project access error:', error)

    res.status(500).json({
      success: false,
      message: 'Failed to verify project access'
    })
  }
}

module.exports = checkProjectAccess

