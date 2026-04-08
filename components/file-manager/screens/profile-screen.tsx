"use client"

import { User, Mail, HardDrive, FileText, Settings, LogOut, ChevronRight } from "lucide-react"
import { Progress } from "@/components/ui/progress"

interface ProfileScreenProps {
  userName: string
  userEmail: string
  totalFiles: number
  usedStorage: number
  totalStorage: number
  onSettingsClick: () => void
}

export function ProfileScreen({ userName, userEmail, totalFiles, usedStorage, totalStorage, onSettingsClick }: ProfileScreenProps) {
  const usagePercentage = (usedStorage / totalStorage) * 100
  const usedGB = (usedStorage / 1024).toFixed(1)
  const totalGB = (totalStorage / 1024).toFixed(0)

  return (
    <div className="px-4 py-4">
      {/* Profile Header */}
      <div className="flex flex-col items-center py-6">
        <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mb-4">
          <User className="h-10 w-10 text-primary" />
        </div>
        <h2 className="text-lg font-semibold text-foreground">{userName}</h2>
        <p className="text-sm text-muted-foreground flex items-center gap-1">
          <Mail className="h-3 w-3" />
          {userEmail}
        </p>
      </div>

      {/* Storage Card */}
      <div className="p-4 rounded-lg bg-card border border-border mb-4">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
            <HardDrive className="h-5 w-5 text-primary" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium text-foreground">Storage Usage</p>
            <p className="text-xs text-muted-foreground">{usedGB} GB of {totalGB} GB</p>
          </div>
        </div>
        <Progress value={usagePercentage} className="h-2" />
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="p-4 rounded-lg bg-card border border-border text-center">
          <FileText className="h-6 w-6 text-primary mx-auto mb-2" />
          <p className="text-xl font-semibold text-foreground">{totalFiles}</p>
          <p className="text-xs text-muted-foreground">Total Files</p>
        </div>
        <div className="p-4 rounded-lg bg-card border border-border text-center">
          <HardDrive className="h-6 w-6 text-primary mx-auto mb-2" />
          <p className="text-xl font-semibold text-foreground">{usedGB} GB</p>
          <p className="text-xs text-muted-foreground">Used Space</p>
        </div>
      </div>

      {/* Menu Items */}
      <div className="space-y-2">
        <button 
          onClick={onSettingsClick}
          className="w-full flex items-center gap-3 p-3 rounded-lg bg-card border border-border hover:bg-secondary/50 transition-colors"
        >
          <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center">
            <Settings className="h-5 w-5 text-muted-foreground" />
          </div>
          <span className="flex-1 text-left text-sm font-medium text-foreground">Settings</span>
          <ChevronRight className="h-4 w-4 text-muted-foreground" />
        </button>
        <button 
          className="w-full flex items-center gap-3 p-3 rounded-lg bg-card border border-border hover:bg-secondary/50 transition-colors"
        >
          <div className="w-10 h-10 rounded-lg bg-destructive/10 flex items-center justify-center">
            <LogOut className="h-5 w-5 text-destructive" />
          </div>
          <span className="flex-1 text-left text-sm font-medium text-destructive">Log Out</span>
        </button>
      </div>
    </div>
  )
}
