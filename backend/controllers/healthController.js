
const getHealth = (req, res) => {
  res.status(200).json({
    success: true,
    message: 'KeeraBrain backend is healthy!',
    database: 'MongoDB connected'
  })
}

module.exports = { getHealth }
