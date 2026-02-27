'use client'

import React, { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { FiFileText, FiAlertCircle, FiCheckCircle } from 'react-icons/fi'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip,
  ResponsiveContainer, Cell
} from 'recharts'

interface SeverityDist {
  severity: string
  count: number
  percentage: number
}

interface AssignmentWorkload {
  assignee: string
  issue_count: number
  critical_count: number
  high_count: number
}

interface ComponentAnalysis {
  component: string
  issue_count: number
  top_severity: string
}

interface ReportData {
  report_title: string
  generated_at: string
  executive_summary: string
  severity_distribution: SeverityDist[]
  assignment_workload: AssignmentWorkload[]
  component_analysis: ComponentAnalysis[]
  recommendations: string[]
}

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

interface ReportsViewProps {
  reportData: ReportData | null
  triagedIssues: TriagedIssue[]
  loading: boolean
  error: string | null
  onGenerateReport: (dateFrom: string, dateTo: string) => void
}

const SEVERITY_COLORS: Record<string, string> = {
  Critical: 'hsl(3, 80%, 60%)',
  High: 'hsl(47, 82%, 55%)',
  Medium: 'hsl(212, 92%, 55%)',
  Low: 'hsl(137, 66%, 45%)',
}

const SEVERITY_BADGE_CLASSES: Record<string, string> = {
  Critical: 'bg-red-600/20 text-red-400 border-red-600/30',
  High: 'bg-yellow-600/20 text-yellow-400 border-yellow-600/30',
  Medium: 'bg-blue-600/20 text-blue-400 border-blue-600/30',
  Low: 'bg-green-600/20 text-green-400 border-green-600/30',
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
  )
}

