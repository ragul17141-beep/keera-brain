const mongoose = require('mongoose')

const Project = require('../models/Project')
const User = require('../models/User')

// Create a new project
const createProject = async (req, res) => {
  try {
    const { name, code, description, category } = req.body

    if (!name || !code || !category) {
      return res.status(400).json({
        success: false,
        message: 'Name, code and category are required'
      })
    }

    const project = await Project.create({
      name,
      code,
      description,
      category,
      owner: req.user.id
    })

    res.status(201).json({
      success: true,
      message: 'Project created successfully',
      project
    })
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'Project code already exists'
      })
    }

    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'Invalid project data'
      })
    }

    console.error('Create project error:', error.message)
    res.status(500).json({
      success: false,
      message: 'Failed to create project'
    })
  }
}

// Get all projects based on user access
const getProjects = async (req, res) => {
  try {
    let filter = {}

    if (req.user.role === 'manager') {
      filter.owner = req.user.id
    } else if (req.user.role === 'employee') {
      filter.assignedUsers = req.user.id
    }

    const projects = await Project.find(filter)
      .populate('owner', 'name email')
      .sort({ createdAt: -1 })

    res.status(200).json({
      success: true,
      count: projects.length,
      projects
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch projects'
    })
  }
}

// Get a single project with access validation
const getProjectById = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('owner', 'name email')

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      })
    }

    const hasAccess =
      req.user.role === 'admin' ||
      (req.user.role === 'manager' &&
        String(project.owner._id) === String(req.user.id)) ||
      (req.user.role === 'employee' &&
        (project.assignedUsers || []).some(
          id => id.toString() === req.user.id
        ))

    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: 'You do not have access to this project'
      })
    }

    res.status(200).json({
      success: true,
      project
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch project'
    })
  }
}
// Update project
const updateProject = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id)

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      })
    }

    // Only Admin or project owner can update
    if (
      req.user.role !== 'admin' &&
      String(project.owner) !== String(req.user.id)
    ) {
      return res.status(403).json({
        success: false,
        message: 'You cannot update this project'
      })
    }

    const { name, code, description, category, status } = req.body

    if (name !== undefined) project.name = name
    if (code !== undefined) project.code = code
    if (description !== undefined) project.description = description
    if (category !== undefined) project.category = category
    if (status !== undefined) project.status = status

    await project.save()

    res.status(200).json({
      success: true,
      message: 'Project updated successfully',
      project
    })
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'Project code already exists'
      })
    }

    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'Invalid project data'
      })
    }

    console.error('Update project error:', error.message)

    return res.status(500).json({
      success: false,
      message: 'Failed to update project'
    })
  }
}
// Delete project
const deleteProject = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id)

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      })
    }

    // Only Admin can delete
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Only Admin can delete projects'
      })
    }

    await Project.findByIdAndDelete(req.params.id)

    res.status(200).json({
      success: true,
      message: 'Project deleted successfully'
    })
  } catch (error) {
    if (error.name === 'CastError' || error.name === 'ValidationError') {
      return res.status(400).json({
        success: false,
        message: 'Invalid project data'
      })
    }

    console.error('Delete project error:', error.message)

    return res.status(500).json({
      success: false,
      message: 'Failed to delete project'
    })
  }
}
// Assign employees to a project (Admin only)
const assignEmployees = async (req, res) => {
  try {
    const { employeeIds } = req.body
    const { id } = req.params

    if (!Array.isArray(employeeIds)) {
      return res.status(400).json({
        success: false,
        message: 'employeeIds must be an array'
      })
    }

    if (
      employeeIds.some(id => !mongoose.Types.ObjectId.isValid(id)) ||
      new Set(employeeIds.map(id => id.toString())).size !== employeeIds.length
    ) {
      return res.status(400).json({
        success: false,
        message: 'Employee IDs must be valid and unique'
      })
    }

    const project = await Project.findById(id)

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      })
    }

    const validEmployees = await User.find({
      _id: { $in: employeeIds },
      role: 'employee'
    }).select('_id')

    if (validEmployees.length !== employeeIds.length) {
      return res.status(400).json({
        success: false,
        message: 'One or more employee IDs are invalid'
      })
    }

    project.assignedUsers = validEmployees.map(user => user._id)

    await project.save()

    return res.status(200).json({
      success: true,
      message: 'Employees assigned successfully',
      assignedUsers: project.assignedUsers
    })
  } catch (error) {
    if (error.name === 'CastError' || error.name === 'ValidationError') {
      return res.status(400).json({
        success: false,
        message: 'Invalid assignment data'
      })
    }

    console.error('Assign employees error:', error.message)

    return res.status(500).json({
      success: false,
      message: 'Failed to assign employees'
    })
  }
}
module.exports = {
  createProject,
  getProjects,
  getProjectById,
  updateProject,
  deleteProject,
  assignEmployees
}













