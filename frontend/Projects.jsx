import React, { useEffect, useState } from 'react'
import API from './api'

function Projects() {
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchProjects = async () => {
      try {
        const response = await API.get('/api/projects')
        setProjects(response.data.projects || [])
      } catch (error) {
        console.error('Failed to fetch projects:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchProjects()
  }, [])

  if (loading) return <p>Loading projects...</p>

  return (
    <div style={{ padding: '20px' }}>
      <h2>My Projects</h2>

      {projects.length === 0 ? (
        <p>No projects found.</p>
      ) : (
        projects.map((project) => (
          <div
            key={project._id}
            style={{
              border: '1px solid #ddd',
              padding: '15px',
              marginBottom: '12px',
              borderRadius: '8px'
            }}
          >
            <h3>{project.name}</h3>
            <p>Code: {project.code}</p>
            <p>Category: {project.category}</p>
            <p>Status: {project.status}</p>
          </div>
        ))
      )}
    </div>
  )
}

export default Projects