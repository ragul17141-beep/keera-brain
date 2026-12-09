
const express = require('express')
const router = express.Router()

const { register, login, getMe } = require('../controllers/authController')
const { protect } = require('../middleware/authMiddleware')
const { authorizeRoles } = require('../middleware/roleMiddleware')

// Debug: verify imported handlers
console.log('Auth controller:', { register, login, getMe })
console.log('Auth middleware:', { protect, authorizeRoles })

// Validate handlers
if (typeof register !== 'function') {
  throw new Error('register is not a function - check authController.js exports')
}

if (typeof login !== 'function') {
  throw new Error('login is not a function - check authController.js exports')
}

if (typeof getMe !== 'function') {
  throw new Error('getMe is not a function - check authController.js exports')
}

if (typeof protect !== 'function') {
  throw new Error('protect is not a function - check authMiddleware.js exports')
}

if (typeof authorizeRoles !== 'function') {
  throw new Error('authorizeRoles is not a function - check roleMiddleware.js exports')
}

// Authentication routes
router.post('/register', protect, authorizeRoles('admin'), register)
router.post('/login', login)
router.get('/me', protect, getMe)

// Admin-only route
router.get(
  '/admin-only',
  protect,
  authorizeRoles('admin'),
  (req, res) => {
    res.json({
      success: true,
      message: 'Admin access granted!'
    })
  }
)

// Manager-only route
router.get(
  '/manager-only',
  protect,
  authorizeRoles('manager'),
  (req, res) => {
    res.json({
      success: true,
      message: 'Manager access granted!'
    })
  }
)

// Employee-only route
router.get(
  '/employee-only',
  protect,
  authorizeRoles('employee'),
  (req, res) => {
    res.json({
      success: true,
      message: 'Employee access granted!'
    })
  }
)

module.exports = router
