
const Chunk = require('../models/Chunk')

const searchSimilarChunks = async (queryEmbedding, projectId, limit = 5) => {
  if (!Array.isArray(queryEmbedding) || queryEmbedding.length !== 3072) {
    throw new Error('Query embedding must contain 3072 dimensions')
  }

  if (!projectId) {
    throw new Error('Project ID is required')
  }

  const results = await Chunk.aggregate([
    {
      $vectorSearch: {
        index: 'chunks_vector_index',
        path: 'embedding',
        queryVector: queryEmbedding,
        numCandidates: 100,
        limit: limit * 3,
        filter: {
          project: projectId
        }
      }
    },
    {
      $project: {
        content: 1,
        document: 1,
        project: 1,
        chunkIndex: 1,
        score: {
          $meta: 'vectorSearchScore'
        }
      }
    }
  ])

  // Remove exact duplicate content
  const seen = new Set()

  const uniqueResults = results.filter(result => {
    const content = (result.content || '').trim().toLowerCase()

    if (!content || seen.has(content)) {
      return false
    }

    seen.add(content)
    return true
  })
// Keep only relevant search results
const relevantResults = uniqueResults.filter(
  result => result.score >= 0.75
)

console.log(
  'Relevant search results:',
  relevantResults.length
)

return relevantResults.slice(0, limit)
}

module.exports = searchSimilarChunks

