
const User = require('../models/User')
const Project = require('../models/Project')
const Document = require('../models/Document')
const Conversation = require('../models/Conversation')
const Feedback = require('../models/Feedback')

// Get project analytics (Admin only)
const getAnalytics = async (req, res) => {
  try {
    const [
      totalUsers,
      totalProjects,
      totalDocuments,
      totalConversations,
      totalFeedback,
      averageRating,
      ratingResults,
      recentFeedback,
      dailyActivity,
      dailyRegistrations,
      usersByRole,
      dailyProjects,
      dailyDocuments,
      dailyFeedback
    ] = await Promise.all([
      User.countDocuments(),
      Project.countDocuments(),
      Document.countDocuments(),
      Conversation.countDocuments(),
      Feedback.countDocuments(),

      Feedback.aggregate([
        {
          $group: {
            _id: null,
            averageRating: { $avg: '$rating' }
          }
        }
      ]),

      Feedback.aggregate([
        {
          $group: {
            _id: '$rating',
            count: { $sum: 1 }
          }
        },
        { $sort: { _id: 1 } }
      ]),

      Feedback.find()
        .populate('user', 'name')
        .populate('conversation', 'title')
        .sort({ createdAt: -1 })
        .limit(5)
        .select('rating comment createdAt user conversation'),

      Conversation.aggregate([
        {
          $match: {
            createdAt: {
              $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
            }
          }
        },
        {
          $group: {
            _id: {
              $dateToString: {
                format: '%Y-%m-%d',
                date: '$createdAt'
              }
            },
            conversations: { $sum: 1 }
          }
        },
        { $sort: { _id: 1 } }
      ]),

      User.aggregate([
        {
          $match: {
            createdAt: {
              $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
            }
          }
        },
        {
          $group: {
            _id: {
              $dateToString: {
                format: '%Y-%m-%d',
                date: '$createdAt'
              }
            },
            registrations: { $sum: 1 }
          }
        },
        { $sort: { _id: 1 } }
      ]),

      User.aggregate([
        {
          $group: {
            _id: '$role',
            count: { $sum: 1 }
          }
        },
        { $sort: { _id: 1 } }
      ]),

      Project.aggregate([
        {
          $match: {
            createdAt: {
              $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
            }
          }
        },
        {
          $group: {
            _id: {
              $dateToString: {
                format: '%Y-%m-%d',
                date: '$createdAt'
              }
            },
            projects: { $sum: 1 }
          }
        },
        { $sort: { _id: 1 } }
      ]),

      Document.aggregate([
        {
          $match: {
            createdAt: {
              $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
            }
          }
        },
        {
          $group: {
            _id: {
              $dateToString: {
                format: '%Y-%m-%d',
                date: '$createdAt'
              }
            },
            documents: { $sum: 1 }
          }
        },
        { $sort: { _id: 1 } }
      ]),

      // Daily feedback submissions (last 7 days)
      Feedback.aggregate([
        {
          $match: {
            createdAt: {
              $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
            }
          }
        },
        {
          $group: {
            _id: {
              $dateToString: {
                format: '%Y-%m-%d',
                date: '$createdAt'
              }
            },
            feedbackCount: { $sum: 1 }
          }
        },
        { $sort: { _id: 1 } }
      ])
    ])

    const ratingDistribution = {
      1: 0,
      2: 0,
      3: 0,
      4: 0,
      5: 0
    }

    ratingResults.forEach((item) => {
      ratingDistribution[item._id] = item.count
    })

    return res.status(200).json({
      success: true,
      analytics: {
        totalUsers,
        totalProjects,
        totalDocuments,
        totalConversations,
        totalFeedback,
        averageRating: averageRating.length
          ? Number(averageRating[0].averageRating.toFixed(2))
          : 0,
        ratingDistribution,
        recentFeedback,
        dailyActivity,
        dailyRegistrations,
        usersByRole,
        dailyProjects,
        dailyDocuments,
        dailyFeedback
      }
    })
  } catch (error) {
    console.error('Analytics error:', error)

    return res.status(500).json({
      success: false,
      message: 'Failed to fetch analytics'
    })
  }
}

module.exports = { getAnalytics }
