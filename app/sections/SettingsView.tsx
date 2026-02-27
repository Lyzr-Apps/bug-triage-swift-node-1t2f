'use client'

import React, { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { FiPlus, FiTrash2, FiSave, FiCheckCircle } from 'react-icons/fi'

interface TeamMember {
  name: string
  github: string
  components: string
}

interface SettingsViewProps {
  teamMembers: TeamMember[]
  setTeamMembers: React.Dispatch<React.SetStateAction<TeamMember[]>>
  repoOwner: string
  setRepoOwner: React.Dispatch<React.SetStateAction<string>>
  repoName: string
  setRepoName: React.Dispatch<React.SetStateAction<string>>
  slackChannel: string
  setSlackChannel: React.Dispatch<React.SetStateAction<string>>
  onSaveSettings: () => void
}

export default function SettingsView({
  teamMembers,
  setTeamMembers,
  repoOwner,
  setRepoOwner,
  repoName,
  setRepoName,
  slackChannel,
  setSlackChannel,
  onSaveSettings,
}: SettingsViewProps) {
  const [saveSuccess, setSaveSuccess] = useState(false)

  const safeMembers = Array.isArray(teamMembers) ? teamMembers : []

  const addMember = () => {
    setTeamMembers(prev => [...(Array.isArray(prev) ? prev : []), { name: '', github: '', components: '' }])
  }

  const removeMember = (index: number) => {
    setTeamMembers(prev => {
      const safe = Array.isArray(prev) ? prev : []
      return safe.filter((_, i) => i !== index)
    })
  }

  const updateMember = (index: number, field: keyof TeamMember, value: string) => {
    setTeamMembers(prev => {
      const safe = Array.isArray(prev) ? prev : []
      return safe.map((m, i) => i === index ? { ...m, [field]: value } : m)
    })
  }

  const handleSave = () => {
    onSaveSettings()
    setSaveSuccess(true)
    setTimeout(() => setSaveSuccess(false), 3000)
  }

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Save Success */}
      {saveSuccess && (
        <div className="p-3 rounded-md text-sm border bg-green-600/10 border-green-600/30 text-green-400 flex items-center gap-2">
          <FiCheckCircle className="h-4 w-4" />
          Settings saved successfully.
        </div>
      )}

      {/* GitHub Repository */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">GitHub Repository</CardTitle>
          <CardDescription>Configure the repository to triage issues from.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">Owner</Label>
              <Input
                placeholder="e.g. facebook"
                value={repoOwner}
                onChange={(e) => setRepoOwner(e.target.value)}
                className="h-9 text-sm"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">Repository</Label>
              <Input
                placeholder="e.g. react"
                value={repoName}
                onChange={(e) => setRepoName(e.target.value)}
                className="h-9 text-sm"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Slack Configuration */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Slack Configuration</CardTitle>
          <CardDescription>Set the default Slack channel for triage notifications.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Default Channel</Label>
            <Input
              placeholder="e.g. #bug-triage"
              value={slackChannel}
              onChange={(e) => setSlackChannel(e.target.value)}
              className="h-9 text-sm max-w-xs"
            />
          </div>
        </CardContent>
      </Card>

      {/* Team Roster */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base">Team Roster</CardTitle>
              <CardDescription>Manage team members for issue assignment during triage.</CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={addMember}>
              <FiPlus className="h-4 w-4 mr-1" />
              Add Member
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {safeMembers.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-sm text-muted-foreground">No team members added yet.</p>
              <p className="text-xs text-muted-foreground mt-1">
                Click &quot;Add Member&quot; to add engineers to the roster.
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>GitHub Handle</TableHead>
                  <TableHead>Components</TableHead>
                  <TableHead className="w-[60px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {safeMembers.map((member, idx) => (
                  <TableRow key={idx}>
                    <TableCell>
                      <Input
                        value={member?.name ?? ''}
                        onChange={(e) => updateMember(idx, 'name', e.target.value)}
                        placeholder="John Doe"
                        className="h-8 text-sm"
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        value={member?.github ?? ''}
                        onChange={(e) => updateMember(idx, 'github', e.target.value)}
                        placeholder="@johndoe"
                        className="h-8 text-sm"
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        value={member?.components ?? ''}
                        onChange={(e) => updateMember(idx, 'components', e.target.value)}
                        placeholder="frontend, auth, api"
                        className="h-8 text-sm"
                      />
                    </TableCell>
                    <TableCell>
                      <Button variant="ghost" size="sm" onClick={() => removeMember(idx)} className="h-8 w-8 p-0 text-muted-foreground hover:text-red-400">
                        <FiTrash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Save Button */}
      <div className="flex justify-end">
        <Button onClick={handleSave} className="bg-[hsl(212,92%,45%)] hover:bg-[hsl(212,92%,40%)] text-white">
          <FiSave className="h-4 w-4 mr-2" />
          Save Settings
        </Button>
      </div>
    </div>
  )
}
