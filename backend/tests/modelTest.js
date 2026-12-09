
const User = require('../models/User')
const Project = require('../models/Project')
const Document = require('../models/Document')
const Chunk = require('../models/Chunk')
const Conversation = require('../models/Conversation')
const Feedback = require('../models/Feedback')
const AuditLog = require('../models/AuditLog')
const UnansweredQuestion = require('../models/UnansweredQuestion')
const Source = require('../models/Source')

console.log('All KeeraBrain models loaded successfully!')

console.log([
  User,
  Project,
  Document,
  Chunk,
  Conversation,
  Feedback,
  AuditLog,
  UnansweredQuestion,
  Source
].length + ' models registered.')
