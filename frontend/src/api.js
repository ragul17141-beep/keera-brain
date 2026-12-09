
import axios from 'axios'

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000'
})

// Attach JWT token automatically
API.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  // Let Axios set the correct Content-Type for FormData
  if (config.data instanceof FormData) {
    delete config.headers['Content-Type']
  }

  return config
})

// Check backend connection
export const checkBackend = () => API.get('/')

// Login user
export const loginUser = (email, password) => {
  return API.post('/api/auth/login', { email, password })
}

// Token functions
export const saveToken = (token) => {
  localStorage.setItem('token', token)
}

export const getToken = () => {
  return localStorage.getItem('token')
}

export const removeToken = () => {
  localStorage.removeItem('token')
}

// Send message to AI chat
export const sendChatMessage = (projectId, message, conversationId = null) => {
  return API.post('/api/chat/message', {
    projectId,
    message,
    conversationId
  })
}

// Get all conversations for a project
export const getConversations = (projectId) => {
  return API.get(`/api/chat/conversations/${projectId}`)
}

// Get one conversation with messages
export const getConversationById = (conversationId) => {
  return API.get(`/api/chat/conversation/${conversationId}`)
}

// Search project documents
export const searchDocuments = (projectId, query) => {
  return API.post('/api/documents/search', {
    projectId,
    query
  })
}
// Submit AI answer feedback
export const submitFeedback = (conversationId, rating, comment = '') => {
  return API.post('/api/feedback', {
    conversationId,
    rating,
    comment
  })
}
export default API
export const getDashboardStats = () => API.get('/api/dashboard')

// Get five most recently uploaded documents
export const getRecentDocuments = () => {
  return API.get('/api/documents/recent')
}


