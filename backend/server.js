
const express = require('express')
const cors = require('cors')
const mongoose = require('mongoose')
const helmet = require('helmet')
const { rateLimit } = require('express-rate-limit')
require('dotenv').config()

const healthRoutes = require('./routes/healthRoutes')
const authRoutes = require('./routes/authRoutes')
const projectRoutes = require('./routes/projectRoutes')
const documentRoutes = require('./routes/documentRoutes')
const chatRoutes = require('./routes/chatRoutes')
const feedbackRoutes = require('./routes/feedbackRoutes')
const analyticsRoutes = require('./routes/analyticsRoutes')
const dashboardRoutes = require('./routes/dashboardRoutes')
const userRoutes = require('./routes/userRoutes')

const app = express()

// Trust Render's reverse proxy
app.set('trust proxy', 1)

app.use(helmet())

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 200,
  standardHeaders: 'draft-8',
  legacyHeaders: false
})

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false
})

const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:4173',
  'https://keera-brain.vercel.app',
  process.env.FRONTEND_URL
].filter(Boolean)

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin) || /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin)) {
      callback(null, true)
    } else {
      callback(new Error('Not allowed by CORS'))
    }
  }
}))
app.use('/api', apiLimiter)
app.use('/api/auth/login', authLimiter)
app.use('/api/auth/register', authLimiter)
app.use(express.json({ limit: '1mb' }))

app.get('/', (req, res) => {
  res.send('Welcome to KeeraBrain API!')
})

app.use('/api/health', healthRoutes)
app.use('/api/auth', authRoutes)
app.use('/api/users', userRoutes)
app.use('/api/projects', projectRoutes)
app.use('/api/documents', documentRoutes)
app.use('/api/chat', chatRoutes)
app.use('/api/feedback', feedbackRoutes)
app.use('/api/analytics', analyticsRoutes)
app.use('/api/dashboard', dashboardRoutes)

// Centralized error-handling middleware
app.use((err, req, res, next) => {
  if (res.headersSent) {
    return next(err)
  }

  console.error('API Error:', err.message)

  if (err.message === 'Not allowed by CORS') {
    return res.status(403).json({
      success: false,
      message: 'Origin not allowed'
    })
  }

  if (err.type === 'entity.too.large') {
    return res.status(413).json({
      success: false,
      message: 'Request body is too large'
    })
  }

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      message: 'Invalid JSON request body'
    })
  }

  const statusCode = err.statusCode || err.status || 500

  return res.status(statusCode >= 400 && statusCode < 600 ? statusCode : 500).json({
    success: false,
    message: statusCode >= 500
      ? 'Internal server error'
      : 'Request failed'
  })
})
const PORT = process.env.PORT || 5000

mongoose.connect(process.env.MONGODB_URI)
  .then(() => {
    console.log('MongoDB connected successfully!')

    app.listen(PORT, () => {
      console.log(`KeeraBrain server running on port ${PORT}`)
    })
  })
  .catch((error) => {
    console.error('MongoDB connection failed:', error.message)
  })






