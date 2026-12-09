const mongoose = require('mongoose')
const User = require('../models/User')

// Admin: list employees with search and pagination
const getEmployees = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1)
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10))
    const search = String(req.query.search || '').trim()

    const filter = { role: 'employee' }

    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      filter.$or = [
        { name: { $regex: escaped, $options: 'i' } },
        { email: { $regex: escaped, $options: 'i' } }
      ]
    }

    const [records, total] = await Promise.all([
      User.find(filter)
        .select('name email role isActive createdAt')
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      User.countDocuments(filter)
    ])

    const employees = records.map(user => ({
      ...user,
      isActive: user.isActive !== false
    }))

    return res.status(200).json({
      success: true,
      employees,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      }
    })
  } catch (error) {
    console.error('Get employees error:', error.message)
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve employees'
    })
  }
}

// Admin: activate or deactivate an employee
const updateEmployeeStatus = async (req, res) => {
  try {
    const { id } = req.params
    const { isActive } = req.body

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid employee ID'
      })
    }

    if (typeof isActive !== 'boolean') {
      return res.status(400).json({
        success: false,
        message: 'isActive must be true or false'
      })
    }

    const employee = await User.findOneAndUpdate(
      { _id: id, role: 'employee' },
      { $set: { isActive } },
      { new: true, runValidators: true }
    ).select('name email role isActive')

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found'
      })
    }

    return res.status(200).json({
      success: true,
      message: isActive
        ? 'Employee activated successfully'
        : 'Employee deactivated successfully',
      employee
    })
  } catch (error) {
    console.error('Update employee status error:', error.message)
    return res.status(500).json({
      success: false,
      message: 'Failed to update employee status'
    })
  }
}

module.exports = { getEmployees, updateEmployeeStatus }
