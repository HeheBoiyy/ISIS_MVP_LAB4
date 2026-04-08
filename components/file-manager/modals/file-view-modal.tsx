"use client"

import { X, FileText, FileImage, FileVideo, FileArchive, Download, Share2, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { FileItem } from "../recent-files"

interface FileViewModalProps {
  file: FileItem | null
  isOpen: boolean
  onClose: () => void
  onDelete: () => void
}

const fileIcons = {
  document: FileText,
  image: FileImage,
  video: FileVideo,
  archive: FileArchive,
}

const fileIconColors = {
  document: "text-blue-400",
  image: "text-green-400",
  video: "text-red-400",
  archive: "text-yellow-400",
}

export function FileViewModal({ file, isOpen, onClose, onDelete }: FileViewModalProps) {
  if (!isOpen || !file) return null

  const Icon = fileIcons[file.type]
  const iconColor = fileIconColors[file.type]

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-background/80 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-t-2xl bg-card border-t border-x border-border p-6 animate-in slide-in-from-bottom-10">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-foreground">File Details</h2>
          <Button variant="ghost" size="icon" onClick={onClose} className="text-muted-foreground">
            <X className="h-5 w-5" />
          </Button>
        </div>
        
        {/* File Preview */}
        <div className="flex flex-col items-center py-8 mb-6 rounded-lg bg-secondary">
          <div className="w-20 h-20 rounded-xl bg-card flex items-center justify-center mb-4">
            <Icon className={`h-10 w-10 ${iconColor}`} />
          </div>
          <h3 className="text-base font-medium text-foreground text-center mb-1">{file.name}</h3>
          <p className="text-sm text-muted-foreground capitalize">{file.type}</p>
          <p className="text-xs text-muted-foreground mt-1">{file.date}</p>
        </div>
        
        {/* Actions */}
        <div className="grid grid-cols-3 gap-3">
          <Button variant="outline" className="flex flex-col items-center gap-2 h-auto py-4 border-border text-foreground hover:bg-secondary">
            <Download className="h-5 w-5 text-primary" />
            <span className="text-xs">Download</span>
          </Button>
          <Button variant="outline" className="flex flex-col items-center gap-2 h-auto py-4 border-border text-foreground hover:bg-secondary">
            <Share2 className="h-5 w-5 text-primary" />
            <span className="text-xs">Share</span>
          </Button>
          <Button 
            variant="outline" 
            className="flex flex-col items-center gap-2 h-auto py-4 border-border text-destructive hover:bg-destructive/10"
            onClick={onDelete}
          >
            <Trash2 className="h-5 w-5" />
            <span className="text-xs">Delete</span>
          </Button>
        </div>
      </div>
    </div>
  )
}
