import { useEffect, useState } from 'react'
import API from './api'

const panel = 'bg-[#15120f] border border-[#efe8da]/10 rounded-xl'
const field = 'w-full px-4 py-3 rounded-lg bg-[#0e0c0a] border border-[#efe8da]/10 text-[#efe8da] focus:outline-none focus:border-[#c9a15a]/70'
const primary = 'px-4 py-2 rounded-lg bg-[#c9a15a] text-[#14100b] font-semibold hover:bg-[#d8b370]'
const muted = 'text-[#9a9283]'

export default function EmployeeManagement() {
  const [employees, setEmployees] = useState([])
  const [projects, setProjects] = useState([])
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 })
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [activeSearch, setActiveSearch] = useState('')
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [assignments, setAssignments] = useState({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const loadEmployees = async (nextPage = page, query = activeSearch) => {
    try {
      setLoading(true)
      setError('')
      const response = await API.get('/api/users/employees', {
        params: { page: nextPage, limit: 10, search: query }
      })
      setEmployees(response.data.employees || [])
      setPagination(response.data.pagination || { page: nextPage, totalPages: 1, total: 0 })
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load employees.')
    } finally {
      setLoading(false)
    }
  }

  const loadProjects = async () => {
    try {
      const response = await API.get('/api/projects')
      const list = response.data.projects || []
      setProjects(list)

      const initial = {}
      list.forEach(project => {
        initial[project._id] = (project.assignedUsers || []).map(
          employee => String(employee?._id || employee)
        )
      })
      setAssignments(initial)
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load projects.')
    }
  }

  useEffect(() => {
    loadEmployees(1, '')
    loadProjects()
  }, [])

  const handleSearch = () => {
    setPage(1)
    setActiveSearch(search.trim())
    loadEmployees(1, search.trim())
  }

  const addEmployee = async event => {
    event.preventDefault()
    try {
      setSaving(true)
      setError('')
      setMessage('')
      const response = await API.post('/api/auth/register', form)
      setMessage(response.data.message || 'Employee created successfully.')
      setForm({ name: '', email: '', password: '' })
      setPage(1)
      setActiveSearch('')
      setSearch('')
      await loadEmployees(1, '')
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create employee.')
    } finally {
      setSaving(false)
    }
  }

  const toggleStatus = async employee => {
    try {
      setError('')
      setMessage('')
      await API.patch(`/api/users/employees/${employee._id}/status`, {
        isActive: employee.isActive === false
      })
      setMessage(`Employee ${employee.isActive === false ? 'activated' : 'deactivated'} successfully.`)
      await loadEmployees()
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update employee status.')
    }
  }

  const toggleAssignment = (projectId, employeeId) => {
    setAssignments(current => {
      const selected = current[projectId] || []
      const updated = selected.includes(employeeId)
        ? selected.filter(id => id !== employeeId)
        : [...selected, employeeId]
      return { ...current, [projectId]: updated }
    })
  }

  const saveAssignment = async projectId => {
    try {
      setSaving(true)
      setError('')
      setMessage('')
      await API.patch(`/api/projects/${projectId}/assign`, {
        employeeIds: assignments[projectId] || []
      })
      setMessage('Project assignments saved successfully.')
      await loadProjects()
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save project assignments.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="kb-rise space-y-8">
      <div>
        <p className="text-[12px] uppercase tracking-[0.22em] text-[#9a9283]">Administration</p>
        <h2 className="kb-serif text-3xl font-light mt-2">Employee Management</h2>
        <p className={`${muted} mt-2`}>Create employee accounts, manage access and assign projects.</p>
      </div>

      {message && <div className="rounded-lg border border-[#8aa17a]/30 bg-[#8aa17a]/10 p-3 text-[#b8d0a5]">{message}</div>}
      {error && <div className="rounded-lg border border-[#c8734f]/30 bg-[#c8734f]/10 p-3 text-[#e6a18a]">{error}</div>}

      <section className={`${panel} p-5 md:p-7`}>
        <h3 className="kb-serif text-2xl font-light mb-5">Add employee</h3>
        <form onSubmit={addEmployee} className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <input className={field} placeholder="Full name" value={form.name}
            onChange={e => setForm({ ...form, name: e.target.value })} required />
          <input className={field} type="email" placeholder="Email address" value={form.email}
            onChange={e => setForm({ ...form, email: e.target.value })} required />
          <input className={field} type="password" minLength={8} placeholder="Temporary password (8+ characters)" value={form.password}
            onChange={e => setForm({ ...form, password: e.target.value })} required />
          <div className="md:col-span-3">
            <button className={primary} disabled={saving}>{saving ? 'Please wait...' : 'Create employee'}</button>
          </div>
        </form>
        <p className={`${muted} text-xs mt-3`}>New accounts are created with the Employee role.</p>
      </section>

      <section className={`${panel} p-5 md:p-7`}>
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-5">
          <div>
            <h3 className="kb-serif text-2xl font-light">Employees</h3>
            <p className={`${muted} text-sm mt-1`}>{pagination.total || 0} employee accounts</p>
          </div>
          <div className="flex gap-2">
            <input className={field} placeholder="Search name or email" value={search}
              onChange={e => setSearch(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSearch()} />
            <button className={primary} onClick={handleSearch}>Search</button>
          </div>
        </div>

        {loading ? <p className={muted}>Loading employees...</p> : employees.length === 0 ? (
          <p className={muted}>No employees found.</p>
        ) : (
          <div className="space-y-3">
            {employees.map(employee => (
              <div key={employee._id} className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 border-b border-[#efe8da]/10 py-4">
                <div className="min-w-0">
                  <p className="font-medium break-words">{employee.name}</p>
                  <p className={`${muted} text-sm break-all`}>{employee.email}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`text-xs ${employee.isActive === false ? 'text-[#c8734f]' : 'text-[#8aa17a]'}`}>
                    {employee.isActive === false ? 'Inactive' : 'Active'}
                  </span>
                  <button className="px-3 py-2 rounded-lg border border-[#efe8da]/15 text-sm hover:bg-[#efe8da]/5"
                    onClick={() => toggleStatus(employee)}>
                    {employee.isActive === false ? 'Activate' : 'Deactivate'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="flex items-center justify-between mt-5">
          <button className="px-3 py-2 rounded-lg border border-[#efe8da]/15 disabled:opacity-40"
            disabled={page <= 1 || loading}
            onClick={() => { const next = page - 1; setPage(next); loadEmployees(next) }}>
            Previous
          </button>
          <span className={`${muted} text-sm`}>Page {pagination.page || page} of {pagination.totalPages || 1}</span>
          <button className="px-3 py-2 rounded-lg border border-[#efe8da]/15 disabled:opacity-40"
            disabled={page >= (pagination.totalPages || 1) || loading}
            onClick={() => { const next = page + 1; setPage(next); loadEmployees(next) }}>
            Next
          </button>
        </div>
      </section>

      <section className={`${panel} p-5 md:p-7`}>
        <h3 className="kb-serif text-2xl font-light mb-2">Project assignments</h3>
        <p className={`${muted} text-sm mb-5`}>Choose which employees can access each project.</p>

        {projects.length === 0 ? <p className={muted}>No projects available.</p> : (
          <div className="space-y-6">
            {projects.map(project => (
              <div key={project._id} className="border-b border-[#efe8da]/10 pb-5">
                <div className="mb-3">
                  <p className="font-medium">{project.name}</p>
                  <p className={`${muted} text-xs`}>{project.code}</p>
                </div>
                {employees.length === 0 ? (
                  <p className={`${muted} text-sm`}>Load employees to manage assignments.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {employees.map(employee => (
                      <label key={employee._id} className="flex items-center gap-2 text-sm p-2 rounded-lg bg-[#0e0c0a]">
                        <input type="checkbox"
                          checked={(assignments[project._id] || []).includes(employee._id)}
                          onChange={() => toggleAssignment(project._id, employee._id)} />
                        <span className="truncate">{employee.name}</span>
                        {employee.isActive === false && <span className="text-[#c8734f] text-xs">(Inactive)</span>}
                      </label>
                    ))}
                  </div>
                )}
                <button className={`${primary} mt-4`} disabled={saving}
                  onClick={() => saveAssignment(project._id)}>
                  Save assignments
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
