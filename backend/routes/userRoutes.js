const express = require('express')
const router = express.Router()

const {
  getEmployees,
  updateEmployeeStatus
} = require('../controllers/userController')

const { protect } = require('../middleware/authMiddleware')
const { authorizeRoles } = require('../middleware/roleMiddleware')

router.use(protect, authorizeRoles('admin'))

router.get('/employees', getEmployees)
router.patch('/employees/:id/status', updateEmployeeStatus)

module.exports = router
