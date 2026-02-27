'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
  DialogDescription, DialogFooter, DialogClose
} from '@/components/ui/dialog'
import {
  FiGitBranch, FiAlertCircle, FiAlertTriangle, FiSettings,
  FiBarChart2, FiClock, FiList, FiPlay, FiSend,
  FiXCircle
} from 'react-icons/fi'

import DashboardView from './sections/DashboardView'
import TriageResultsView from './sections/TriageResultsView'
import ReportsView from './sections/ReportsView'
import SettingsView from './sections/SettingsView'

// ---- AGENT IDS ----
const TRIAGE_COORDINATOR_ID = '69a1f40423280dbe33411545'
const SLACK_NOTIFIER_ID = '69a1f42200dc36bcc425ad21'
const TRIAGE_REPORT_ID = '69a1f422ebc206737aa09752'

// ---- TYPES ----
interface TriagedIssue {
  issue_number: number
  title: string
  severity: string
  component: string
  assigned_to: string
  reporter: string
  rationale: string
  labels: string[]
  created_at: string
  status: string
}

interface TriageSummary {
  total_issues: number
  critical_count: number
  high_count: number
  medium_count: number
  low_count: number
  triage_timestamp: string
}

interface ReportData {
  report_title: string
  generated_at: string
  executive_summary: string
  severity_distribution: { severity: string; count: number; percentage: number }[]
  assignment_workload: { assignee: string; issue_count: number; critical_count: number; high_count: number }[]
  component_analysis: { component: string; issue_count: number; top_severity: string }[]
  recommendations: string[]
}

interface TeamMember {
  name: string
  github: string
  components: string
}

interface ActivityItem {
  timestamp: string
  title: string
  action: string
  severity: string
}

// ---- ERROR BOUNDARY ----
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ---- SAMPLE DATA ----
const SAMPLE_ISSUES: TriagedIssue[] = [
  {
    issue_number: 1042,
    title: 'Memory leak in WebSocket connection handler',
    severity: 'Critical',
    component: 'Backend',
    assigned_to: 'Sarah Chen',
    reporter: 'devops-bot',
    rationale: 'Production servers showing increasing memory usage over time. Correlated with WebSocket connections that are not properly closed.',
    labels: ['bug', 'memory-leak', 'production'],
    created_at: '2024-01-15T10:30:00Z',
    status: 'Open',
  },
  {
    issue_number: 1038,
    title: 'Authentication token refresh fails silently',
    severity: 'Critical',
    component: 'Auth',
    assigned_to: 'Mike Johnson',
    reporter: 'qa-team',
    rationale: 'Users are being logged out unexpectedly. The token refresh mechanism fails without any error notification to the user.',
    labels: ['bug', 'auth', 'ux'],
    created_at: '2024-01-14T14:22:00Z',
    status: 'Open',
  },
  {
    issue_number: 1035,
    title: 'Dashboard charts render incorrectly on Safari',
    severity: 'High',
    component: 'Frontend',
    assigned_to: 'Lisa Park',
    reporter: 'user-feedback',
    rationale: 'Multiple user reports of broken chart rendering on Safari 17+. Likely related to CSS grid compatibility issues.',
    labels: ['bug', 'safari', 'charts'],
    created_at: '2024-01-13T09:15:00Z',
    status: 'Open',
  },
  {
    issue_number: 1029,
    title: 'API rate limiting not applied to batch endpoints',
    severity: 'High',
    component: 'API',
    assigned_to: 'Sarah Chen',
    reporter: 'security-scan',
    rationale: 'Batch endpoints bypass the rate limiter middleware. Could allow abuse of the system through bulk requests.',
    labels: ['security', 'api', 'rate-limiting'],
    created_at: '2024-01-12T16:45:00Z',
    status: 'In Progress',
  },
  {
    issue_number: 1024,
    title: 'Search results pagination off-by-one error',
    severity: 'Medium',
    component: 'Frontend',
    assigned_to: 'Lisa Park',
    reporter: 'qa-team',
    rationale: 'Last page of search results shows duplicate items from previous page. Pagination offset calculation has an off-by-one error.',
    labels: ['bug', 'search', 'pagination'],
    created_at: '2024-01-11T11:00:00Z',
    status: 'Open',
  },
]

