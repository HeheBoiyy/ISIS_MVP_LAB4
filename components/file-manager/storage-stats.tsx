"use client"

import { HardDrive } from "lucide-react"
import { Progress } from "@/components/ui/progress"

interface StorageStatsProps {
  totalFiles: number
  usedStorage: number
  totalStorage: number
  onClick: () => void
}

export function StorageStats({ totalFiles, usedStorage, totalStorage, onClick }: StorageStatsProps) {
  const usagePercentage = (usedStorage / totalStorage) * 100
  const usedGB = (usedStorage / 1024).toFixed(1)
  const totalGB = (totalStorage / 1024).toFixed(0)
  
  return (
    <div className="px-4 py-4">
      <div 
        className="p-4 rounded-lg bg-card border border-border hover:bg-secondary/50 cursor-pointer transition-colors"
        onClick={onClick}
      >
        <div className="flex items-center gap-3 mb-3">
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
            <HardDrive className="h-5 w-5 text-primary" />
          </div>
          <div>
            <p className="text-sm font-medium text-foreground">Storage</p>
            <p className="text-xs text-muted-foreground">{totalFiles} files saved</p>
          </div>
        </div>
        <Progress value={usagePercentage} className="h-2 mb-2" />
        <p className="text-xs text-muted-foreground">
          {usedGB} GB of {totalGB} GB used
        </p>
      </div>
    </div>
  )
}
