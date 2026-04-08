"use client"

import { Plus, Upload, Search, LayoutDashboard } from "lucide-react"
import { Button } from "@/components/ui/button"

interface QuickActionsProps {
  onAddFile: () => void
  onUploadFile: () => void
  onSearch: () => void
  onDashboard: () => void
}

export function QuickActions({ onAddFile, onUploadFile, onSearch, onDashboard }: QuickActionsProps) {
  return (
    <div className="px-4 py-4">
      <h2 className="text-sm font-medium text-muted-foreground mb-3">Quick Actions</h2>
      <div className="grid grid-cols-4 gap-3">
        <Button
          onClick={onAddFile}
          className="flex flex-col items-center gap-2 h-auto py-4 bg-secondary hover:bg-secondary/80 text-foreground"
        >
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
            <Plus className="h-5 w-5 text-primary" />
          </div>
          <span className="text-xs">Add File</span>
        </Button>
        <Button
          onClick={onUploadFile}
          className="flex flex-col items-center gap-2 h-auto py-4 bg-secondary hover:bg-secondary/80 text-foreground"
        >
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
            <Upload className="h-5 w-5 text-primary" />
          </div>
          <span className="text-xs">Upload</span>
        </Button>
        <Button
          onClick={onSearch}
          className="flex flex-col items-center gap-2 h-auto py-4 bg-secondary hover:bg-secondary/80 text-foreground"
        >
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
            <Search className="h-5 w-5 text-primary" />
          </div>
          <span className="text-xs">Search</span>
        </Button>
        <Button
          onClick={onDashboard}
          className="flex flex-col items-center gap-2 h-auto py-4 bg-secondary hover:bg-secondary/80 text-foreground"
        >
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
            <LayoutDashboard className="h-5 w-5 text-primary" />
          </div>
          <span className="text-xs">Dashboard</span>
        </Button>
      </div>
    </div>
  )
}