export default function ReportsView({
  reportData,
  triagedIssues,
  loading,
  error,
  onGenerateReport,
}: ReportsViewProps) {
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const safeIssues = Array.isArray(triagedIssues) ? triagedIssues : []
  const hasTriageData = safeIssues.length > 0

  const handleGenerate = () => {
    onGenerateReport(dateFrom, dateTo)
  }

  const severityDist = Array.isArray(reportData?.severity_distribution) ? reportData.severity_distribution : []
  const workload = Array.isArray(reportData?.assignment_workload) ? reportData.assignment_workload : []
  const componentAnalysis = Array.isArray(reportData?.component_analysis) ? reportData.component_analysis : []
  const recommendations = Array.isArray(reportData?.recommendations) ? reportData.recommendations : []

  return (
    <div className="space-y-6">
      {/* Controls */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap items-end gap-4">
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">From Date</Label>
              <Input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="h-8 w-[160px] text-sm"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">To Date</Label>
              <Input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="h-8 w-[160px] text-sm"
              />
            </div>
            <Button
              onClick={handleGenerate}
              disabled={loading || !hasTriageData}
              className="bg-[hsl(212,92%,45%)] hover:bg-[hsl(212,92%,40%)] text-white h-8"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <span className="h-3 w-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Generating...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <FiFileText className="h-4 w-4" />
                  Generate Report
                </span>
              )}
            </Button>
          </div>
          {!hasTriageData && (
            <p className="text-xs text-muted-foreground mt-2">
              Run a triage first to generate reports from the results.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Error */}
      {error && (
        <div className="p-3 rounded-md text-sm border bg-red-600/10 border-red-600/30 text-red-400">
          {error}
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="space-y-4">
          <Card>
            <CardContent className="p-6">
              <Skeleton className="h-6 w-48 mb-4" />
              <Skeleton className="h-4 w-full mb-2" />
              <Skeleton className="h-4 w-3/4 mb-2" />
              <Skeleton className="h-4 w-5/6" />
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <Skeleton className="h-[200px] w-full" />
            </CardContent>
          </Card>
        </div>
      )}

      {/* Report Results */}
      {reportData && !loading && (
        <ScrollArea className="h-[calc(100vh-260px)]">
          <div className="space-y-6 pr-4">
            {/* Report Header */}
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">{reportData?.report_title ?? 'Triage Report'}</CardTitle>
                  <span className="text-xs text-muted-foreground">{reportData?.generated_at ?? ''}</span>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Executive Summary</h4>
                  {renderMarkdown(reportData?.executive_summary ?? '')}
                </div>
              </CardContent>
            </Card>

            {/* Severity Distribution Chart */}
            {severityDist.length > 0 && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Severity Distribution</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={severityDist} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(215, 22%, 18%)" />
                      <XAxis dataKey="severity" tick={{ fill: 'hsl(210, 10%, 55%)', fontSize: 12 }} axisLine={{ stroke: 'hsl(215, 22%, 18%)' }} />
                      <YAxis tick={{ fill: 'hsl(210, 10%, 55%)', fontSize: 12 }} axisLine={{ stroke: 'hsl(215, 22%, 18%)' }} allowDecimals={false} />
                      <RechartsTooltip
                        contentStyle={{
                          backgroundColor: 'hsl(215, 28%, 15%)',
                          border: '1px solid hsl(215, 22%, 18%)',
                          borderRadius: '6px',
                          color: 'hsl(210, 14%, 83%)',
                          fontSize: '12px',
                        }}
                        formatter={(value: number) => {
                          return [`${value}`, 'Count']
                        }}
                      />
                      <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                        {severityDist.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={SEVERITY_COLORS[entry?.severity ?? ''] ?? 'hsl(212, 92%, 55%)'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            )}

            {/* Assignment Workload */}
            {workload.length > 0 && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Assignment Workload</CardTitle>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Assignee</TableHead>
                        <TableHead className="text-center">Total Issues</TableHead>
                        <TableHead className="text-center">Critical</TableHead>
                        <TableHead className="text-center">High</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {workload.map((w, idx) => (
                        <TableRow key={idx}>
                          <TableCell className="font-medium text-sm">{w?.assignee ?? 'Unknown'}</TableCell>
                          <TableCell className="text-center">{w?.issue_count ?? 0}</TableCell>
                          <TableCell className="text-center">
                            <Badge variant="outline" className={SEVERITY_BADGE_CLASSES.Critical}>
                              {w?.critical_count ?? 0}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-center">
                            <Badge variant="outline" className={SEVERITY_BADGE_CLASSES.High}>
                              {w?.high_count ?? 0}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            )}

            {/* Component Analysis */}
            {componentAnalysis.length > 0 && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Component Analysis</CardTitle>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Component</TableHead>
                        <TableHead className="text-center">Issue Count</TableHead>
                        <TableHead className="text-center">Top Severity</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {componentAnalysis.map((ca, idx) => (
                        <TableRow key={idx}>
                          <TableCell className="font-medium text-sm">{ca?.component ?? 'Unknown'}</TableCell>
                          <TableCell className="text-center">{ca?.issue_count ?? 0}</TableCell>
                          <TableCell className="text-center">
                            <Badge variant="outline" className={SEVERITY_BADGE_CLASSES[ca?.top_severity ?? ''] ?? ''}>
                              {ca?.top_severity ?? 'Unknown'}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            )}

            {/* Recommendations */}
            {recommendations.length > 0 && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Recommendations</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {recommendations.map((rec, idx) => (
                      <li key={idx} className="flex items-start gap-3 text-sm">
                        <FiCheckCircle className="h-4 w-4 text-green-400 mt-0.5 flex-shrink-0" />
                        <span>{rec ?? ''}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}
          </div>
        </ScrollArea>
      )}

      {/* Empty state */}
      {!reportData && !loading && !error && (
        <Card>
          <CardContent className="py-16">
            <div className="flex flex-col items-center justify-center text-center">
              <FiFileText className="h-12 w-12 text-muted-foreground/40 mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Reports Generated</h3>
              <p className="text-sm text-muted-foreground max-w-md">
                {hasTriageData
                  ? 'Click "Generate Report" to create a comprehensive triage analysis.'
                  : 'Run a triage first, then come back to generate a detailed report.'}
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