const SAMPLE_SUMMARY: TriageSummary = {
  total_issues: 5,
  critical_count: 2,
  high_count: 2,
  medium_count: 1,
  low_count: 0,
  triage_timestamp: '2024-01-15T12:00:00Z',
}

const SAMPLE_ACTIVITY: ActivityItem[] = [
  { timestamp: '2 min ago', title: 'Memory leak in WebSocket connection handler', action: 'Triaged as Critical, assigned to Sarah Chen', severity: 'Critical' },
  { timestamp: '2 min ago', title: 'Authentication token refresh fails silently', action: 'Triaged as Critical, assigned to Mike Johnson', severity: 'Critical' },
  { timestamp: '3 min ago', title: 'Dashboard charts render incorrectly on Safari', action: 'Triaged as High, assigned to Lisa Park', severity: 'High' },
  { timestamp: '3 min ago', title: 'API rate limiting not applied to batch endpoints', action: 'Triaged as High, assigned to Sarah Chen', severity: 'High' },
  { timestamp: '4 min ago', title: 'Search results pagination off-by-one error', action: 'Triaged as Medium, assigned to Lisa Park', severity: 'Medium' },
]

const SAMPLE_REPORT: ReportData = {
  report_title: 'Weekly Triage Report - January 15, 2024',
  generated_at: '2024-01-15T12:00:00Z',
  executive_summary: 'This week saw 5 new issues triaged, with 2 classified as **Critical** requiring immediate attention. The Backend and Auth components are the primary areas of concern. Memory management and authentication reliability should be prioritized.\n\nOverall team workload is balanced, with Sarah Chen carrying the highest critical issue load.',
  severity_distribution: [
    { severity: 'Critical', count: 2, percentage: 40 },
    { severity: 'High', count: 2, percentage: 40 },
    { severity: 'Medium', count: 1, percentage: 20 },
    { severity: 'Low', count: 0, percentage: 0 },
  ],
  assignment_workload: [
    { assignee: 'Sarah Chen', issue_count: 2, critical_count: 1, high_count: 1 },
    { assignee: 'Mike Johnson', issue_count: 1, critical_count: 1, high_count: 0 },
    { assignee: 'Lisa Park', issue_count: 2, critical_count: 0, high_count: 1 },
  ],
  component_analysis: [
    { component: 'Backend', issue_count: 1, top_severity: 'Critical' },
    { component: 'Auth', issue_count: 1, top_severity: 'Critical' },
    { component: 'Frontend', issue_count: 2, top_severity: 'High' },
    { component: 'API', issue_count: 1, top_severity: 'High' },
  ],
  recommendations: [
    'Prioritize the WebSocket memory leak fix - it is impacting production stability.',
    'Implement proper error handling for token refresh to prevent silent user logouts.',
    'Consider adding Safari-specific testing to the CI pipeline.',
    'Apply rate limiting middleware to all batch API endpoints.',
    'Schedule a team review of pagination logic across all list endpoints.',
  ],
}

// ---- NAV ITEMS ----
const NAV_ITEMS = [
  { id: 'dashboard' as const, label: 'Dashboard', icon: FiBarChart2 },
  { id: 'results' as const, label: 'Triage Results', icon: FiList },
  { id: 'reports' as const, label: 'Reports', icon: FiAlertCircle },
  { id: 'settings' as const, label: 'Settings', icon: FiSettings },
]

type NavId = 'dashboard' | 'results' | 'reports' | 'settings'

