import { useEffect, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import {
  checkBackend,
  loginUser,
  searchDocuments,
  submitFeedback,
  saveToken,
  getToken,
  removeToken,
  sendChatMessage,
  getDashboardStats,
  getRecentDocuments,
  getConversations,
  getConversationById,
  default as API
} from './api'

import Documents from './Documents'
import Projects from './Projects'
import EmployeeManagement from './EmployeeManagement'

import {
  LayoutDashboard,
  MessageSquare,
  FolderOpen,
  FileText,
  Search,
  Settings,
  Bell,
  ArrowUp,
  Brain,
  Sparkles,
  Users,
  Database,
  Activity,
  Eye,
  EyeOff,
  LogOut,
  Loader2,
  FileSearch,
  History,
  Plus,
  Star
} from 'lucide-react'

/* ------------------------------------------------------------------ */
/* Design tokens: warm ink + ivory + brass                             */
/*   ink #0e0c0a   surface #15120f   raised #1b1713                    */
/*   ivory #efe8da muted #9a9283     brass #c9a15a                     */
/*   moss #8aa17a  terracotta #c8734f                                  */
/* ------------------------------------------------------------------ */
const panel = 'bg-[#15120f] border border-[#efe8da]/10 rounded-xl'

const field =
  'w-full min-w-0 px-4 py-3 rounded-lg bg-[#0e0c0a] border border-[#efe8da]/10 text-[#efe8da] placeholder:text-[#6b6458] focus:outline-none focus:border-[#c9a15a]/70 transition-colors [&>option]:bg-[#15120f]'

const btnPrimary =
  'bg-[#c9a15a] text-[#14100b] font-semibold hover:bg-[#d8b370] transition-colors'

const btnGhost =
  'border border-[#efe8da]/15 text-[#efe8da]/80 hover:bg-[#efe8da]/5 hover:text-[#efe8da] transition-colors'

const eyebrow =
  'text-[12px] font-medium uppercase tracking-[0.22em] text-[#9a9283]'

// Chart colours chosen to stay inside the warm palette but remain easy to tell apart
const chartPalette = ['#c9a15a', '#8aa17a', '#c8734f', '#8fa3b5', '#d8c9a3']
const ratingColors = { 5: '#8aa17a', 4: '#b3b06a', 3: '#c9a15a', 2: '#d98a56', 1: '#c8734f' }

const noiseImage =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)' opacity='0.6'/></svg>\")"

const suggestionCards = [
  {
    icon: FileText,
    title: 'Summarize a project',
    example: 'Give me a summary of this project and its main goals.',
    prompt: 'Give me a summary of this project and its main goals.'
  },
  {
    icon: FileSearch,
    title: 'Find a document',
    example: 'Which document describes the project requirements?',
    prompt: 'Which document describes the project requirements?'
  },
  {
    icon: Sparkles,
    title: 'Risks and lessons',
    example: 'What risks or challenges came up in this project?',
    prompt: 'What risks or challenges came up in this project?'
  }
]

const conversationTitle = conversation =>
  conversation.title && conversation.title !== 'New Conversation'
    ? conversation.title
    : 'Previous conversation'

