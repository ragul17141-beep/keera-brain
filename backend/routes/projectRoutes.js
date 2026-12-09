
const express = require('express')
const router = express.Router()

const {
  createProject,
  getProjects,
  getProjectById,
  updateProject,
  deleteProject,
  assignEmployees
} = require('../controllers/projectController')

const { protect } = require('../middleware/authMiddleware')
const { authorizeRoles } = require('../middleware/roleMiddleware')

// All project routes require login
router.use(protect)

// All roles can view projects
router.get('/', getProjects)
router.get('/:id', getProjectById)

// Admin and Manager can create and update
router.post('/', authorizeRoles('admin', 'manager'), createProject)
router.patch('/:id', authorizeRoles('admin', 'manager'), updateProject)

// Only Admin can assign employees
router.patch('/:id/assign', authorizeRoles('admin'), assignEmployees)

// Only Admin can delete
router.delete('/:id', authorizeRoles('admin'), deleteProject)

module.exports = router