// ---- AGENTS INFO ----
const AGENTS = [
  { id: TRIAGE_COORDINATOR_ID, name: 'Triage Coordinator', purpose: 'Fetches and categorizes GitHub issues' },
  { id: SLACK_NOTIFIER_ID, name: 'Slack Notifier', purpose: 'Posts triage results to Slack channels' },
  { id: TRIAGE_REPORT_ID, name: 'Report Generator', purpose: 'Creates detailed triage analysis reports' },
]

// ---- SAFE PARSE HELPER ----
function safeParse(data: unknown): Record<string, unknown> {
  if (typeof data === 'string') {
    try {
      const parsed = JSON.parse(data)
      return typeof parsed === 'object' && parsed !== null ? parsed : {}
    } catch {
      return {}
    }
  }
  if (typeof data === 'object' && data !== null) {
    return data as Record<string, unknown>
  }
  return {}
}

// ---- MAIN PAGE ----
export default function Page() {
  // Navigation
  const [activeTab, setActiveTab] = useState<NavId>('dashboard')

  // Sample data toggle
  const [sampleMode, setSampleMode] = useState(false)

  // Triage state
  const [triagedIssues, setTriagedIssues] = useState<TriagedIssue[]>([])
  const [triageSummary, setTriageSummary] = useState<TriageSummary | null>(null)
  const [activityFeed, setActivityFeed] = useState<ActivityItem[]>([])
  const [triageLoading, setTriageLoading] = useState(false)
  const [triageError, setTriageError] = useState<string | null>(null)

  // Slack state
  const [slackLoading, setSlackLoading] = useState(false)
  const [slackMessage, setSlackMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Report state
  const [reportData, setReportData] = useState<ReportData | null>(null)
  const [reportLoading, setReportLoading] = useState(false)
  const [reportError, setReportError] = useState<string | null>(null)

  // Settings state
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([
    { name: 'Sarah Chen', github: '@sarahchen', components: 'backend, api' },
    { name: 'Mike Johnson', github: '@mikej', components: 'auth, security' },
    { name: 'Lisa Park', github: '@lisapark', components: 'frontend, ui' },
  ])
  const [repoOwner, setRepoOwner] = useState('')
  const [repoName, setRepoName] = useState('')
  const [slackChannel, setSlackChannel] = useState('#bug-triage')

  // Modal state
  const [showTriageModal, setShowTriageModal] = useState(false)
  const [showSlackModal, setShowSlackModal] = useState(false)
  const [triageRepoOwner, setTriageRepoOwner] = useState('')
  const [triageRepoName, setTriageRepoName] = useState('')
  const [slackChannelInput, setSlackChannelInput] = useState('')

  // Agent activity
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  // Last triage timestamp
  const [lastTriageTime, setLastTriageTime] = useState<string | null>(null)

  // Notification count
  const [notifCount, setNotifCount] = useState(0)

  // Load settings from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem('bug-triage-settings')
      if (saved) {
        const parsed = JSON.parse(saved)
        if (Array.isArray(parsed?.teamMembers)) setTeamMembers(parsed.teamMembers)
        if (parsed?.repoOwner) setRepoOwner(parsed.repoOwner)
        if (parsed?.repoName) setRepoName(parsed.repoName)
        if (parsed?.slackChannel) setSlackChannel(parsed.slackChannel)
      }
    } catch {
      // ignore parse errors
    }
  }, [])

  // Sample mode effect
  useEffect(() => {
    if (sampleMode) {
      setTriagedIssues(SAMPLE_ISSUES)
      setTriageSummary(SAMPLE_SUMMARY)
      setActivityFeed(SAMPLE_ACTIVITY)
      setReportData(SAMPLE_REPORT)
      setLastTriageTime('Jan 15, 2024, 12:00 PM')
      setNotifCount(2)
    } else {
      setTriagedIssues([])
      setTriageSummary(null)
      setActivityFeed([])
      setReportData(null)
      setLastTriageTime(null)
      setNotifCount(0)
    }
  }, [sampleMode])

  // Save settings
  const saveSettings = useCallback(() => {
    try {
      localStorage.setItem('bug-triage-settings', JSON.stringify({
        teamMembers,
        repoOwner,
        repoName,
        slackChannel,
      }))
    } catch {
      // ignore
    }
  }, [teamMembers, repoOwner, repoName, slackChannel])

  // ---- RUN TRIAGE ----
  const handleRunTriage = useCallback(async () => {
    if (!triageRepoOwner.trim() || !triageRepoName.trim()) return

    setShowTriageModal(false)
    setTriageLoading(true)
    setTriageError(null)
    setActiveAgentId(TRIAGE_COORDINATOR_ID)

    const safeTeam = Array.isArray(teamMembers) ? teamMembers : []
    const teamInfo = safeTeam
      .filter(m => m?.name)
      .map(m => `${m.name} (${m.github}) - specializes in: ${m.components}`)
      .join('\n')

    const message = `Triage all open issues from the GitHub repository ${triageRepoOwner.trim()}/${triageRepoName.trim()}.\n\nTeam roster for assignment:\n${teamInfo || 'No team members configured.'}\n\nPlease categorize each issue by severity (Critical, High, Medium, Low), identify the component, and assign to the most appropriate team member.`

    try {
      const result = await callAIAgent(message, TRIAGE_COORDINATOR_ID)
      if (result?.success) {
        const data = safeParse(result?.response?.result)

        const issues = Array.isArray(data?.triaged_issues) ? data.triaged_issues as TriagedIssue[] : []
        const summary = data?.summary ? data.summary as TriageSummary : null

        setTriagedIssues(issues)
        setTriageSummary(summary)
        setLastTriageTime(new Date().toLocaleString())
        setNotifCount(summary?.critical_count ?? 0)

        // Build activity feed
        const activities: ActivityItem[] = issues.map((issue) => ({
          timestamp: 'Just now',
          title: (issue as TriagedIssue)?.title ?? 'Untitled',
          action: `Triaged as ${(issue as TriagedIssue)?.severity ?? 'Unknown'}, assigned to ${(issue as TriagedIssue)?.assigned_to ?? 'Unassigned'}`,
          severity: (issue as TriagedIssue)?.severity ?? 'Medium',
        }))
        setActivityFeed(activities)

        setActiveTab('results')
      } else {
        setTriageError(result?.error ?? 'Failed to run triage. Please try again.')
      }
    } catch (err) {
      setTriageError(err instanceof Error ? err.message : 'Network error during triage.')
    } finally {
      setTriageLoading(false)
      setActiveAgentId(null)
    }
  }, [triageRepoOwner, triageRepoName, teamMembers])

  // ---- POST TO SLACK ----
  const handlePostToSlack = useCallback(() => {
    setSlackChannelInput(slackChannel || '#bug-triage')
    setShowSlackModal(true)
  }, [slackChannel])

  const handleConfirmSlack = useCallback(async () => {
    if (!slackChannelInput.trim()) return

    setShowSlackModal(false)
    setSlackLoading(true)
    setSlackMessage(null)
    setActiveAgentId(SLACK_NOTIFIER_ID)

    const safeIssues = Array.isArray(triagedIssues) ? triagedIssues : []
    const summary = triageSummary

    const issuesSummary = safeIssues.map(i =>
      `- #${i?.issue_number ?? '?'} [${i?.severity ?? 'Unknown'}] ${i?.title ?? 'Untitled'} (assigned: ${i?.assigned_to ?? 'Unassigned'})`
    ).join('\n')

    const message = `Post the following triage results to Slack channel "${slackChannelInput.trim()}":\n\nTriage Summary:\n- Total Issues: ${summary?.total_issues ?? safeIssues.length}\n- Critical: ${summary?.critical_count ?? 0}\n- High: ${summary?.high_count ?? 0}\n- Medium: ${summary?.medium_count ?? 0}\n- Low: ${summary?.low_count ?? 0}\n\nIssues:\n${issuesSummary}`

    try {
      const result = await callAIAgent(message, SLACK_NOTIFIER_ID)
      if (result?.success) {
        const data = safeParse(result?.response?.result)
        const posted = (data?.issues_posted as number) ?? safeIssues.length
        setSlackMessage({
          type: 'success',
          text: `Successfully posted ${posted} issues to ${(data?.channel as string) ?? slackChannelInput.trim()}.`,
        })
      } else {
        setSlackMessage({
          type: 'error',
          text: result?.error ?? 'Failed to post to Slack. Please try again.',
        })
      }
    } catch (err) {
      setSlackMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Network error posting to Slack.',
      })
    } finally {
      setSlackLoading(false)
      setActiveAgentId(null)
    }
  }, [slackChannelInput, triagedIssues, triageSummary])

  // ---- GENERATE REPORT ----
  const handleGenerateReport = useCallback(async (dateFrom: string, dateTo: string) => {
    setReportLoading(true)
    setReportError(null)
    setActiveAgentId(TRIAGE_REPORT_ID)

    const safeIssues = Array.isArray(triagedIssues) ? triagedIssues : []
    const issuesData = safeIssues.map(i => ({
      issue_number: i?.issue_number,
      title: i?.title,
      severity: i?.severity,
      component: i?.component,
      assigned_to: i?.assigned_to,
      status: i?.status,
    }))

    const dateFilter = dateFrom || dateTo
      ? `\nDate range: ${dateFrom || 'any'} to ${dateTo || 'any'}`
      : ''

    const message = `Generate a comprehensive triage report from the following triaged issues data:${dateFilter}\n\nIssues:\n${JSON.stringify(issuesData, null, 2)}\n\nPlease include: executive summary, severity distribution with percentages, assignment workload analysis, component analysis, and actionable recommendations.`

    try {
      const result = await callAIAgent(message, TRIAGE_REPORT_ID)
      if (result?.success) {
        const data = safeParse(result?.response?.result) as unknown as ReportData
        setReportData(data)
      } else {
        setReportError(result?.error ?? 'Failed to generate report. Please try again.')
      }
    } catch (err) {
      setReportError(err instanceof Error ? err.message : 'Network error generating report.')
    } finally {
      setReportLoading(false)
      setActiveAgentId(null)
    }
  }, [triagedIssues])

  // ---- OPEN TRIAGE MODAL ----
  const openTriageModal = useCallback(() => {
    setTriageRepoOwner(repoOwner)
    setTriageRepoName(repoName)
    setShowTriageModal(true)
  }, [repoOwner, repoName])

  const safeTeamMembers = Array.isArray(teamMembers) ? teamMembers : []
  const safeTriagedIssues = Array.isArray(triagedIssues) ? triagedIssues : []

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground flex">
        {/* ---- LEFT SIDEBAR ---- */}
        <aside className="w-60 flex-shrink-0 border-r border-border bg-[hsl(215,28%,10%)] flex flex-col">
          {/* Logo area */}
          <div className="p-4 border-b border-border">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-md bg-[hsl(212,92%,45%)] flex items-center justify-center">
                <FiGitBranch className="h-4 w-4 text-white" />
              </div>
              <div>
                <h1 className="text-sm font-semibold">Bug Triage</h1>
                <p className="text-[10px] text-muted-foreground">Assistant</p>
              </div>
            </div>
          </div>

          {/* Nav items */}
          <nav className="flex-1 p-3 space-y-1">
            {NAV_ITEMS.map(item => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors ${activeTab === item.id ? 'bg-[hsl(215,22%,16%)] text-foreground font-medium' : 'text-muted-foreground hover:bg-[hsl(215,22%,16%)]/50 hover:text-foreground'}`}
              >
                <item.icon className="h-4 w-4 flex-shrink-0" />
                <span>{item.label}</span>
                {item.id === 'results' && safeTriagedIssues.length > 0 && (
                  <Badge variant="secondary" className="ml-auto text-[10px] px-1.5 py-0 h-5">
                    {safeTriagedIssues.length}
                  </Badge>
                )}
              </button>
            ))}
          </nav>

          {/* Agent Status */}
          <div className="p-3 border-t border-border">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-2 px-1">Agents</p>
            <div className="space-y-1.5">
              {AGENTS.map(agent => (
                <div key={agent.id} className="flex items-center gap-2 px-2 py-1.5 rounded text-xs">
                  <div className={`h-1.5 w-1.5 rounded-full flex-shrink-0 ${activeAgentId === agent.id ? 'bg-green-400 animate-pulse' : 'bg-muted-foreground/40'}`} />
                  <div className="min-w-0">
                    <p className={`truncate ${activeAgentId === agent.id ? 'text-foreground font-medium' : 'text-muted-foreground'}`}>
                      {agent.name}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </aside>

        {/* ---- MAIN CONTENT ---- */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* ---- TOP HEADER ---- */}
          <header className="h-14 border-b border-border bg-[hsl(215,28%,10%)] flex items-center justify-between px-6 flex-shrink-0">
            <div className="flex items-center gap-4">
              <h2 className="text-base font-semibold">
                {activeTab === 'dashboard' && 'Dashboard'}
                {activeTab === 'results' && 'Triage Results'}
                {activeTab === 'reports' && 'Reports'}
                {activeTab === 'settings' && 'Settings'}
              </h2>
              {lastTriageTime && (
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <FiClock className="h-3 w-3" />
                  Last triage: {lastTriageTime}
                </span>
              )}
            </div>
            <div className="flex items-center gap-4">
              {/* Sample Data Toggle */}
              <div className="flex items-center gap-2">
                <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer">Sample Data</Label>
                <Switch
                  id="sample-toggle"
                  checked={sampleMode}
                  onCheckedChange={setSampleMode}
                />
              </div>

              {/* Notification badge */}
              {notifCount > 0 && (
                <div className="relative">
                  <FiAlertTriangle className="h-5 w-5 text-muted-foreground" />
                  <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-red-500 text-[10px] text-white flex items-center justify-center font-medium">
                    {notifCount}
                  </span>
                </div>
              )}

              {/* Run Triage Button */}
              {activeTab === 'dashboard' && (
                <Button
                  onClick={openTriageModal}
                  disabled={triageLoading}
                  className="bg-[hsl(212,92%,45%)] hover:bg-[hsl(212,92%,40%)] text-white h-8 text-sm"
                >
                  {triageLoading ? (
                    <span className="flex items-center gap-2">
                      <span className="h-3 w-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Running...
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <FiPlay className="h-3 w-3" />
                      Run Triage
                    </span>
                  )}
                </Button>
              )}
            </div>
          </header>

          {/* ---- PAGE CONTENT ---- */}
          <main className="flex-1 overflow-y-auto p-6">
            {/* Global Error */}
            {triageError && activeTab === 'dashboard' && (
              <div className="mb-4 p-3 rounded-md text-sm border bg-red-600/10 border-red-600/30 text-red-400 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FiXCircle className="h-4 w-4 flex-shrink-0" />
                  <span>{triageError}</span>
                </div>
                <Button variant="ghost" size="sm" onClick={() => setTriageError(null)} className="text-red-400 hover:text-red-300 h-6 px-2 text-xs">
                  Dismiss
                </Button>
              </div>
            )}

            {activeTab === 'dashboard' && (
              <DashboardView
                triagedIssues={triagedIssues}
                summary={triageSummary}
                activityFeed={activityFeed}
                loading={triageLoading}
                onRunTriage={openTriageModal}
              />
            )}

            {activeTab === 'results' && (
              <TriageResultsView
                triagedIssues={triagedIssues}
                loading={triageLoading}
                onPostToSlack={handlePostToSlack}
                slackLoading={slackLoading}
                slackMessage={slackMessage}
                teamMembers={teamMembers}
              />
            )}

            {activeTab === 'reports' && (
              <ReportsView
                reportData={reportData}
                triagedIssues={triagedIssues}
                loading={reportLoading}
                error={reportError}
                onGenerateReport={handleGenerateReport}
              />
            )}

            {activeTab === 'settings' && (
              <SettingsView
                teamMembers={teamMembers}
                setTeamMembers={setTeamMembers}
                repoOwner={repoOwner}
                setRepoOwner={setRepoOwner}
                repoName={repoName}
                setRepoName={setRepoName}
                slackChannel={slackChannel}
                setSlackChannel={setSlackChannel}
                onSaveSettings={saveSettings}
              />
            )}
          </main>
        </div>

        {/* ---- RUN TRIAGE MODAL ---- */}
        <Dialog open={showTriageModal} onOpenChange={setShowTriageModal}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Run Triage</DialogTitle>
              <DialogDescription>
                Enter the GitHub repository to analyze for open issues.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div className="space-y-1">
                <Label className="text-sm">Repository Owner *</Label>
                <Input
                  placeholder="e.g. facebook"
                  value={triageRepoOwner}
                  onChange={(e) => setTriageRepoOwner(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-sm">Repository Name *</Label>
                <Input
                  placeholder="e.g. react"
                  value={triageRepoName}
                  onChange={(e) => setTriageRepoName(e.target.value)}
                />
              </div>
              <div className="rounded-md bg-secondary/50 p-3">
                <p className="text-xs text-muted-foreground mb-1.5 font-medium">Team Members ({safeTeamMembers.length})</p>
                {safeTeamMembers.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No team members configured. Go to Settings to add.</p>
                ) : (
                  <div className="space-y-1">
                    {safeTeamMembers.map((m, i) => (
                      <p key={i} className="text-xs">
                        {m?.name ?? 'Unknown'} <span className="text-muted-foreground">({m?.github ?? 'N/A'}) - {m?.components ?? 'N/A'}</span>
                      </p>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline" size="sm">Cancel</Button>
              </DialogClose>
              <Button
                onClick={handleRunTriage}
                disabled={!triageRepoOwner.trim() || !triageRepoName.trim()}
                className="bg-[hsl(212,92%,45%)] hover:bg-[hsl(212,92%,40%)] text-white"
                size="sm"
              >
                <FiPlay className="h-3 w-3 mr-1" />
                Start Triage
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* ---- SLACK MODAL ---- */}
        <Dialog open={showSlackModal} onOpenChange={setShowSlackModal}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Post to Slack</DialogTitle>
              <DialogDescription>
                Send the triage results to a Slack channel.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div className="space-y-1">
                <Label className="text-sm">Slack Channel *</Label>
                <Input
                  placeholder="#bug-triage"
                  value={slackChannelInput}
                  onChange={(e) => setSlackChannelInput(e.target.value)}
                />
              </div>
              <div className="rounded-md bg-secondary/50 p-3">
                <p className="text-xs text-muted-foreground">
                  This will post a summary of {safeTriagedIssues.length} triaged issues to the specified channel.
                </p>
              </div>
            </div>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline" size="sm">Cancel</Button>
              </DialogClose>
              <Button
                onClick={handleConfirmSlack}
                disabled={!slackChannelInput.trim()}
                className="bg-[hsl(212,92%,45%)] hover:bg-[hsl(212,92%,40%)] text-white"
                size="sm"
              >
                <FiSend className="h-3 w-3 mr-1" />
                Post to Slack
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </ErrorBoundary>
  )
}