/* ------------------------------------------------------------------ */
/* Global styles: fonts, selection, scrollbars, entrance motion        */
/* ------------------------------------------------------------------ */
function GlobalStyle() {
  return (
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,300;0,9..144,400;0,9..144,500;1,9..144,300;1,9..144,400&family=Manrope:wght@300;400;500;600;700&display=swap');
      .kb-root { font-family: 'Manrope', system-ui, -apple-system, 'Segoe UI', sans-serif; background: #0e0c0a; }
      .kb-serif { font-family: 'Fraunces', 'Iowan Old Style', 'Palatino Linotype', Georgia, serif; font-optical-sizing: auto; }
      .kb-root ::selection { background: #c9a15a; color: #0e0c0a; }
      .kb-root * { scrollbar-width: thin; scrollbar-color: #3a342b transparent; }
      html { font-size: 17px; }
      /* Re-skin for pages not yet redesigned (Projects, Documents) */
      .kb-legacy h1, .kb-legacy h2, .kb-legacy h3 { font-family: 'Fraunces', 'Iowan Old Style', 'Palatino Linotype', Georgia, serif; font-weight: 300; letter-spacing: -0.01em; }
      .kb-legacy :is(div,section,form,article,li,aside,table,thead)[class*="bg-gradient"] { background-image: none !important; background-color: #15120f !important; }
      .kb-legacy :is(div,section,form,article,li,aside,table,thead)[class*="bg-["] { background-color: #15120f !important; }
      .kb-legacy :is(div,section,form,article,li,aside)[class*="bg-gray-"] { background-color: #15120f !important; }
      .kb-legacy :is(span,div,p,a,li)[class*="bg-violet-"],
      .kb-legacy :is(span,div,p,a,li)[class*="bg-indigo-"],
      .kb-legacy :is(span,div,p,a,li)[class*="bg-blue-"],
      .kb-legacy :is(span,div,p,a,li)[class*="bg-purple-"],
      .kb-legacy :is(span,div,p,a,li)[class*="bg-sky-"],
      .kb-legacy :is(span,div,p,a,li)[class*="bg-fuchsia-"] { background-color: rgba(201,161,90,0.14) !important; background-image: none !important; }
      .kb-legacy button:is([class*="bg-violet-5"],[class*="bg-violet-6"],[class*="bg-indigo-5"],[class*="bg-indigo-6"],[class*="bg-blue-5"],[class*="bg-blue-6"],[class*="bg-purple-5"],[class*="bg-purple-6"],[class*="bg-gradient"]) { background-color: #c9a15a !important; background-image: none !important; color: #14100b !important; border-color: #c9a15a !important; box-shadow: none !important; }
      .kb-legacy button:is([class*="bg-violet-5"],[class*="bg-violet-6"],[class*="bg-indigo-5"],[class*="bg-indigo-6"],[class*="bg-blue-5"],[class*="bg-blue-6"],[class*="bg-purple-5"],[class*="bg-purple-6"],[class*="bg-gradient"]):hover { background-color: #d8b370 !important; }
      .kb-legacy :is([class*="text-violet-"],[class*="text-indigo-"],[class*="text-blue-"],[class*="text-purple-"],[class*="text-sky-"],[class*="text-fuchsia-"]):not([class*="hover:"]) { color: #d8b370 !important; }
      .kb-legacy :is([class*="border-violet-"],[class*="border-indigo-"],[class*="border-blue-"],[class*="border-purple-"]):not([class*="hover:"]) { border-color: rgba(239,232,218,0.12) !important; }
      .kb-legacy :is([class*="shadow-violet"],[class*="shadow-indigo"],[class*="shadow-blue"],[class*="shadow-purple"]) { box-shadow: none !important; }
      .kb-legacy :is(input,select,textarea):not([type="file"]):not([type="checkbox"]):not([type="radio"]) { background-color: #0e0c0a !important; border-color: rgba(239,232,218,0.1) !important; color: #efe8da !important; }
      .kb-legacy :is(input,select,textarea):focus { border-color: #c9a15a !important; outline: none !important; }
      .kb-legacy select option { background: #15120f; }
      .kb-legacy input[type="file"]::file-selector-button { background: #c9a15a !important; color: #14100b !important; border: 0 !important; border-radius: 8px; padding: 8px 14px; font-weight: 600; cursor: pointer; margin-right: 12px; }
      @keyframes kb-rise { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
      .kb-rise { animation: kb-rise .7s cubic-bezier(.2,.7,.2,1) both; }
      @media (prefers-reduced-motion: reduce) { .kb-rise { animation: none; } }
    `}</style>
  )
}

// Warm ink background with soft light and film grain
function AppBackground() {
  return (
    <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 15% 0%, rgba(201,161,90,0.08), transparent 55%), radial-gradient(ellipse at 100% 100%, rgba(200,115,79,0.06), transparent 50%), #0e0c0a'
        }}
      />
      <div
        className="absolute inset-0 opacity-[0.06] mix-blend-overlay"
        style={{ backgroundImage: noiseImage }}
      />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* BrainField: animated neural network shaped like a brain             */
/* ------------------------------------------------------------------ */
function mulberry32(seed) {
  return function () {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Side-profile brain: cerebrum, temporal lobe, cerebellum, brain stem
const insideBrain = (x, y) => {
  const e = (cx, cy, rx, ry) =>
    ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1
  return (
    e(0, -0.1, 0.86, 0.56) ||
    e(-0.22, 0.3, 0.46, 0.2) ||
    e(0.5, 0.4, 0.3, 0.17) ||
    (x > 0.12 && x < 0.28 && y > 0.4 && y < 0.88)
  )
}

function BrainField({ density = 150, intensity = 1 }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined

    const ctx = canvas.getContext('2d')
    const parent = canvas.parentElement
    const reduceMotion =
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let width = 0
    let height = 0
    let raf = 0
    let last = 0
    const dpr = Math.min(window.devicePixelRatio || 1, 2)

    // Build nodes
    const rand = mulberry32(7)
    const minDistance = Math.sqrt(1.5 / density) * 0.72
    const minDistanceSquared = minDistance * minDistance
    const nodes = []
    let tries = 0

    while (nodes.length < density && tries < 8000) {
      tries += 1
      const x = rand() * 1.8 - 0.9
      const y = rand() * 1.6 - 0.7

      if (!insideBrain(x, y)) continue
      if (nodes.some(n => (n.x - x) ** 2 + (n.y - y) ** 2 < minDistanceSquared)) continue

      nodes.push({ x, y, phase: rand() * Math.PI * 2, glow: 0, px: 0, py: 0 })
    }

    // Build edges (each node links to its nearest neighbours)
    const maxLink = minDistance * 2.6
    const edgeKeys = new Set()
    const edges = []
    const adjacency = nodes.map(() => [])

    nodes.forEach((node, i) => {
      nodes
        .map((other, j) => ({
          j,
          d: Math.hypot(node.x - other.x, node.y - other.y)
        }))
        .filter(item => item.j !== i && item.d < maxLink)
        .sort((a, b) => a.d - b.d)
        .slice(0, 3)
        .forEach(({ j }) => {
          const key = i < j ? `${i}-${j}` : `${j}-${i}`
          if (edgeKeys.has(key)) return
          edgeKeys.add(key)
          edges.push([i, j])
          adjacency[i].push(j)
          adjacency[j].push(i)
        })
    })

    // Signal pulses travelling along the edges
    const pulses = []
    const maxPulses = 8 + Math.round(density / 18)

    const spawnPulse = () => {
      const from = Math.floor(rand() * nodes.length)
      const options = adjacency[from]
      if (!options || options.length === 0) return
      const to = options[Math.floor(rand() * options.length)]
      pulses.push({ from, to, p: 0, speed: 0.5 + rand() * 0.7 })
    }

    const step = dt => {
      if (pulses.length < maxPulses && rand() < 0.08) spawnPulse()

      for (let i = pulses.length - 1; i >= 0; i -= 1) {
        const pulse = pulses[i]
        pulse.p += pulse.speed * dt

        if (pulse.p >= 1) {
          nodes[pulse.to].glow = 1
          const choices = adjacency[pulse.to].filter(n => n !== pulse.from)

          if (choices.length > 0 && rand() < 0.82) {
            pulse.from = pulse.to
            pulse.to = choices[Math.floor(rand() * choices.length)]
            pulse.p = 0
          } else {
            pulses.splice(i, 1)
          }
        }
      }

      nodes.forEach(n => {
        n.glow = Math.max(0, n.glow - dt * 1.3)
      })
    }

    const draw = time => {
      const t = time / 1000
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, width, height)

      const s = Math.min(width / 2, height / 2) / 0.95
      const ox = width / 2
      const oy = height / 2 - 0.11 * s
      const breathe = 1 + 0.012 * Math.sin(t * 0.7)

      // Warm light behind the brain
      const light = ctx.createRadialGradient(ox, oy + 0.1 * s, 0, ox, oy + 0.1 * s, s * 0.95)
      light.addColorStop(0, `rgba(201,161,90,${0.12 * intensity})`)
      light.addColorStop(1, 'rgba(201,161,90,0)')
      ctx.fillStyle = light
      ctx.fillRect(0, 0, width, height)

      // Node positions with a slow organic drift
      nodes.forEach(n => {
        const dx = Math.sin(t * 0.6 + n.phase) * 0.012
        const dy = Math.cos(t * 0.5 + n.phase * 1.3) * 0.012
        n.px = ox + (n.x + dx) * s * breathe
        n.py = oy + (n.y + dy) * s * breathe
      })

      // Connections
      ctx.lineWidth = 1
      ctx.strokeStyle = `rgba(201,161,90,${0.17 * intensity})`
      ctx.beginPath()
      edges.forEach(([a, b]) => {
        ctx.moveTo(nodes[a].px, nodes[a].py)
        ctx.lineTo(nodes[b].px, nodes[b].py)
      })
      ctx.stroke()

      // Nodes
      nodes.forEach(n => {
        const radius = 1.3 + n.glow * 2.2

        if (n.glow > 0.05) {
          ctx.fillStyle = `rgba(201,161,90,${0.28 * n.glow * intensity})`
          ctx.beginPath()
          ctx.arc(n.px, n.py, radius * 4, 0, Math.PI * 2)
          ctx.fill()
        }

        ctx.fillStyle = `rgba(239,232,218,${(0.32 + 0.6 * n.glow) * intensity})`
        ctx.beginPath()
        ctx.arc(n.px, n.py, radius, 0, Math.PI * 2)
        ctx.fill()
      })

      // Pulses with a short trail
      pulses.forEach(pulse => {
        const a = nodes[pulse.from]
        const b = nodes[pulse.to]
        const head = pulse.p
        const tail = Math.max(0, pulse.p - 0.28)

        ctx.strokeStyle = `rgba(240,205,140,${0.85 * intensity})`
        ctx.lineWidth = 1.4
        ctx.beginPath()
        ctx.moveTo(a.px + (b.px - a.px) * tail, a.py + (b.py - a.py) * tail)
        ctx.lineTo(a.px + (b.px - a.px) * head, a.py + (b.py - a.py) * head)
        ctx.stroke()

        ctx.fillStyle = 'rgba(250,228,180,0.95)'
        ctx.beginPath()
        ctx.arc(
          a.px + (b.px - a.px) * head,
          a.py + (b.py - a.py) * head,
          1.8,
          0,
          Math.PI * 2
        )
        ctx.fill()
      })
    }

    const resize = () => {
      if (!parent) return
      width = parent.clientWidth
      height = parent.clientHeight
      canvas.width = Math.max(1, Math.floor(width * dpr))
      canvas.height = Math.max(1, Math.floor(height * dpr))
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      if (reduceMotion) draw(0)
    }

    const frame = now => {
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016)
      last = now
      step(dt)
      draw(now)
      raf = requestAnimationFrame(frame)
    }

    resize()

    let observer
    if (typeof ResizeObserver !== 'undefined' && parent) {
      observer = new ResizeObserver(resize)
      observer.observe(parent)
    } else {
      window.addEventListener('resize', resize)
    }

    if (reduceMotion) {
      nodes.forEach(n => {
        n.glow = rand() < 0.12 ? 0.8 : 0
      })
      draw(0)
    } else {
      raf = requestAnimationFrame(frame)
    }

    return () => {
      cancelAnimationFrame(raf)
      if (observer) observer.disconnect()
      else window.removeEventListener('resize', resize)
    }
  }, [density, intensity])

  return <canvas ref={canvasRef} className="absolute inset-0 block" aria-hidden="true" />
}

/* ------------------------------------------------------------------ */
/* Small shared components                                             */
/* ------------------------------------------------------------------ */
function Wordmark({ className = 'text-2xl' }) {
  return (
    <span className={`kb-serif font-light tracking-tight ${className}`}>
      Keera<em className="text-[#c9a15a]">Brain</em>
    </span>
  )
}

function PageIntro({ children }) {
  return (
    <p className="kb-serif italic font-light text-lg md:text-xl text-[#b8ae9c] max-w-2xl leading-8">
      {children}
    </p>
  )
}

function NavButton({ active, icon: Icon, label, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`relative w-full flex items-center gap-3 pl-5 pr-3 py-2.5 rounded-md text-[15px] text-left transition-colors ${
        active
          ? 'bg-[#efe8da]/[0.05] text-[#efe8da]'
          : 'text-[#9a9283] hover:text-[#efe8da] hover:bg-[#efe8da]/[0.03]'
      }`}
    >
      {active && (
        <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-[2px] bg-[#c9a15a]" />
      )}
      <Icon size={18} strokeWidth={1.6} className={active ? 'text-[#c9a15a]' : ''} />
      {label}
    </button>
  )
}

// A row of statistics divided by hairlines
function StatGrid({ columns, children }) {
  return (
    <div className={`grid grid-cols-1 sm:grid-cols-2 ${columns} gap-px bg-[#efe8da]/10 border border-[#efe8da]/10 rounded-xl overflow-hidden`}>
      {children}
    </div>
  )
}

// Analytics statistic card
function AnalyticsCard({ title, value, icon: Icon, accent = '#c9a15a' }) {
  return (
    <div className="group relative min-w-0 bg-[#15120f] p-6 md:p-7 transition-colors hover:bg-[#1b1713]">
      <div className="flex items-center justify-between mb-8">
        <p className={eyebrow}>{title}</p>
        <Icon size={18} strokeWidth={1.5} style={{ color: accent }} />
      </div>
      <h3 className="kb-serif text-5xl font-light tracking-tight text-[#efe8da]">
        {value ?? 0}
      </h3>
      <span className="mt-5 block h-[2px] w-10 rounded-full" style={{ backgroundColor: accent }} />
    </div>
  )
}

// Analytics page
function AnalyticsPage({
  analytics,
  loading,
  error,
  onRefresh
}) {
  if (loading) {
    return (
      <div className="flex items-center gap-3 text-[#c9a15a] py-10">
        <Loader2 className="animate-spin" />
        Loading analytics...
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-[#c8734f]/10 border border-[#c8734f]/30 text-[#e3a58c] rounded-xl p-6">
        <p>{error}</p>
        <button onClick={onRefresh} className={`mt-4 ${btnPrimary} px-4 py-2 rounded-lg`}>
          Retry
        </button>
      </div>
    )
  }

  if (!analytics) {
    return (
      <div className="text-[#9a9283] py-6">
        No analytics data available.
        <button onClick={onRefresh} className="ml-3 text-[#c9a15a] underline">
          Load analytics
        </button>
      </div>
    )
  }

  const roleData = Array.isArray(analytics.usersByRole) ? analytics.usersByRole : []
  const ratingData = analytics.ratingDistribution || {}
  const recentFeedback = Array.isArray(analytics.recentFeedback) ? analytics.recentFeedback : []
  const totalUsers = Number(analytics.totalUsers || 0)
  const totalFeedback = Number(analytics.totalFeedback || 0)

  const dailyCharts = [
    { title: 'Daily User Registrations', data: analytics.dailyRegistrations, field: 'registrations', color: '#c9a15a' },
    { title: 'Daily Project Creation', data: analytics.dailyProjects, field: 'projects', color: '#8aa17a' },
    { title: 'Daily Document Uploads', data: analytics.dailyDocuments, field: 'documents', color: '#d8c9a3' },
    { title: 'Daily Feedback Submissions', data: analytics.dailyFeedback, field: 'feedbackCount', color: '#c8734f' },
    { title: 'Daily Conversation Activity', data: analytics.dailyActivity, field: 'conversations', color: '#9aa7b4' }
  ].map(chart => ({
    ...chart,
    data: Array.isArray(chart.data) ? chart.data : []
  }))

  const panelClass = `${panel} min-w-0 p-6 md:p-8`

  return (
    <div className="kb-rise w-full min-w-0 space-y-8">

      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageIntro>Statistics and activity across the whole KeeraBrain workspace.</PageIntro>
        <button onClick={onRefresh} className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm ${btnGhost}`}>
          <Activity size={16} />
          Refresh Analytics
        </button>
      </div>

      <StatGrid columns="xl:grid-cols-3">
        <AnalyticsCard title="Total Users" value={analytics.totalUsers} icon={Users} accent="#c9a15a" />
        <AnalyticsCard title="Total Projects" value={analytics.totalProjects} icon={FolderOpen} accent="#8aa17a" />
        <AnalyticsCard title="Total Documents" value={analytics.totalDocuments} icon={FileText} accent="#8fa3b5" />
        <AnalyticsCard title="Total Conversations" value={analytics.totalConversations} icon={MessageSquare} accent="#d8c9a3" />
        <AnalyticsCard title="Total Feedback" value={analytics.totalFeedback} icon={Activity} accent="#c8734f" />
        <AnalyticsCard title="Average Rating" value={`${Number(analytics.averageRating || 0).toFixed(1)} / 5`} icon={Star} accent="#d9b45a" />
      </StatGrid>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        <div className={panelClass}>
          <p className={eyebrow}>Members</p>
          <h3 className="kb-serif text-2xl font-light mt-2 mb-7">Users by role</h3>
          {roleData.length > 0 ? (
            <div className="space-y-5">
              {roleData.map((item, roleIndex) => {
                const roleColor = chartPalette[roleIndex % chartPalette.length]
                const rolePercent = totalUsers ? Math.round((item.count / totalUsers) * 100) : 0

                return (
                  <div key={item._id || item.role}>
                    <div className="flex justify-between gap-3 text-sm mb-2">
                      <span className="flex items-center gap-2 capitalize text-[#b8ae9c]">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: roleColor }} />
                        {item._id || item.role}
                      </span>
                      <span className="text-[#efe8da] font-semibold">
                        {item.count}
                        <span className="ml-2 text-xs font-normal text-[#9a9283]">{rolePercent}%</span>
                      </span>
                    </div>
                    <div className="w-full bg-[#efe8da]/10 rounded-full h-2">
                      <div className="h-2 rounded-full transition-all duration-500" style={{ width: `${Math.min(100, rolePercent)}%`, backgroundColor: roleColor }} />
                    </div>
                  </div>
                )
              })}
            </div>
          ) : <p className="text-[#9a9283] text-sm">No role data available.</p>}
        </div>

        <div className={panelClass}>
          <p className={eyebrow}>Quality</p>
          <h3 className="kb-serif text-2xl font-light mt-2 mb-7">Feedback ratings</h3>
          <div className="space-y-5">
            {[5, 4, 3, 2, 1].map(rating => {
              const count = ratingData[rating] ?? ratingData[String(rating)] ?? 0
              return (
                <div key={rating}>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="flex items-center gap-2 text-[#b8ae9c]">
                      <Star size={14} style={{ color: ratingColors[rating] }} fill="currentColor" />
                      {rating} Stars
                    </span>
                    <span className="text-[#efe8da] font-semibold">{count}</span>
                  </div>
                  <div className="w-full bg-[#efe8da]/10 rounded-full h-2">
                    <div className="h-2 rounded-full transition-all duration-500" style={{ width: `${totalFeedback ? (count / totalFeedback) * 100 : 0}%`, backgroundColor: ratingColors[rating] }} />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

      </section>

      <section className={panelClass}>
        <p className={eyebrow}>Voices</p>
        <h3 className="kb-serif text-2xl font-light mt-2 mb-7">Recent feedback</h3>
        {recentFeedback.length > 0 ? (
          <div className="space-y-4">
            {recentFeedback.map((item, index) => {
              const rating = Math.max(0, Math.min(5, Number(item.rating || 0)))
              return (
                <div key={item._id || index} className="rounded-lg border border-[#efe8da]/10 bg-[#1b1713] p-5">
                  <div className="flex justify-between gap-3 flex-wrap">
                    <p className="font-medium text-[#efe8da]">{item.user?.name || item.user?.email || 'User'}</p>
                    <span className="inline-flex items-center gap-0.5">
                      {Array.from({ length: 5 }, (_, starIndex) => (
                        <Star
                          key={starIndex}
                          size={14}
                          className={starIndex < rating ? 'text-[#c9a15a]' : 'text-[#4a443a]'}
                          fill={starIndex < rating ? 'currentColor' : 'none'}
                        />
                      ))}
                    </span>
                  </div>
                  <p className="text-sm text-[#b8ae9c] mt-2 leading-6">{item.comment || 'No comment provided.'}</p>
                  <p className="text-xs text-[#6b6458] mt-3">
                    {item.conversation?.title || 'Conversation'} |{' '}
                    {item.createdAt ? new Date(item.createdAt).toLocaleString() : ''}
                  </p>
                </div>
              )
            })}
          </div>
        ) : <p className="text-[#9a9283] text-sm">No feedback submitted yet.</p>}
      </section>

      <section className="space-y-5">
        <div>
          <p className={eyebrow}>Activity</p>
          <h3 className="kb-serif text-3xl font-light mt-2">Daily activity</h3>
          <p className="text-[#9a9283] text-sm mt-2">Day-by-day movement across the KeeraBrain platform.</p>
        </div>

        {dailyCharts.map(chart => {
          const values = chart.data.map(item => Number(item[chart.field] || 0))
          const maxCount = Math.max(...values, 1)
          const totalCount = values.reduce((sum, value) => sum + value, 0)
          const peakCount = Math.max(0, ...values)

          return (
            <div key={chart.title} className={panelClass}>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                <div className="flex items-center gap-3">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: chart.color }} />
                  <h3 className="kb-serif text-xl font-light">{chart.title}</h3>
                </div>
                <p className="text-xs text-[#9a9283]">
                  Total <span className="text-[#efe8da] font-semibold">{totalCount}</span>
                  <span className="mx-2">|</span>
                  Peak <span className="text-[#efe8da] font-semibold">{peakCount}</span>
                </p>
              </div>

              {chart.data.length > 0 ? (
                <div className="space-y-4">
                  {chart.data.map((item, index) => {
                    const count = Number(item[chart.field] || 0)
                    const date = item._id || item.date || `Day ${index + 1}`

                    return (
                      <div key={`${date}-${index}`}>
                        <div className="flex justify-between gap-3 text-sm mb-2">
                          <span className="text-[#9a9283] break-all">{date}</span>
                          <span className="font-medium text-[#efe8da]">{count}</span>
                        </div>
                        <div className="w-full bg-[#efe8da]/10 rounded-full h-1.5">
                          <div className="h-2 rounded-full transition-all duration-500" style={{ width: `${(count / maxCount) * 100}%`, backgroundColor: chart.color }} />
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <p className="text-[#9a9283] text-sm">No daily activity available.</p>
              )}
            </div>
          )
        })}
      </section>

    </div>
  )
}

function App() {
  const [backendStatus, setBackendStatus] = useState('Checking...')
  const [question, setQuestion] = useState('')
  const [user, setUser] = useState(null)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [projects, setProjects] = useState([])
  const [dashboardStats, setDashboardStats] = useState({
    totalProjects: 0,
    totalDocuments: 0,
    indexedDocuments: 0,
    failedDocuments: 0,
    knowledgeSources: 0,
    teamMembers: 0
  })
  const [selectedProjectId, setSelectedProjectId] = useState('')
  const [recentDocuments, setRecentDocuments] = useState([])

  const [messages, setMessages] = useState([])
  const [feedbackRatings, setFeedbackRatings] = useState({})
  const [feedbackComments, setFeedbackComments] = useState({})
  const [feedbackStatus, setFeedbackStatus] = useState({})
  const [chatLoading, setChatLoading] = useState(false)
  const [chatError, setChatError] = useState('')

  const [conversations, setConversations] = useState([])
  const [selectedConversationId, setSelectedConversationId] = useState('')
  const [historyLoading, setHistoryLoading] = useState(false)

  const [activePage, setActivePage] = useState('dashboard')

  const [analytics, setAnalytics] = useState(null)
  const [analyticsLoading, setAnalyticsLoading] = useState(false)
  const [analyticsError, setAnalyticsError] = useState('')

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loginError, setLoginError] = useState('')
  const [loading, setLoading] = useState(false)

  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [searchLoading, setSearchLoading] = useState(false)
  const [searchError, setSearchError] = useState('')

  // Fetch dashboard statistics
  const fetchDashboardStats = async () => {
    try {
      const response = await getDashboardStats()
      setDashboardStats(response.data.stats)
    } catch (error) {
      console.error('Dashboard stats error:', error)
    }
  }

  // Fetch five recent documents
  const fetchRecentDocuments = async () => {
    try {
      const response = await getRecentDocuments()
      setRecentDocuments(response.data.documents || [])
    } catch (error) {
      console.error('Recent documents error:', error)
    }
  }
  // Fetch projects
  const fetchProjects = async () => {
    try {
      const response = await API.get('/api/projects')
      const projectList = response.data.projects || []

      setProjects(projectList)

      if (projectList.length > 0) {
        setSelectedProjectId(currentId => {
          const exists = projectList.some(
            project => project._id === currentId
          )

          return exists ? currentId : projectList[0]._id
        })
      } else {
        setSelectedProjectId('')
      }
    } catch (error) {
      console.error('Failed to fetch projects:', error)
    }
  }

  // Fetch conversation history
  const fetchConversationHistory = async projectId => {
    if (!projectId) {
      setConversations([])
      return
    }

    try {
      setHistoryLoading(true)

      const response = await getConversations(projectId)

      setConversations(response.data.conversations || [])
    } catch (error) {
      console.error('History error:', error)

      setChatError(
        error.response?.data?.message ||
        'Failed to load conversation history.'
      )
    } finally {
      console.log('CHAT UI: Finally reached')
      setHistoryLoading(false)
    }
  }

  // Fetch analytics
  const fetchAnalytics = async () => {
    try {
      setAnalyticsLoading(true)
      setAnalyticsError('')

      const response = await API.get('/api/analytics')

      setAnalytics(response.data.analytics || response.data)
    } catch (error) {
      console.error('Analytics error:', error)

      setAnalyticsError(
        error.response?.data?.message ||
        'Failed to load analytics. Please try again.'
      )
    } finally {
      console.log('CHAT UI: Finally reached')
      setAnalyticsLoading(false)
    }
  }

  // Load recent documents on dashboard
  useEffect(() => {
    if (user && activePage === 'dashboard') {
      fetchRecentDocuments()
    }
  }, [user, activePage])
  // Load history when project changes
  useEffect(() => {
    if (selectedProjectId) {
      setSelectedConversationId('')
      setMessages([])
      setQuestion('')
      setChatError('')

      fetchConversationHistory(selectedProjectId)
    } else {
      setConversations([])
    }
  }, [selectedProjectId])

  // New Chat
  const handleNewChat = () => {
    setSelectedConversationId('')
    setMessages([])
    setQuestion('')
    setChatError('')
  }

  // Open previous conversation
  const handleOpenConversation = async conversationId => {
    try {
      setHistoryLoading(true)
      setChatError('')

      const response = await getConversationById(conversationId)

      const conversation =
        response.data.conversation || response.data

      setSelectedConversationId(conversationId)
      setMessages(conversation.messages || [])
      setQuestion('')
    } catch (error) {
      setChatError(
        error.response?.data?.message ||
        'Failed to open this conversation.'
      )
    } finally {
      console.log('CHAT UI: Finally reached')
      setHistoryLoading(false)
    }
  }

  // Ask AI
  const handleAskAI = async () => {
    const userQuestion = question.trim()

    if (!selectedProjectId) {
      setChatError('Please select a project.')
      return
    }

    if (!userQuestion) {
      setChatError('Please enter a question.')
      return
    }

    try {
      setChatLoading(true)
      setChatError('')

      setMessages(previous => [
        ...previous,
        {
          role: 'user',
          content: userQuestion
        }
      ])

      setQuestion('')

      console.log('CHAT UI: Request started')
      const response = await sendChatMessage(
        selectedProjectId,
        userQuestion,
        selectedConversationId || null
      )

      console.log('CHAT UI: Response received')
      const data = response.data

      if (data.conversationId) {
        setSelectedConversationId(data.conversationId)
      }

      setMessages(previous => [
        ...previous,
        {
          role: 'assistant',
          content: data.answer || 'No answer received from AI.',
          sources: data.sources || []
        }
      ])

      fetchConversationHistory(selectedProjectId)
    } catch (error) {
      setChatError(
        error.response?.data?.message ||
        'Failed to get AI response. Please try again.'
      )
    } finally {
      console.log('CHAT UI: Finally reached')
      setChatLoading(false)
    }
  }

  // Submit feedback for AI answers
  const handleSubmitFeedback = async (messageIndex) => {
    const rating = feedbackRatings[messageIndex]
    const comment = feedbackComments[messageIndex] || ''

    if (!rating) {
      setFeedbackStatus(previous => ({
        ...previous,
        [messageIndex]: 'Please select a rating.'
      }))
      return
    }

    if (!selectedConversationId) {
      setFeedbackStatus(previous => ({
        ...previous,
        [messageIndex]: 'Conversation not found.'
      }))
      return
    }

    try {
      setFeedbackStatus(previous => ({
        ...previous,
        [messageIndex]: 'Submitting...'
      }))

      await submitFeedback(selectedConversationId, rating, comment)

      setFeedbackStatus(previous => ({
        ...previous,
        [messageIndex]: 'Feedback submitted successfully!'
      }))
    } catch (error) {
      setFeedbackStatus(previous => ({
        ...previous,
        [messageIndex]:
          error.response?.data?.message ||
          'Failed to submit feedback.'
      }))
    }
  }

  // Backend and authentication
  useEffect(() => {
    checkBackend()
      .then(() => setBackendStatus('Connected'))
      .catch(() => setBackendStatus('Disconnected'))

    const token = getToken()

    if (token) {
      API.get('/api/auth/me')
        .then(response => {
          const loggedInUser =
            response.data.user || response.data

          setUser(loggedInUser)
          fetchProjects()
          fetchDashboardStats()
        })
        .catch(() => {
          removeToken()
          setUser(null)
        })
    }
  }, [])

  // Login
  const handleLogin = async e => {
    e.preventDefault()
    setLoginError('')

    if (!email.trim() || !password) {
      setLoginError('Please enter your email and password.')
      return
    }

    try {
      setLoading(true)

      const response = await loginUser(email.trim(), password)

      const token =
        response.data.token || response.data.accessToken

      if (!token) {
        setLoginError('Login token was not returned.')
        return
      }

      saveToken(token)

      const meResponse = await API.get('/api/auth/me')

      setUser(meResponse.data.user || meResponse.data)

      await fetchProjects()
      await fetchDashboardStats()

      setPassword('')
    } catch (error) {
      setLoginError(
        error.response?.data?.message ||
        'Login failed. Please check your credentials.'
      )
    } finally {
      console.log('CHAT UI: Finally reached')
      setLoading(false)
    }
  }

  // Logout
  const handleLogout = () => {
    removeToken()

    setUser(null)
    setProjects([])
    setRecentDocuments([])
    setSelectedProjectId('')
    setPassword('')
    setEmail('')
    setLoginError('')
    setQuestion('')
    setMessages([])
    setChatError('')
    setConversations([])
    setSelectedConversationId('')
    setAnalytics(null)
    setAnalyticsError('')
    setActivePage('dashboard')
  }

  // Search documents
  const handleSearch = async () => {
    if (!selectedProjectId) {
      setSearchError('Please select a project.')
      return
    }

    if (!searchQuery.trim()) {
      setSearchError('Please enter a search query.')
      return
    }

    try {
      setSearchLoading(true)
      setSearchError('')
      setSearchResults([])

      const response = await searchDocuments(
        selectedProjectId,
        searchQuery.trim()
      )

      setSearchResults(response.data.results || [])
    } catch (error) {
      setSearchError(
        error.response?.data?.message || 'Search failed. Please try again.'
      )
    } finally {
      console.log('CHAT UI: Finally reached')
      setSearchLoading(false)
    }
  }

  // Sidebar helpers
  const openAnalytics = () => {
    setActivePage('analytics')
    fetchAnalytics()
  }

  // Login screen
  if (!user) {
    return (
      <div className="kb-root relative min-h-screen overflow-hidden text-[#efe8da]">
        <GlobalStyle />
        <AppBackground />

        <div className="absolute inset-y-0 left-0 w-full md:w-[55%] opacity-35 md:opacity-100">
          <BrainField density={170} />
        </div>

        <div className="relative z-10 grid min-h-screen md:grid-cols-[55%_45%]">

          <div className="hidden md:flex flex-col justify-between p-12">
            <Wordmark className="text-3xl" />

            <div className="max-w-md pb-6">
              <h2 className="kb-serif text-5xl font-light leading-[1.1] tracking-tight">
                Every project you've shipped, <em className="text-[#c9a15a]">remembered.</em>
              </h2>
              <p className="text-[#9a9283] mt-6 leading-7">
                KeeraBrain reads your company's documents so your team can ask a question instead of digging through folders.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-center px-6 py-12 md:border-l md:border-[#efe8da]/10 md:bg-[#0e0c0a]/80">
            <div className="kb-rise w-full max-w-sm">

              <div className="md:hidden mb-10 text-center">
                <Wordmark className="text-4xl" />
                <p className="text-[#9a9283] text-sm mt-2">Knowledge Intelligence Platform</p>
              </div>

              <p className={eyebrow}>Sign in</p>
              <h2 className="kb-serif text-4xl font-light tracking-tight mt-3">Welcome back</h2>

              <p className="text-sm text-[#9a9283] mt-3 mb-8">
                Log in to access your company knowledge workspace.
              </p>

              <form onSubmit={handleLogin} className="space-y-5">
                <div>
                  <label className="block text-sm mb-2 text-[#b8ae9c]">
                    Email address
                  </label>

                  <input
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="you@keera.com"
                    autoComplete="email"
                    className={field}
                  />
                </div>

                <div>
                  <label className="block text-sm mb-2 text-[#b8ae9c]">
                    Password
                  </label>

                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      autoComplete="current-password"
                      className={`${field} pr-12`}
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9a9283] hover:text-[#efe8da]"
                    >
                      {showPassword
                        ? <EyeOff size={19} />
                        : <Eye size={19} />}
                    </button>
                  </div>
                </div>

                {loginError && (
                  <div className="bg-[#c8734f]/10 border border-[#c8734f]/30 text-[#e3a58c] rounded-lg p-3 text-sm">
                    {loginError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className={`w-full ${btnPrimary} disabled:opacity-60 rounded-lg p-3 flex items-center justify-center gap-2`}
                >
                  {loading ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      Signing in...
                    </>
                  ) : (
                    'Sign in'
                  )}
                </button>
              </form>

              <div className="mt-8 text-xs text-[#6b6458]">
                Keera Innovations | Secure internal access
              </div>

              <p className="text-xs text-[#6b6458] mt-2 flex items-center gap-2">
                <span className={`w-1.5 h-1.5 rounded-full ${backendStatus === 'Connected' ? 'bg-[#8aa17a]' : 'bg-[#c8734f]'}`}></span>
                Backend status: {backendStatus}
              </p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const pageTitle =
    activePage === 'chat'
      ? 'AI Assistant'
      : activePage === 'projects'
        ? 'Projects'
        : activePage === 'documents'
          ? 'Documents'
          : activePage === 'analytics'
            ? 'Analytics'
            : activePage === 'search'
              ? 'Search'
              : activePage === 'employees'
                ? 'Employee Management'
                              : activePage === 'settings'
                ? 'Settings'
                : 'Dashboard'

  const mobileNavClass = page =>
    `flex flex-col items-center justify-center gap-0 flex-1 min-w-0 min-h-[52px] rounded-lg px-1 py-1 text-[10px] leading-tight text-center ${
      activePage === page ? 'text-[#c9a15a] bg-[#efe8da]/[0.05]' : 'text-[#9a9283]'
    }`

  // Main application
  return (
    <div className="kb-root relative min-h-screen w-full max-w-full overflow-x-hidden text-[#efe8da]">
      <GlobalStyle />
      <AppBackground />

      <div className="relative z-10 flex min-h-screen">

        {/* Sidebar */}
        <aside className="hidden md:flex md:flex-col fixed inset-y-0 left-0 z-30 w-72 overflow-y-auto border-r border-[#efe8da]/10 bg-[#0e0c0a] px-5 py-8">

          <div className="mb-9">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-[#c9a15a]/50 text-[#c9a15a] shadow-[0_0_24px_rgba(201,161,90,0.12)]">
                <Brain size={26} strokeWidth={1.4} />
              </div>
              <Wordmark className="text-[34px] leading-none" />
            </div>
            <div className="mt-5 h-px bg-gradient-to-r from-[#c9a15a]/70 via-[#c9a15a]/20 to-transparent" />
            <p className="mt-3 text-[12px] font-medium tracking-[0.22em] text-[#b8ae9c]">KNOWLEDGE INTELLIGENCE</p>
          </div>

          <p className={`${eyebrow} px-3 mb-3`}>Workspace</p>

          <nav className="space-y-1">
            <NavButton active={activePage === 'dashboard'} icon={LayoutDashboard} label="Dashboard" onClick={() => setActivePage('dashboard')} />
            <NavButton active={activePage === 'chat'} icon={MessageSquare} label="AI Assistant" onClick={() => setActivePage('chat')} />
            <NavButton active={activePage === 'projects'} icon={FolderOpen} label="Projects" onClick={() => setActivePage('projects')} />
            <NavButton active={activePage === 'documents'} icon={FileText} label="Documents" onClick={() => setActivePage('documents')} />
            <NavButton active={activePage === 'search'} icon={Search} label="Search" onClick={() => setActivePage('search')} />
            {user?.role === 'admin' && <NavButton active={activePage === 'employees'} icon={Users} label="Employees" onClick={() => setActivePage('employees')} />}
          </nav>

          <div className="mt-7">
            <p className={`${eyebrow} px-3 mb-3`}>System</p>

            <div className="space-y-1">
              {user?.role === 'admin' && (
                <NavButton active={activePage === 'analytics'} icon={Activity} label="Analytics" onClick={openAnalytics} />
              )}
              <NavButton active={activePage === 'settings'} icon={Settings} label="Settings" onClick={() => setActivePage('settings')} />
            </div>
          </div>

          {/* Profile */}
          <div className="mt-auto pt-6">
            <div className="flex items-center gap-3 pt-5 border-t border-[#efe8da]/10 px-1">
              <div className="kb-serif flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#c9a15a]/40 text-lg text-[#c9a15a]">
                {(user.name || user.email || 'U').charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium truncate">{user.name || 'User'}</p>
                <p className="text-[11px] text-[#9a9283] truncate">{user.email}</p>
              </div>
              <button
                onClick={handleLogout}
                title="Logout"
                className="p-2 rounded-md text-[#9a9283] hover:text-[#efe8da] hover:bg-[#efe8da]/5"
              >
                <LogOut size={16} />
              </button>
            </div>
          </div>
        </aside>

        {/* Main content */}
        <main className="flex-1 w-full max-w-full md:ml-72 p-4 pb-24 md:px-10 md:py-8 md:pb-10 min-w-0 overflow-x-hidden">

          {/* Header */}
          <header className="flex justify-between items-end mb-10 flex-wrap gap-4 pb-6 border-b border-[#efe8da]/10">
            <div>
              <p className={eyebrow}>
                Workspace / Overview
              </p>

              <h2 className="kb-serif text-4xl md:text-5xl font-light tracking-tight mt-3">
                {pageTitle}
              </h2>

              <p className="text-xs text-[#9a9283] mt-3 flex items-center gap-2">
                <span className={`w-1.5 h-1.5 rounded-full ${backendStatus === 'Connected' ? 'bg-[#8aa17a]' : 'bg-[#c8734f]'}`}></span>
                Backend: {backendStatus}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setNotificationsOpen(!notificationsOpen)
                    setProfileOpen(false)
                  }}
                  className={`p-3 rounded-lg ${btnGhost}`}
                  aria-label="Notifications"
                  aria-expanded={notificationsOpen}
                >
                  <Bell size={18} />
                </button>

                {notificationsOpen && (
                  <div className="absolute right-0 mt-3 w-72 rounded-lg border border-[#efe8da]/10 bg-[#15120f] p-4 shadow-2xl z-50">
                    <h3 className="kb-serif text-lg font-light">Notifications</h3>
                    <p className="text-sm text-[#9a9283] mt-2">
                      No new notifications.
                    </p>
                  </div>
                )}
              </div>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(!profileOpen)
                    setNotificationsOpen(false)
                  }}
                  className="kb-serif w-11 h-11 rounded-full border border-[#c9a15a]/50 text-[#c9a15a] text-lg flex items-center justify-center hover:bg-[#c9a15a]/10 transition-colors"
                  aria-label="Open profile menu"
                  aria-expanded={profileOpen}
                >
                  {(user.name || user.email || 'U')
                    .charAt(0)
                    .toUpperCase()}
                </button>

                {profileOpen && (
                  <div className="absolute right-0 mt-3 w-64 rounded-lg border border-[#efe8da]/10 bg-[#15120f] p-4 shadow-2xl z-50">
                    <p className="font-semibold">{user.name}</p>
                    <p className="text-sm text-[#9a9283] break-all mt-1">
                      {user.email}
                    </p>
                    <p className="text-sm text-[#c9a15a] capitalize mt-2">
                      {user.role}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setActivePage('settings')
                        setProfileOpen(false)
                      }}
                      className="w-full text-left mt-4 rounded-md p-2 hover:bg-[#efe8da]/5"
                    >
                      Account Settings
                    </button>
                  </div>
                )}
              </div>

              <button
                onClick={handleLogout}
                className={`p-3 rounded-lg ${btnGhost}`}
                title="Logout"
              >
                <LogOut size={18} />
              </button>
            </div>
          </header>

          {/* Projects */}
          {activePage === 'projects' && (
            <div className="kb-legacy kb-rise">
              <Projects />
            </div>
          )}

          {/* Admin Employee Management */}
          {activePage === 'employees' && user?.role === 'admin' && (
            <EmployeeManagement />
          )}
          {/* Documents */}
          {activePage === 'documents' && (
            <div className="kb-legacy kb-rise">
              <Documents user={user} />
            </div>
          )}

          {/* Admin Analytics */}
          {activePage === 'analytics' && user?.role === 'admin' && (
            <AnalyticsPage
              analytics={analytics}
              loading={analyticsLoading}
              error={analyticsError}
              onRefresh={fetchAnalytics}
            />
          )}

          {/* Settings Page */}
          {activePage === 'settings' && (
            <div className="kb-rise space-y-8">
              <PageIntro>Your profile details and the access role you hold in this workspace.</PageIntro>

              <section className={`${panel} p-6 md:p-8`}>
                <p className={eyebrow}>Account</p>
                <h3 className="kb-serif text-2xl font-light mt-2 mb-7">Your account</h3>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-px bg-[#efe8da]/10 border border-[#efe8da]/10 rounded-lg overflow-hidden">
                  <div className="min-w-0 bg-[#1b1713] p-5">
                    <p className={`${eyebrow} mb-3`}>Name</p>
                    <p className="kb-serif text-xl font-light break-words">{user?.name || 'Not available'}</p>
                  </div>

                  <div className="min-w-0 bg-[#1b1713] p-5">
                    <p className={`${eyebrow} mb-3`}>Email</p>
                    <p className="kb-serif text-xl font-light break-all">{user?.email || 'Not available'}</p>
                  </div>

                  <div className="min-w-0 bg-[#1b1713] p-5">
                    <p className={`${eyebrow} mb-3`}>Role</p>
                    <p className="kb-serif text-xl font-light text-[#c9a15a] capitalize">{user?.role || 'Not available'}</p>
                  </div>
                </div>
              </section>
            </div>
          )}

          {/* Dashboard */}
          {activePage === 'dashboard' && (
            <div className="kb-rise space-y-8">
              <section className={`relative overflow-hidden ${panel} min-h-[340px]`}>
                <div className="absolute inset-y-0 right-0 w-full md:w-[62%] opacity-40 md:opacity-100">
                  <BrainField density={160} />
                </div>

                <div className="relative z-10 p-7 md:p-12 max-w-xl">
                  <p className={`${eyebrow} flex items-center gap-2`}>
                    <Sparkles size={13} className="text-[#c9a15a]" />
                    AI Knowledge Assistant
                  </p>

                  <h2 className="kb-serif text-4xl md:text-6xl font-light tracking-tight leading-[1.05] mt-5">
                    Welcome to Keera<em className="text-[#c9a15a]">Brain</em>
                  </h2>

                  <p className="text-[#b8ae9c] mt-5 text-base md:text-lg leading-8">
                    Find answers from your company's project knowledge.
                  </p>

                  <p className="text-sm text-[#9a9283] mt-6">
                    Logged in as <span className="text-[#efe8da] font-medium">{user.name || user.email || 'User'}</span>
                    <span className="mx-2 text-[#c9a15a]">|</span>
                    Role <span className="text-[#d8b370] font-medium">{user.role || 'employee'}</span>
                  </p>
                </div>
              </section>

              <StatGrid columns="lg:grid-cols-4">
                <AnalyticsCard title="Total Projects" value={projects.length} icon={FolderOpen} accent="#8aa17a" />
                <AnalyticsCard title="Total Documents" value={dashboardStats.totalDocuments} icon={FileText} accent="#8fa3b5" />
                <AnalyticsCard title="Indexed Documents" value={dashboardStats.indexedDocuments} icon={Database} accent="#d8c9a3" />
                <AnalyticsCard title="Failed Documents" value={dashboardStats.failedDocuments} icon={Activity} accent="#c8734f" />
              </StatGrid>

              {/* Dashboard Quick Actions */}
              <section className="space-y-5">
                <div>
                  <p className={eyebrow}>Shortcuts</p>
                  <h3 className="kb-serif text-3xl font-light mt-2">
                    Quick Actions
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <button
                    onClick={() => setActivePage('projects')}
                    className={`${panel} p-5 text-left hover:border-[#c9a15a]/40 transition-colors`}
                  >
                    <FolderOpen size={23} className="text-[#c9a15a] mb-3" />
                    <p className="text-sm font-medium text-[#efe8da]">Projects</p>
                    <p className="text-xs text-[#9a9283] mt-1">Manage your projects</p>
                  </button>

                  <button
                    onClick={() => setActivePage('documents')}
                    className={`${panel} p-5 text-left hover:border-[#c9a15a]/40 transition-colors`}
                  >
                    <FileText size={23} className="text-[#c9a15a] mb-3" />
                    <p className="text-sm font-medium text-[#efe8da]">Documents</p>
                    <p className="text-xs text-[#9a9283] mt-1">Upload and manage files</p>
                  </button>

                  <button
                    onClick={() => setActivePage('chat')}
                    className={`${panel} p-5 text-left hover:border-[#c9a15a]/40 transition-colors`}
                  >
                    <MessageSquare size={23} className="text-[#c9a15a] mb-3" />
                    <p className="text-sm font-medium text-[#efe8da]">AI Assistant</p>
                    <p className="text-xs text-[#9a9283] mt-1">Ask your knowledge assistant</p>
                  </button>

                  <button
                    onClick={() => setActivePage('search')}
                    className={`${panel} p-5 text-left hover:border-[#c9a15a]/40 transition-colors`}
                  >
                    <Search size={23} className="text-[#c9a15a] mb-3" />
                    <p className="text-sm font-medium text-[#efe8da]">Search</p>
                    <p className="text-xs text-[#9a9283] mt-1">Find project information</p>
                  </button>
                </div>
              </section>
              {/* Recent Projects */}
              <section className="space-y-5">
                <div>
                  <p className={eyebrow}>Project activity</p>
                  <h3 className="kb-serif text-3xl font-light mt-2">
                    Recent Projects
                  </h3>
                </div>

                <div className={`${panel} divide-y divide-[#efe8da]/10`}>
                  {projects.length > 0 ? (
                    [...projects]
                      .sort((a, b) =>
                        new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
                      )
                      .slice(0, 5)
                      .map((project, index) => (
                        <div
                          key={project._id || index}
                          className="flex items-center gap-4 p-5"
                        >
                          <div className="h-11 w-11 shrink-0 rounded-lg bg-[#8aa17a]/10 flex items-center justify-center">
                            <FolderOpen size={20} className="text-[#8aa17a]" />
                          </div>

                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-[#efe8da] truncate">
                              {project.name}
                            </p>
                            <p className="text-xs text-[#9a9283] mt-1">
                              {project.code || 'No project code'} Ã‚Â· {project.category || 'General'}
                            </p>
                          </div>

                          <span className="text-xs text-[#d8b370] capitalize">
                            {project.status || 'Active'}
                          </span>
                        </div>
                      ))
                  ) : (
                    <div className="p-8 text-center">
                      <FolderOpen size={25} className="mx-auto text-[#8aa17a] mb-3" />
                      <p className="text-sm text-[#9a9283]">
                        No projects available.
                      </p>
                    </div>
                  )}
                </div>
              </section>
              {/* Recent Documents */}
              <section className="space-y-5">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div>
                    <p className={eyebrow}>Workspace activity</p>
                    <h3 className="kb-serif text-3xl font-light mt-2">
                      Recent Documents
                    </h3>
                  </div>

                  <button
                    onClick={fetchRecentDocuments}
                    className={`px-4 py-2 rounded-lg text-sm ${btnGhost}`}
                  >
                    Refresh
                  </button>
                </div>

                <div className={`${panel} divide-y divide-[#efe8da]/10`}>
                  {recentDocuments.length > 0 ? (
                    recentDocuments.map((document, index) => (
                      <div
                        key={document._id || index}
                        className="flex items-center gap-4 p-5"
                      >
                        <div className="h-11 w-11 shrink-0 rounded-lg bg-[#c9a15a]/10 flex items-center justify-center">
                          <FileText size={20} className="text-[#c9a15a]" />
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-[#efe8da] truncate">
                            {document.fileName ||
                              document.originalName ||
                              document.filename ||
                              document.name ||
                              'Untitled document'}
                          </p>

                          <p className="text-xs text-[#9a9283] mt-1 truncate">
                            {document.project?.name || 'Project'} Ã‚Â· Uploaded by{' '}
                            {document.uploadedBy?.name || 'Unknown user'}
                          </p>
                        </div>

                        <div className="text-right shrink-0">
                          <p className="text-xs text-[#d8b370] capitalize">
                            {document.status || 'Uploaded'}
                          </p>
                          <p className="text-xs text-[#6b6458] mt-1">
                            {document.createdAt
                              ? new Date(document.createdAt).toLocaleDateString()
                              : ''}
                          </p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="p-8 text-center">
                      <FileText
                        size={25}
                        className="mx-auto text-[#c9a15a] mb-3"
                      />
                      <p className="text-sm text-[#9a9283]">
                        No recent documents available.
                      </p>
                    </div>
                  )}
                </div>
              </section>
            </div>
          )}

          {/* Search Page */}
          {activePage === 'search' && (
            <div className="kb-rise space-y-8">
              <PageIntro>Look through every project document and surface the passages that matter.</PageIntro>

              <section className={`${panel} p-6 md:p-8`}>
                <p className={eyebrow}>Knowledge discovery</p>
                <h3 className="kb-serif text-2xl font-light mt-2 mb-2">What are you looking for?</h3>
                <p className="text-sm text-[#9a9283] mb-7">
                  Choose a project and enter a question or keyword.
                </p>

                <label className="block text-sm font-medium text-[#b8ae9c] mb-2">
                  Select project
                </label>
                <select
                  value={selectedProjectId}
                  onChange={(e) => {
                    setSelectedProjectId(e.target.value)
                    setSearchResults([])
                    setSearchError('')
                  }}
                  className={`${field} mb-5`}
                >
                  <option value="">Select a project</option>
                  {projects.map((project) => (
                    <option key={project._id} value={project._id}>
                      {project.name}
                    </option>
                  ))}
                </select>

                <label className="block text-sm font-medium text-[#b8ae9c] mb-2">
                  Search question
                </label>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                  placeholder="Example: What is this project's objective?"
                  className={`${field} mb-6`}
                />

                <button
                  onClick={handleSearch}
                  disabled={searchLoading}
                  className={`inline-flex items-center justify-center gap-2 w-full sm:w-auto px-7 py-3 rounded-lg ${btnPrimary} disabled:opacity-50 disabled:cursor-not-allowed`}
                >
                  {searchLoading ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      Searching...
                    </>
                  ) : (
                    <>
                      <Search size={18} />
                      Search Documents
                    </>
                  )}
                </button>

                {searchError && (
                  <p className="text-[#e3a58c] text-sm mt-4">{searchError}</p>
                )}
              </section>

              <section className="space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <h3 className="kb-serif text-2xl font-light">Search results</h3>
                  {searchResults.length > 0 && (
                    <span className="text-xs text-[#d8b370] border border-[#c9a15a]/30 px-3 py-1 rounded-full">
                      {searchResults.length} results found
                    </span>
                  )}
                </div>

                {searchResults.map((result, index) => (
                  <div key={result._id || index} className={`${panel} p-6`}>
                    <p className="text-[#efe8da] text-sm md:text-base leading-7 whitespace-pre-wrap break-words">
                      {result.content || result.text || JSON.stringify(result)}
                    </p>
                    <div className="flex items-center gap-2 mt-5 pt-4 border-t border-[#efe8da]/10">
                      <FileSearch size={15} className="text-[#c9a15a] shrink-0" />
                      <p className="text-xs md:text-sm text-[#d8b370] break-all">
                        Source: {
                          result.fileName ||
                          result.title ||
                          result.filename ||
                          result.document?.fileName ||
                          result.document?.filename ||
                          'Project document'
                        }
                      </p>
                    </div>
                  </div>
                ))}

                {!searchLoading && searchResults.length === 0 && !searchError && (
                  <div className="rounded-xl p-10 text-center border border-dashed border-[#efe8da]/15">
                    <FileSearch size={26} strokeWidth={1.4} className="mx-auto text-[#c9a15a] mb-4" />
                    <p className="kb-serif text-xl font-light">Ready to search</p>
                    <p className="text-sm text-[#9a9283] mt-2">
                      Your matching project documents will appear here.
                    </p>
                  </div>
                )}
              </section>
            </div>
          )}

          {/* AI Assistant */}
          {activePage === 'chat' && (
            <>
            <section className={`kb-rise relative flex flex-col overflow-hidden ${panel} min-h-[540px] h-[calc(100vh-13rem)]`}>

              {/* Top bar */}
              <div className="flex items-center justify-between gap-3 px-4 md:px-6 py-4 border-b border-[#efe8da]/10">
                <select
                  value={selectedProjectId}
                  onChange={e => setSelectedProjectId(e.target.value)}
                  className="max-w-[60%] truncate rounded-full bg-[#0e0c0a] border border-[#efe8da]/10 px-4 py-2 text-sm text-[#efe8da] outline-none focus:border-[#c9a15a]/70 [&>option]:bg-[#15120f]"
                >
                  <option value="">Select a project</option>
                  {projects.map(project => (
                    <option key={project._id} value={project._id}>
                      {project.name}
                    </option>
                  ))}
                </select>

                <button
                  onClick={handleNewChat}
                  title="New chat"
                  className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm ${btnGhost}`}
                >
                  <Plus size={16} />
                  <span className="hidden sm:inline">New Chat</span>
                </button>
              </div>

              {/* Body */}
              <div className="flex-1 min-h-0 overflow-y-auto px-4 md:px-8 py-6">

                {messages.length === 0 && !chatLoading ? (
                  <div className="h-full flex flex-col items-center justify-center text-center">
                    <div className="relative w-full max-w-md h-52 md:h-60">
                      <BrainField density={95} />
                    </div>

                    <h2 className="kb-serif text-3xl md:text-5xl font-light tracking-tight mt-4">
                      Ask the <em className="text-[#c9a15a]">archive</em>
                    </h2>

                    <p className="text-sm text-[#9a9283] mt-3 max-w-md leading-6">
                      I am KeeraBrain. Ask me about your company's previous projects, decisions and documents.
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-8 w-full max-w-3xl">
                      {suggestionCards.map(card => {
                        const Icon = card.icon

                        return (
                          <button
                            key={card.title}
                            onClick={() => setQuestion(card.prompt)}
                            className="group text-left rounded-lg p-5 bg-[#1b1713] border border-[#efe8da]/10 transition-colors hover:border-[#c9a15a]/50"
                          >
                            <Icon size={17} strokeWidth={1.5} className="text-[#c9a15a]" />
                            <p className="kb-serif text-lg font-light mt-4">
                              {card.title}
                            </p>
                            <p className="text-xs text-[#9a9283] mt-2 leading-5">
                              {card.example}
                            </p>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-6 pb-2">
                    {messages.map((message, index) => (
                      <div
                        key={message._id || index}
                        className={`flex ${
                          message.role === 'user'
                            ? 'justify-end'
                            : 'justify-start'
                        }`}
                      >
                        <div
                          className={`max-w-[92%] md:max-w-[80%] rounded-xl p-5 ${
                            message.role === 'user'
                              ? 'bg-[#c9a15a]/12 border border-[#c9a15a]/30 text-[#efe8da]'
                              : 'bg-[#1b1713] border border-[#efe8da]/10 text-[#efe8da]'
                          }`}
                        >
                          <p
                            className={`text-[10px] mb-3 font-semibold uppercase tracking-[0.2em] ${
                              message.role === 'user'
                                ? 'text-[#d8b370]'
                                : 'text-[#c9a15a]'
                            }`}
                          >
                            {message.role === 'user'
                              ? 'You'
                              : 'KeeraBrain'}
                          </p>

                          <div className="leading-7 whitespace-pre-wrap prose prose-invert max-w-none">
                            <ReactMarkdown>
                              {(message.content || '').replace(/\\+/g, '')}
                            </ReactMarkdown>
                          </div>

                          {message.role === 'assistant' &&
                            message.sources?.length > 0 && (
                              <div className="mt-5 pt-4 border-t border-[#efe8da]/10">
                                <h5 className={`${eyebrow} mb-3 flex items-center gap-2`}>
                                  <FileSearch size={14} className="text-[#c9a15a]" />
                                  Source documents
                                </h5>

                                <div className="space-y-2">
                                  {message.sources.map((source, sourceIndex) => {
                                    const sourceName =
                                      typeof source === 'string'
                                        ? source
                                        : source.title ||
                                          source.fileName ||
                                          `Source ${sourceIndex + 1}`

                                    return (
                                      <div
                                        key={
                                          typeof source === 'string'
                                            ? source
                                            : source._id || sourceIndex
                                        }
                                        className="flex items-center gap-2 p-2.5 rounded-md bg-[#0e0c0a] border border-[#efe8da]/10"
                                      >
                                        <FileText
                                          size={15}
                                          className="text-[#c9a15a]"
                                        />

                                        <span className="text-xs text-[#b8ae9c]">
                                          {sourceName}
                                        </span>
                                      </div>
                                    )
                                  })}
                                </div>
                              </div>
                            )}

                          {message.role === 'assistant' && (
                            <div className="mt-5 pt-4 border-t border-[#efe8da]/10">
                              <p className="text-sm text-[#b8ae9c] mb-3">
                                Rate this AI answer
                              </p>

                              <div className="flex gap-2 mb-3">
                                {[1, 2, 3, 4, 5].map(rating => (
                                  <button
                                    key={rating}
                                    type="button"
                                    onClick={() =>
                                      setFeedbackRatings(previous => ({
                                        ...previous,
                                        [index]: rating
                                      }))
                                    }
                                    className="hover:scale-110 transition"
                                  >
                                    <Star
                                      size={24}
                                      className={
                                        rating <= (feedbackRatings[index] || 0)
                                          ? 'text-[#c9a15a] fill-[#c9a15a]'
                                          : 'text-[#4a443a]'
                                      }
                                    />
                                  </button>
                                ))}
                              </div>

                              <textarea
                                value={feedbackComments[index] || ''}
                                onChange={e =>
                                  setFeedbackComments(previous => ({
                                    ...previous,
                                    [index]: e.target.value
                                  }))
                                }
                                placeholder="Write an optional comment..."
                                className="w-full bg-[#0e0c0a] border border-[#efe8da]/10 focus:border-[#c9a15a]/60 focus:outline-none rounded-lg p-3 text-sm text-[#efe8da] placeholder:text-[#6b6458] transition-colors"
                                rows={2}
                              />

                              <button
                                type="button"
                                onClick={() => handleSubmitFeedback(index)}
                                className={`mt-3 px-5 py-2.5 ${btnPrimary} rounded-lg text-sm`}
                              >
                                Submit Feedback
                              </button>

                              {feedbackStatus[index] && (
                                <p className="text-sm text-[#d8b370] mt-2">
                                  {feedbackStatus[index]}
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {chatLoading && (
                  <div className="flex items-center gap-2 text-[#c9a15a] text-sm mt-4">
                    <Loader2 size={18} className="animate-spin" />
                    KeeraBrain is searching your project knowledge...
                  </div>
                )}

                {chatError && (
                  <p className="text-[#e3a58c] text-sm mt-4">
                    {chatError}
                  </p>
                )}
              </div>

              {/* Input bar */}
              <div className="px-4 md:px-6 pb-4 md:pb-6 pt-3 border-t border-[#efe8da]/10">
                <div className="rounded-xl bg-[#0e0c0a] border border-[#efe8da]/10 focus-within:border-[#c9a15a]/70 p-3 transition-colors">
                  <div className="flex gap-3 items-center">
                    <input
                      value={question}
                      onChange={e => setQuestion(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Enter' && !chatLoading) {
                          handleAskAI()
                        }
                      }}
                      placeholder="Ask a question about your project..."
                      className="flex-1 bg-transparent outline-none text-[#efe8da] placeholder:text-[#6b6458] min-w-0 px-2"
                    />

                    <button
                      onClick={handleAskAI}
                      disabled={chatLoading}
                      className={`${btnPrimary} disabled:opacity-50 disabled:cursor-not-allowed p-3 rounded-lg`}
                    >
                      {chatLoading
                        ? <Loader2 size={20} className="animate-spin" />
                        : <ArrowUp size={20} />}
                    </button>
                  </div>

                  <p className="hidden sm:block mt-3 px-1 text-right text-xs text-[#6b6458]">
                    Press Enter to send
                  </p>
                </div>
              </div>
            </section>

            {/* Conversation history, shown below the chat like search results */}
            <section className="mt-10 space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h3 className="kb-serif text-2xl font-light">Conversation history</h3>
                {conversations.length > 0 && (
                  <span className="text-xs text-[#d8b370] border border-[#c9a15a]/30 px-3 py-1 rounded-full">
                    {conversations.length} conversations
                  </span>
                )}
              </div>

              {historyLoading ? (
                <div className="flex items-center gap-2 text-sm text-[#9a9283]">
                  <Loader2 size={16} className="animate-spin" />
                  Loading conversations...
                </div>
              ) : conversations.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {conversations.map(conversation => (
                    <button
                      key={conversation._id}
                      onClick={() => {
                        handleOpenConversation(conversation._id)
                        window.scrollTo({ top: 0, behavior: 'smooth' })
                      }}
                      className={`${panel} p-5 text-left transition-colors hover:border-[#c9a15a]/40 ${
                        selectedConversationId === conversation._id
                          ? 'border-[#c9a15a]/50 bg-[#c9a15a]/10'
                          : ''
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <MessageSquare size={16} className="shrink-0 text-[#c9a15a]" />
                        <span className="min-w-0 flex-1 truncate text-[#efe8da]">
                          {conversationTitle(conversation)}
                        </span>
                      </div>
                      <p className="text-xs text-[#9a9283] mt-3 ml-7">
                        {conversation.updatedAt
                          ? new Date(conversation.updatedAt).toLocaleString()
                          : 'Previous conversation'}
                      </p>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="rounded-xl p-10 text-center border border-dashed border-[#efe8da]/15">
                  <History size={26} strokeWidth={1.4} className="mx-auto text-[#c9a15a] mb-4" />
                  <p className="kb-serif text-xl font-light">No conversations yet</p>
                  <p className="text-sm text-[#9a9283] mt-2">
                    Your previous questions will appear here.
                  </p>
                </div>
              )}
            </section>
            </>
          )}

          {/* Mobile Bottom Navigation */}
          <nav
            className="fixed bottom-0 left-0 right-0 z-50 md:hidden flex items-center justify-around gap-0 overflow-x-hidden bg-[#0e0c0a]/95 backdrop-blur border-t border-[#efe8da]/10 px-2 py-2"
            style={{
              paddingBottom: 'max(8px, env(safe-area-inset-bottom))',
              scrollbarWidth: 'none'
            }}
          >
            <button onClick={() => setActivePage('dashboard')} className={mobileNavClass('dashboard')}>
              <LayoutDashboard size={19} />
              <span className="sr-only">Dashboard</span>
            </button>

            <button onClick={() => setActivePage('chat')} className={mobileNavClass('chat')}>
              <MessageSquare size={19} />
              <span className="sr-only">Assistant</span>
            </button>

            <button onClick={() => setActivePage('projects')} className={mobileNavClass('projects')}>
              <FolderOpen size={19} />
              <span className="sr-only">Projects</span>
            </button>

            <button onClick={() => setActivePage('documents')} className={mobileNavClass('documents')}>
              <FileText size={19} />
              <span className="sr-only">Documents</span>
            </button>

            <button onClick={() => setActivePage('search')} className={mobileNavClass('search')}>
              <Search size={19} />
              <span className="sr-only">Search</span>
            </button>

            {user?.role === 'admin' && (
              <button onClick={openAnalytics} className={mobileNavClass('analytics')}>
                <Activity size={19} />
                <span className="sr-only">Analytics</span>
              </button>
            )}

            <button onClick={() => setActivePage('settings')} className={mobileNavClass('settings')}>
              <Settings size={19} />
              <span className="sr-only">Settings</span>
            </button>
          </nav>

        </main>
      </div>
    </div>
  )
}

export default App












