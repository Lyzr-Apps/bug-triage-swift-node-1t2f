'use client'

import React, { useState, useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'
import { FiAlertCircle, FiChevronDown, FiChevronUp, FiFilter, FiSearch } from 'react-icons/fi'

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

interface TriageResultsViewProps {
  triagedIssues: TriagedIssue[]
  loading: boolean
  onPostToSlack: () => void
  slackLoading: boolean
  slackMessage: { type: 'success' | 'error'; text: string } | null
  teamMembers: { name: string; github: string; components: string }[]
}

const SEVERITY_BADGE_CLASSES: Record<string, string> = {
  Critical: 'bg-red-600/20 text-red-400 border-red-600/30',
  High: 'bg-yellow-600/20 text-yellow-400 border-yellow-600/30',
  Medium: 'bg-blue-600/20 text-blue-400 border-blue-600/30',
  Low: 'bg-green-600/20 text-green-400 border-green-600/30',
}

const SEVERITY_ORDER: Record<string, number> = {
  Critical: 0,
  High: 1,
  Medium: 2,
  Low: 3,
}

export default function TriageResultsView({
  triagedIssues,
  loading,
  onPostToSlack,
  slackLoading,
  slackMessage,
  teamMembers,
}: TriageResultsViewProps) {
  const [severityFilter, setSeverityFilter] = useState<string>('all')
  const [componentFilter, setComponentFilter] = useState<string>('all')
  const [assigneeFilter, setAssigneeFilter] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [expandedRow, setExpandedRow] = useState<number | null>(null)

  const safeIssues = Array.isArray(triagedIssues) ? triagedIssues : []

  const uniqueComponents = useMemo(() => {
    const comps = new Set<string>()
    safeIssues.forEach(i => { if (i?.component) comps.add(i.component) })
    return Array.from(comps)
  }, [safeIssues])

  const uniqueAssignees = useMemo(() => {
    const assignees = new Set<string>()
    safeIssues.forEach(i => { if (i?.assigned_to) assignees.add(i.assigned_to) })
    return Array.from(assignees)
  }, [safeIssues])

  const filteredIssues = useMemo(() => {
    return safeIssues
      .filter(issue => {
        if (severityFilter !== 'all' && issue?.severity !== severityFilter) return false
        if (componentFilter !== 'all' && issue?.component !== componentFilter) return false
        if (assigneeFilter !== 'all' && issue?.assigned_to !== assigneeFilter) return false
        if (searchQuery) {
          const q = searchQuery.toLowerCase()
          const titleMatch = (issue?.title ?? '').toLowerCase().includes(q)
          const numMatch = String(issue?.issue_number ?? '').includes(q)
          if (!titleMatch && !numMatch) return false
        }
        return true
      })
      .sort((a, b) => (SEVERITY_ORDER[a?.severity ?? 'Low'] ?? 4) - (SEVERITY_ORDER[b?.severity ?? 'Low'] ?? 4))
  }, [safeIssues, severityFilter, componentFilter, assigneeFilter, searchQuery])

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-full" />
        <Card>
          <CardContent className="p-6">
            {[1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-12 w-full mb-2" />
            ))}
          </CardContent>
        </Card>
      </div>
    )
  }

  if (safeIssues.length === 0) {
    return (
      <Card>
        <CardContent className="py-16">
          <div className="flex flex-col items-center justify-center text-center">
            <FiAlertCircle className="h-12 w-12 text-muted-foreground/40 mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Issues Triaged Yet</h3>
            <p className="text-sm text-muted-foreground max-w-md">
              Go to the Dashboard and click &quot;Run Triage&quot; to fetch and categorize issues from your GitHub repository.
            </p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      {/* Inline messages */}
      {slackMessage && (
        <div className={`p-3 rounded-md text-sm border ${slackMessage.type === 'success' ? 'bg-green-600/10 border-green-600/30 text-green-400' : 'bg-red-600/10 border-red-600/30 text-red-400'}`}>
          {slackMessage.text}
        </div>
      )}

      {/* Filter Bar */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 flex-1 min-w-[200px]">
              <FiSearch className="h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by title or issue #..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-8 text-sm"
              />
            </div>
            <div className="flex items-center gap-2">
              <FiFilter className="h-4 w-4 text-muted-foreground" />
              <Select value={severityFilter} onValueChange={setSeverityFilter}>
                <SelectTrigger className="h-8 w-[130px] text-sm">
                  <SelectValue placeholder="Severity" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Severity</SelectItem>
                  <SelectItem value="Critical">Critical</SelectItem>
                  <SelectItem value="High">High</SelectItem>
                  <SelectItem value="Medium">Medium</SelectItem>
                  <SelectItem value="Low">Low</SelectItem>
                </SelectContent>
              </Select>
              <Select value={componentFilter} onValueChange={setComponentFilter}>
                <SelectTrigger className="h-8 w-[140px] text-sm">
                  <SelectValue placeholder="Component" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Components</SelectItem>
                  {uniqueComponents.map(c => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={assigneeFilter} onValueChange={setAssigneeFilter}>
                <SelectTrigger className="h-8 w-[140px] text-sm">
                  <SelectValue placeholder="Assignee" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Assignees</SelectItem>
                  {uniqueAssignees.map(a => (
                    <SelectItem key={a} value={a}>{a}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button
              variant="default"
              size="sm"
              onClick={onPostToSlack}
              disabled={slackLoading}
              className="bg-[hsl(212,92%,45%)] hover:bg-[hsl(212,92%,40%)] text-white ml-auto"
            >
              {slackLoading ? (
                <span className="flex items-center gap-2">
                  <span className="h-3 w-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Posting...
                </span>
              ) : (
                'Post to Slack'
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Results Count */}
      <div className="flex items-center justify-between">
        <span className="text-sm text-muted-foreground">
          Showing {filteredIssues.length} of {safeIssues.length} issues
        </span>
      </div>

      {/* Issues Table */}
      <Card>
        <ScrollArea className="h-[calc(100vh-320px)]">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[80px]">Issue #</TableHead>
                <TableHead>Title</TableHead>
                <TableHead className="w-[100px]">Severity</TableHead>
                <TableHead className="w-[120px]">Component</TableHead>
                <TableHead className="w-[130px]">Assigned To</TableHead>
                <TableHead className="w-[100px]">Status</TableHead>
                <TableHead className="w-[80px]">Labels</TableHead>
                <TableHead className="w-[40px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredIssues.map((issue, idx) => (
                <React.Fragment key={issue?.issue_number ?? idx}>
                  <TableRow
                    className="cursor-pointer"
                    onClick={() => setExpandedRow(expandedRow === idx ? null : idx)}
                  >
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      #{issue?.issue_number ?? '?'}
                    </TableCell>
                    <TableCell className="font-medium text-sm max-w-[300px] truncate">
                      {issue?.title ?? 'Untitled'}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={`text-xs ${SEVERITY_BADGE_CLASSES[issue?.severity ?? ''] ?? ''}`}>
                        {issue?.severity ?? 'Unknown'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">{issue?.component ?? '--'}</TableCell>
                    <TableCell className="text-sm">{issue?.assigned_to ?? 'Unassigned'}</TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="text-xs">
                        {issue?.status ?? 'Open'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1 flex-wrap">
                        {Array.isArray(issue?.labels) && issue.labels.slice(0, 2).map((label, li) => (
                          <Badge key={li} variant="outline" className="text-[10px] px-1 py-0">
                            {label}
                          </Badge>
                        ))}
                        {Array.isArray(issue?.labels) && (issue?.labels?.length ?? 0) > 2 && (
                          <Badge variant="outline" className="text-[10px] px-1 py-0">
                            +{(issue?.labels?.length ?? 0) - 2}
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      {expandedRow === idx ? (
                        <FiChevronUp className="h-4 w-4 text-muted-foreground" />
                      ) : (
                        <FiChevronDown className="h-4 w-4 text-muted-foreground" />
                      )}
                    </TableCell>
                  </TableRow>
                  {expandedRow === idx && (
                    <TableRow>
                      <TableCell colSpan={8} className="bg-secondary/30">
                        <div className="p-4 space-y-3">
                          <div>
                            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Rationale</span>
                            <p className="text-sm mt-1">{issue?.rationale ?? 'No rationale provided.'}</p>
                          </div>
                          <div className="flex gap-6 text-sm">
                            <div>
                              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Reporter</span>
                              <p className="mt-1">{issue?.reporter ?? 'Unknown'}</p>
                            </div>
                            <div>
                              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Created</span>
                              <p className="mt-1">{issue?.created_at ?? '--'}</p>
                            </div>
                            <div>
                              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">All Labels</span>
                              <div className="mt-1 flex gap-1 flex-wrap">
                                {Array.isArray(issue?.labels) && issue.labels.map((label, li) => (
                                  <Badge key={li} variant="outline" className="text-xs">{label}</Badge>
                                ))}
                                {(!Array.isArray(issue?.labels) || issue.labels.length === 0) && (
                                  <span className="text-muted-foreground">None</span>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </React.Fragment>
              ))}
            </TableBody>
          </Table>
        </ScrollArea>
      </Card>
    </div>
  )
}
