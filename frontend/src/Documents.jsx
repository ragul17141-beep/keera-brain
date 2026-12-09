import { useEffect, useState } from 'react'
import api from './api'

function Documents({ user }) {
  const [projectId, setProjectId] = useState('')
  const [file, setFile] = useState(null)
  const [title, setTitle] = useState('')
  const [documents, setDocuments] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [projects, setProjects] = useState([])

  useEffect(() => {
    const loadProjects = async () => {
      try {
        const response = await api.get('/api/projects')
        setProjects(response.data.projects || [])
      } catch (error) {
        setMessage(error.response?.data?.message || 'Failed to load projects')
      }
    }

    loadProjects()
  }, [])

  const fetchDocuments = async () => {
    if (!projectId.trim()) {
      setMessage('Please enter a Project ID')
      return
    }

    try {
      const response = await api.get(
        `/api/documents/project/${projectId.trim()}`
      )
      setDocuments(response.data.documents || [])
      setMessage('Documents loaded successfully')
    } catch (error) {
      setMessage(error.response?.data?.message || 'Failed to load documents')
    }
  }

  const handleUpload = async (e) => {
    e.preventDefault()

    if (!file || !projectId) {
      setMessage('Please select a PDF and a project.')
      return
    }

    const formData = new FormData()
    formData.append('file', file)
    formData.append('projectId', projectId)
    formData.append('title', title.trim() || file.name)

    try {
      setLoading(true)
      setUploadProgress(0)
      setMessage('Uploading PDF...')

      const response = await api.post('/api/documents/upload', formData, {
        onUploadProgress: (event) => {
          if (event.total) {
            const percent = Math.round(
              (event.loaded * 100) / event.total
            )
            setUploadProgress(Math.min(percent, 100))

            if (percent >= 100) {
              setMessage('Upload complete. Processing PDF with AI...')
            }
          }
        }
      })

      setMessage(response.data.message || 'Document uploaded successfully!')
      setFile(null)
      setTitle('')

      await fetchDocuments()
    } catch (error) {
      setMessage(
        error.response?.data?.message ||
        error.message ||
        'Upload failed'
      )
    } finally {
      setLoading(false)
      setUploadProgress(0)
    }
  }

  const handleDelete = async (doc) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${doc.title}"? This action cannot be undone.`
    )

    if (!confirmed) return

    try {
      setMessage('Deleting document...')

      const response = await api.delete(
        `/api/documents/${doc._id}`
      )

      setDocuments((previous) =>
        previous.filter((item) => item._id !== doc._id)
      )

      setMessage(response.data.message || 'Document deleted successfully.')
    } catch (error) {
      setMessage(
        error.response?.data?.message || 'Failed to delete document.'
      )
    }
  }

  const getStatusStyle = (status) => {
    const styles = {
      INDEXED: 'border-emerald-400/20 bg-emerald-500/10 text-emerald-300',
      FAILED: 'border-red-400/20 bg-red-500/10 text-red-300',
      PARSING: 'border-amber-400/20 bg-amber-500/10 text-amber-300',
      CHUNKING: 'border-amber-400/20 bg-amber-500/10 text-amber-300',
      EMBEDDING: 'border-blue-400/20 bg-blue-500/10 text-blue-300',
      UPLOADED: 'border-gray-400/20 bg-gray-500/10 text-gray-300',
      RETIRED: 'border-gray-400/20 bg-gray-500/10 text-gray-400'
    }

    return styles[status?.toUpperCase()] ||
      'border-gray-400/20 bg-gray-500/10 text-gray-300'
  }

  const getStatusDescription = (status) => {
    const descriptions = {
      INDEXED: 'Ready for AI search',
      FAILED: 'Document processing failed',
      PARSING: 'Extracting PDF text...',
      CHUNKING: 'Preparing document content...',
      EMBEDDING: 'Creating AI embeddings...',
      UPLOADED: 'Waiting for processing',
      RETIRED: 'Document archived'
    }

    return descriptions[status?.toUpperCase()] || 'Status unavailable'
  }

  const filteredDocuments = documents.filter((doc) => {
    const term = searchTerm.trim().toLowerCase()

    const matchesSearch =
      !term ||
      doc.title?.toLowerCase().includes(term) ||
      doc.fileName?.toLowerCase().includes(term)

    const matchesStatus =
      statusFilter === 'ALL' ||
      doc.status?.toUpperCase() === statusFilter

    return matchesSearch && matchesStatus
  })

  const formatFileSize = (bytes) => {
    if (!bytes || bytes <= 0) return 'Not available'
    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`
    }
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
  }

  const formatUploadDate = (date) => {
    if (!date) return 'Not available'

    return new Date(date).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    })
  }

  return (
    <div className="text-white space-y-6">
      <div>
        <p className="text-sm text-violet-300 font-medium mb-2">
          Workspace / Documents
        </p>
        <h2 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-white via-violet-200 to-blue-300 bg-clip-text text-transparent">
          Document Management
        </h2>
        <p className="text-sm text-gray-400 mt-2">
          Upload, access and manage your project documents
        </p>
      </div>

      <div className="rounded-2xl border border-violet-400/20 bg-gradient-to-br from-[#20183a] to-[#111027] p-5 shadow-lg shadow-violet-950/20">
        <h3 className="text-lg font-semibold mb-1">Find Project Documents</h3>
        <p className="text-sm text-gray-400 mb-4">
          Select a project to view its uploaded documents
        </p>

        <div className="flex flex-col sm:flex-row gap-3">
          <select
            value={projectId}
            onChange={(e) => {
              setProjectId(e.target.value)
              setDocuments([])
              setMessage('')
            }}
            className="min-w-0 flex-1 rounded-xl border border-violet-300/20 bg-[#090716]/70 px-4 py-3 text-white outline-none focus:border-violet-400"
          >
            <option value="">Select a project</option>
            {projects.map((project) => (
              <option key={project._id} value={project._id}>
                {project.name} ({project.code})
              </option>
            ))}
          </select>

          <button
            onClick={fetchDocuments}
            className="rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-6 py-3 font-semibold text-white shadow-lg shadow-violet-900/30 transition hover:brightness-110"
          >
            Load Documents
          </button>
        </div>
      </div>

      {user?.role !== 'employee' && (
        <form
          onSubmit={handleUpload}
          className="rounded-2xl border border-blue-400/20 bg-gradient-to-br from-[#171b36] to-[#111027] p-5 shadow-lg shadow-blue-950/20 space-y-4"
        >
          <div>
            <h3 className="text-lg font-semibold">Upload PDF Document</h3>
            <p className="text-sm text-gray-400 mt-1">
              Add a PDF file to your selected project
            </p>
          </div>

          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Document title (optional)"
            className="w-full rounded-xl border border-blue-300/20 bg-[#090716]/70 px-4 py-3 text-white placeholder:text-gray-500 outline-none focus:border-blue-400"
          />

          <div className="rounded-xl border border-dashed border-violet-300/30 bg-[#090716]/40 p-4">
            <label className="block text-sm font-medium text-gray-300 mb-3">
              Select PDF file
            </label>
            <input
              type="file"
              accept=".pdf,application/pdf"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="block w-full text-sm text-gray-400 file:mr-4 file:rounded-lg file:border-0 file:bg-violet-600 file:px-4 file:py-2 file:font-medium file:text-white hover:file:bg-violet-500"
            />

            {file && (
              <p className="mt-3 text-sm text-blue-300 break-all">
                Selected: {file.name}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-6 py-3 font-semibold text-white shadow-lg shadow-blue-950/30 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? 'Uploading...' : 'Upload Document'}
          </button>

          {loading && (
            <div className="space-y-2">
              <div className="flex justify-between text-xs text-gray-300">
                <span>
                  {uploadProgress >= 100
                    ? 'Processing PDF with AI...'
                    : 'Uploading PDF...'}
                </span>
                <span>{uploadProgress}%</span>
              </div>

              <div className="h-2 w-full overflow-hidden rounded-full bg-gray-700">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-blue-500 to-violet-500 transition-all duration-300"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>

              {uploadProgress >= 100 && (
                <p className="text-xs text-blue-300">
                  Extracting text, creating chunks and generating AI embeddings.
                  Please wait...
                </p>
              )}
            </div>
          )}
        </form>
      )}

      {message && (
        <div className="rounded-xl border border-violet-400/20 bg-violet-500/10 px-4 py-3 text-sm text-violet-200 break-words">
          {message}
        </div>
      )}

      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-xl font-semibold">Uploaded Documents</h3>
            <p className="text-sm text-gray-400 mt-1">
              Documents available for this project
            </p>
          </div>

          <span className="rounded-full border border-violet-400/20 bg-violet-500/10 px-4 py-2 text-sm font-medium text-violet-200">
            {documents.length} Documents
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by document title or filename..."
            className="w-full rounded-xl border border-violet-300/20 bg-[#090716]/70 px-4 py-3 text-white placeholder:text-gray-500 outline-none focus:border-violet-400"
          />

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full rounded-xl border border-violet-300/20 bg-[#090716]/70 px-4 py-3 text-white outline-none focus:border-violet-400"
          >
            <option value="ALL">All statuses</option>
            <option value="INDEXED">Indexed</option>
            <option value="PARSING">Parsing</option>
            <option value="CHUNKING">Chunking</option>
            <option value="EMBEDDING">Embedding</option>
            <option value="UPLOADED">Uploaded</option>
            <option value="FAILED">Failed</option>
            <option value="RETIRED">Retired</option>
          </select>
        </div>

        {documents.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-violet-300/20 bg-[#151127]/70 px-5 py-12 text-center">
            <div className="text-4xl mb-3">??</div>
            <h4 className="font-semibold text-gray-200">No documents found</h4>
            <p className="text-sm text-gray-500 mt-2">
              Select a project and load documents to see them here
            </p>
          </div>
        ) : filteredDocuments.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-violet-300/20 bg-[#151127]/70 px-5 py-10 text-center">
            <h4 className="font-semibold text-gray-200">No matching documents</h4>
            <p className="text-sm text-gray-500 mt-2">
              Try another search term or status filter.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredDocuments.map((doc) => (
              <div
                key={doc._id}
                className="rounded-2xl border border-violet-400/15 bg-gradient-to-br from-[#1b1630] to-[#111027] p-5 transition duration-200 hover:-translate-y-1 hover:border-violet-400/40 hover:shadow-xl hover:shadow-violet-950/20"
              >
                <div className="flex items-start gap-3">
                  <div className="rounded-xl border border-violet-400/20 bg-violet-500/10 p-3 text-2xl">
                    ??
                  </div>

                  <div className="min-w-0 flex-1">
                    <h4 className="font-semibold text-white break-words">
                      {doc.title}
                    </h4>
                    <p className="mt-1 text-xs text-gray-500 break-all">
                      {doc.fileName}
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm">
                  <span className="text-gray-400">
                    Type: <span className="text-gray-200">{doc.fileType}</span>
                  </span>

                  <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${getStatusStyle(doc.status)}`}>
                    {doc.status}
                  </span>
                </div>

                <p className="mt-2 text-xs text-gray-400">
                  {getStatusDescription(doc.status)}
                </p>

                <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-violet-400/10 bg-[#090716]/40 p-3">
                  <div>
                    <p className="text-xs text-gray-500">Upload date</p>
                    <p className="mt-1 text-sm text-gray-200">
                      {formatUploadDate(doc.createdAt)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-500">File size</p>
                    <p className="mt-1 text-sm text-gray-200">
                      {formatFileSize(doc.fileSize)}
                    </p>
                  </div>

                  <div className="col-span-2">
                    <p className="text-xs text-gray-500">Uploaded by</p>
                    <p className="mt-1 text-sm text-gray-200 break-all">
                      {doc.uploadedBy?.name || doc.uploadedBy?.email || 'Not available'}
                    </p>
                  </div>
                </div>

                {user?.role === 'admin' && (
                  <button
                    onClick={() => handleDelete(doc)}
                    className="mt-5 rounded-lg border border-red-400/20 bg-red-500/10 px-4 py-2 text-sm font-medium text-red-300 transition hover:bg-red-500/20"
                  >
                    Delete Document
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
export default Documents






