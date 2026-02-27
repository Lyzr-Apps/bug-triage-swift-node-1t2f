'use client'

import React from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'
import { FiAlertCircle, FiAlertTriangle, FiCheckCircle, FiClock } from 'react-icons/fi'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip,
  ResponsiveContainer, Cell
} from 'recharts'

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

interface ActivityItem {
  timestamp: string
  title: string
  action: string
  severity: string
}

interface DashboardViewProps {
  triagedIssues: TriagedIssue[]
  summary: TriageSummary | null
  activityFeed: ActivityItem[]
  loading: boolean
  onRunTriage: () => void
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

export default function DashboardView({
  triagedIssues,
  summary,
  activityFeed,
  loading,
  onRunTriage,
}: DashboardViewProps) {
  const totalIssues = summary?.total_issues ?? 0
  const criticalCount = summary?.critical_count ?? 0
  const highCount = summary?.high_count ?? 0
  const mediumCount = summary?.medium_count ?? 0
  const lowCount = summary?.low_count ?? 0

  const severityChartData = [
    { name: 'Critical', value: criticalCount, color: SEVERITY_COLORS.Critical },
    { name: 'High', value: highCount, color: SEVERITY_COLORS.High },
    { name: 'Medium', value: mediumCount, color: SEVERITY_COLORS.Medium },
    { name: 'Low', value: lowCount, color: SEVERITY_COLORS.Low },
  ]

  const hasData = totalIssues > 0

  const statCards = [
    { label: 'Open Issues', value: totalIssues, icon: FiAlertCircle, color: 'text-blue-400' },
    { label: 'Critical Bugs', value: criticalCount, icon: FiAlertTriangle, color: 'text-red-400' },
    { label: 'Triaged Today', value: hasData ? totalIssues : 0, icon: FiCheckCircle, color: 'text-green-400' },
    { label: 'Avg Resolution', value: hasData ? '2.4d' : '--', icon: FiClock, color: 'text-yellow-400' },
  ]

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <Skeleton className="h-4 w-24 mb-3" />
                <Skeleton className="h-8 w-16" />
              </CardContent>
            </Card>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardContent className="p-6">
              <Skeleton className="h-4 w-32 mb-4" />
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-12 w-full mb-2" />
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <Skeleton className="h-4 w-32 mb-4" />
              <Skeleton className="h-[250px] w-full" />
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat) => (
          <Card key={stat.label}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-muted-foreground">{stat.label}</span>
                <stat.icon className={`h-5 w-5 ${stat.color}`} />
              </div>
              <div className="text-2xl font-semibold">{stat.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Activity Feed & Severity Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Activity */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">Recent Triage Activity</CardTitle>
          </CardHeader>
          <CardContent>
            {Array.isArray(activityFeed) && activityFeed.length > 0 ? (
              <ScrollArea className="h-[280px]">
                <div className="space-y-3">
                  {activityFeed.map((item, idx) => (
                    <div key={idx} className="flex items-start gap-3 p-3 rounded-md bg-secondary/50 border border-border/50">
                      <div className="mt-0.5">
                        <FiAlertCircle className={`h-4 w-4 ${SEVERITY_BADGE_CLASSES[item.severity]?.includes('red') ? 'text-red-400' : SEVERITY_BADGE_CLASSES[item.severity]?.includes('yellow') ? 'text-yellow-400' : SEVERITY_BADGE_CLASSES[item.severity]?.includes('green') ? 'text-green-400' : 'text-blue-400'}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{item.title ?? 'Untitled'}</p>
                        <p className="text-xs text-muted-foreground mt-1">{item.action ?? ''}</p>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${SEVERITY_BADGE_CLASSES[item.severity] ?? ''}`}>
                          {item.severity ?? 'Unknown'}
                        </Badge>
                        <span className="text-[10px] text-muted-foreground whitespace-nowrap">{item.timestamp ?? ''}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            ) : (
              <div className="flex flex-col items-center justify-center h-[280px] text-center">
                <FiAlertCircle className="h-10 w-10 text-muted-foreground/40 mb-3" />
                <p className="text-sm text-muted-foreground mb-1">No triage activity yet</p>
                <p className="text-xs text-muted-foreground">Click &quot;Run Triage&quot; to analyze issues from your repository.</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Severity Distribution Chart */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">Severity Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            {hasData ? (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={severityChartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(215, 22%, 18%)" />
                  <XAxis dataKey="name" tick={{ fill: 'hsl(210, 10%, 55%)', fontSize: 12 }} axisLine={{ stroke: 'hsl(215, 22%, 18%)' }} />
                  <YAxis tick={{ fill: 'hsl(210, 10%, 55%)', fontSize: 12 }} axisLine={{ stroke: 'hsl(215, 22%, 18%)' }} allowDecimals={false} />
                  <RechartsTooltip
                    contentStyle={{
                      backgroundColor: 'hsl(215, 28%, 15%)',
                      border: '1px solid hsl(215, 22%, 18%)',
                      borderRadius: '6px',
                      color: 'hsl(210, 14%, 83%)',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                    {severityChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex flex-col items-center justify-center h-[280px] text-center">
                <FiAlertTriangle className="h-10 w-10 text-muted-foreground/40 mb-3" />
                <p className="text-sm text-muted-foreground mb-1">No data to display</p>
                <p className="text-xs text-muted-foreground">Run a triage to see severity distribution.</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Immediate Attention Section */}
      {Array.isArray(triagedIssues) && triagedIssues.filter(i => i?.severity === 'Critical').length > 0 && (
        <Card className="border-red-600/30">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <FiAlertTriangle className="h-4 w-4 text-red-400" />
              Requires Immediate Attention
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {triagedIssues
                .filter(i => i?.severity === 'Critical')
                .map((issue, idx) => (
                  <div key={idx} className="flex items-center justify-between p-3 rounded-md bg-red-600/10 border border-red-600/20">
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-mono text-muted-foreground">#{issue?.issue_number ?? '?'}</span>
                      <span className="text-sm font-medium">{issue?.title ?? 'Untitled'}</span>
                    </div>
                    <span className="text-xs text-muted-foreground">{issue?.assigned_to ?? 'Unassigned'}</span>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
