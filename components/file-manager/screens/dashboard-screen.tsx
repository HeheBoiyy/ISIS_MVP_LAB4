"use client"

import { HardDrive, Monitor, Clock, FileText, Upload, Download, Trash2, ChevronRight } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"

interface ActivityItem {
  id: string
  fileName: string
  action: "upload" | "download" | "delete"
  time: string
}

interface DashboardScreenProps {
  usedStorage: number
  totalStorage: number
  deviceName: string
  isDeviceOnline: boolean
  lastSyncTime: string
  recentActivity: ActivityItem[]
  onStorageClick: () => void
  onDeviceClick: () => void
  onActivityClick: (activity: ActivityItem) => void
}

export function DashboardScreen({
  usedStorage,
  totalStorage,
  deviceName,
  isDeviceOnline,
  lastSyncTime,
  recentActivity,
  onStorageClick,
  onDeviceClick,
  onActivityClick,
}: DashboardScreenProps) {
  const usedPercent = Math.round((usedStorage / totalStorage) * 100)
  const freeStorage = totalStorage - usedStorage

  const getActionIcon = (action: "upload" | "download" | "delete") => {
    switch (action) {
      case "upload":
        return <Upload className="h-4 w-4 text-primary" />
      case "download":
        return <Download className="h-4 w-4 text-blue-400" />
      case "delete":
        return <Trash2 className="h-4 w-4 text-destructive" />
    }
  }

  const getActionText = (action: "upload" | "download" | "delete") => {
    switch (action) {
      case "upload":
        return "Uploaded"
      case "download":
        return "Downloaded"
      case "delete":
        return "Deleted"
    }
  }

  return (
    <div className="px-4 py-4 space-y-4">
      {/* Storage Status Block */}
      <Card
        className="bg-card border-border cursor-pointer hover:bg-secondary/50 transition-colors"
        onClick={onStorageClick}
      >
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                <HardDrive className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h3 className="font-medium text-foreground">Storage Status</h3>
                <p className="text-xs text-muted-foreground">Cloud Storage</p>
              </div>
            </div>
            <ChevronRight className="h-5 w-5 text-muted-foreground" />
          </div>
          
          <Progress value={usedPercent} className="h-2 mb-2" />
          
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">
              Used: <span className="text-foreground">{(usedStorage / 1024).toFixed(1)} GB</span>
            </span>
            <span className="text-muted-foreground">
              Free: <span className="text-foreground">{(freeStorage / 1024).toFixed(1)} GB</span>
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Device Status Block */}
      <Card
        className="bg-card border-border cursor-pointer hover:bg-secondary/50 transition-colors"
        onClick={onDeviceClick}
      >
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center">
                <Monitor className="h-5 w-5 text-foreground" />
              </div>
              <div>
                <h3 className="font-medium text-foreground">{deviceName}</h3>
                <div className="flex items-center gap-2">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isDeviceOnline ? "bg-primary" : "bg-muted-foreground"
                    }`}
                  />
                  <span className="text-xs text-muted-foreground">
                    {isDeviceOnline ? "Online" : "Offline"}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="text-right">
                <p className="text-xs text-muted-foreground">Last sync</p>
                <p className="text-xs text-foreground">{lastSyncTime}</p>
              </div>
              <ChevronRight className="h-5 w-5 text-muted-foreground" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Recent Activity */}
      <div>
        <h2 className="text-sm font-medium text-muted-foreground mb-3 flex items-center gap-2">
          <Clock className="h-4 w-4" />
          Recent Activity
        </h2>
        <Card className="bg-card border-border">
          <CardContent className="p-0">
            {recentActivity.length === 0 ? (
              <div className="p-4 text-center text-muted-foreground text-sm">
                No recent activity
              </div>
            ) : (
              <div className="divide-y divide-border">
                {recentActivity.map((activity) => (
                  <div
                    key={activity.id}
                    className="flex items-center gap-3 p-3 hover:bg-secondary/50 transition-colors cursor-pointer"
                    onClick={() => onActivityClick(activity)}
                  >
                    <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center">
                      <FileText className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">
                        {activity.fileName}
                      </p>
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        {getActionIcon(activity.action)}
                        <span>{getActionText(activity.action)}</span>
                      </div>
                    </div>
                    <div className="text-xs text-muted-foreground">{activity.time}</div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
