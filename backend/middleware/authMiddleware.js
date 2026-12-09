const jwt = require('jsonwebtoken')
const User = require('../models/User')

const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized. Token missing.'
      })
    }

    const token = authHeader.split(' ')[1]

    let decoded

    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET)
    } catch (error) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired token.'
      })
    }

    const user = await User.findById(decoded.id).select('_id role isActive')

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User account not found.'
      })
    }

    if (user.role === 'employee' && user.isActive === false) {
      return res.status(403).json({
        success: false,
        message: 'Your account is deactivated. Contact your administrator.'
      })
    }

    req.user = {
      id: user._id,
      role: user.role
    }

    next()
  } catch (error) {
    console.error('Authentication middleware error:', error.message)

    return res.status(500).json({
      success: false,
      message: 'Authentication service error.'
    })
  }
}

module.exports = { protect }
