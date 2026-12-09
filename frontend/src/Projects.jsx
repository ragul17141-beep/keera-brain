
import { useEffect, useState } from 'react'
import API from './api'
import { Plus, FolderOpen, Loader2, X, Pencil, Trash2 } from 'lucide-react'

function Projects() {
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const emptyForm = {
    name: '',
    code: '',
    category: 'software',
    description: '',
    status: 'active'
  }

  const [formData, setFormData] = useState(emptyForm)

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

  useEffect(() => {
    fetchProjects()
  }, [])

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    })
  }

  const handleCreate = () => {
    setEditingId(null)
    setFormData(emptyForm)
    setError('')
    setSuccess('')
    setShowForm(true)
  }

  const handleEdit = (project) => {
    setEditingId(project._id)
    setFormData({
      name: project.name || '',
      code: project.code || '',
      category: project.category || 'software',
      description: project.description || '',
      status: project.status || 'active'
    })
    setError('')
    setSuccess('')
    setShowForm(true)
  }

  const handleCancel = () => {
    setShowForm(false)
    setEditingId(null)
    setFormData(emptyForm)
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    try {
      setSaving(true)

      if (editingId) {
        await API.patch(`/api/projects/${editingId}`, formData)
        setSuccess('Project updated successfully!')
      } else {
        await API.post('/api/projects', formData)
        setSuccess('Project created successfully!')
      }

      setShowForm(false)
      setEditingId(null)
      setFormData(emptyForm)
      await fetchProjects()
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to save project.')
    } finally {
      setSaving(false)
    }
  }

  // Delete Project
  const handleDelete = async (project) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${project.name}"?`
    )

    if (!confirmed) return

    setError('')
    setSuccess('')

    try {
      setDeletingId(project._id)

      await API.delete(`/api/projects/${project._id}`)

      setSuccess('Project deleted successfully!')
      await fetchProjects()
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to delete project.')
    } finally {
      setDeletingId(null)
    }
  }

  if (loading) {
    return <p className="text-gray-400 p-6">Loading projects...</p>
  }

  return (
    <div className="text-white space-y-6">

      {/* Header */}
      <div className="flex justify-between items-center mb-6 flex-wrap gap-3">
        <div>
          <h2 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-white via-violet-200 to-blue-300 bg-clip-text text-transparent">My Projects</h2>
          <p className="text-gray-400 mt-2 text-sm">Manage and organize your workspace projects</p>
        </div>

        <button
          onClick={handleCreate}
          className="bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-500 hover:to-blue-500 px-5 py-3 rounded-xl flex items-center gap-2 font-semibold shadow-lg shadow-violet-900/30 transition-all duration-300 hover:-translate-y-0.5"
        >
          <Plus size={18} /> Create Project
        </button>
      </div>

      {/* Success Message */}
      {success && (
        <div className="bg-green-500/10 border border-green-500/20 text-green-400 p-4 rounded-xl mb-5">
          {success}
        </div>
      )}

      {/* Error Message */}
      {error && !showForm && (
        <div className="bg-red-500/10 border border-red-500/20 text-red-300 p-4 rounded-xl mb-5">
          {error}
        </div>
      )}

      {/* Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-gradient-to-br from-[#1b1533] to-[#101d36] border border-violet-400/20 rounded-2xl p-6 md:p-8 mb-8 space-y-5 shadow-xl shadow-black/20"
        >
          <div className="flex justify-between items-center">
            <h3 className="text-xl font-semibold">
              {editingId ? 'Edit Project' : 'Create New Project'}
            </h3>
            <button type="button" onClick={handleCancel}>
              <X size={20} />
            </button>
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-2">Project Name</label>
            <input
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Enter project name"
              required
              className="w-full bg-[#080b16] border border-white/10 rounded-xl p-3 outline-none focus:border-violet-500"
            />
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-2">Project Code</label>
            <input
              name="code"
              value={formData.code}
              onChange={handleChange}
              placeholder="e.g. KBR-NEW-001"
              required
              className="w-full bg-[#080b16] border border-white/10 rounded-xl p-3 outline-none focus:border-violet-500"
            />
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-2">Category</label>
            <select
              name="category"
              value={formData.category}
              onChange={handleChange}
              className="w-full bg-[#080b16] border border-white/10 rounded-xl p-3 outline-none focus:border-violet-500"
            >
              <option value="software">Software</option>
              <option value="AI">AI</option>
              <option value="IoT">IoT</option>
              <option value="electronics">Electronics</option>
            </select>
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-2">Status</label>
            <select
              name="status"
              value={formData.status}
              onChange={handleChange}
              className="w-full bg-[#080b16] border border-white/10 rounded-xl p-3 outline-none focus:border-violet-500"
            >
              <option value="active">Active</option>
              <option value="completed">Completed</option>
              <option value="archived">Archived</option>
            </select>
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-2">Description</label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Describe your project..."
              rows={4}
              className="w-full bg-[#080b16] border border-white/10 rounded-xl p-3 outline-none focus:border-violet-500 resize-none"
            />
          </div>

          {error && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-300 p-3 rounded-xl text-sm">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="bg-violet-600 hover:bg-violet-500 disabled:opacity-60 px-5 py-3 rounded-xl font-semibold flex items-center justify-center gap-2"
          >
            {saving ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                Saving...
              </>
            ) : editingId ? (
              'Update Project'
            ) : (
              'Save Project'
            )}
          </button>
        </form>
      )}

      {/* Project List */}
      {projects.length === 0 ? (
        <div className="bg-gradient-to-br from-[#1b1533] to-[#101d36] border border-violet-400/20 rounded-2xl p-10 text-center shadow-xl shadow-black/20">
          <FolderOpen className="mx-auto text-gray-500 mb-3" size={35} />
          <p className="text-gray-300">No projects found.</p>
          <p className="text-gray-500 text-sm mt-2">Create your first project to get started.</p>
        </div>
      ) : (
        projects.map((project) => (
          <div
            key={project._id}
            className="group relative overflow-hidden bg-gradient-to-br from-[#1b1533] via-[#15152e] to-[#101d36] border border-violet-400/15 rounded-2xl p-5 md:p-6 shadow-lg shadow-black/20 transition-all duration-300 hover:-translate-y-1 hover:border-blue-400/40 hover:shadow-xl hover:shadow-violet-900/20"
          >
            <div className="flex justify-between items-start gap-3 flex-wrap">
              <div>
                <h3 className="text-lg md:text-xl font-semibold text-white tracking-tight break-words">{project.name}</h3>
                <p className="text-violet-300/70 text-xs mt-2 font-medium tracking-wide">PROJECT CODE · {project.code}</p>
              </div>

              <div className="flex items-center gap-3">
                <span className="px-3 py-1.5 rounded-full text-xs font-semibold capitalize bg-violet-500/10 text-violet-300 border border-violet-400/20">
                  {project.status}
                </span>

                <button
                  onClick={() => handleEdit(project)}
                  className="p-2 rounded-lg border border-white/10 hover:bg-white/5 text-gray-300"
                  title="Edit project"
                >
                  <Pencil size={17} />
                </button>

                {/* Delete Button */}
                <button
                  onClick={() => handleDelete(project)}
                  disabled={deletingId === project._id}
                  className="p-2 rounded-lg border border-red-500/20 hover:bg-red-500/10 text-red-400 disabled:opacity-50"
                  title="Delete project"
                >
                  {deletingId === project._id ? (
                    <Loader2 size={17} className="animate-spin" />
                  ) : (
                    <Trash2 size={17} />
                  )}
                </button>
              </div>
            </div>

            <div className="flex gap-3 mt-4 flex-wrap">
              <span className="text-sm text-gray-400">Category: {project.category}</span>
            </div>

            {project.description && (
              <p className="text-gray-400 mt-3 text-sm">{project.description}</p>
            )}
          </div>
        ))
      )}
    </div>
  )
}

export default Projects

