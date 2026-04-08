"use client"

import { FileText, FileImage, FileVideo, FileArchive, MoreVertical } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

export interface FileItem {
  id: string
  name: string
  type: "document" | "image" | "video" | "archive"
  date: string
  folderId?: string
}

interface RecentFilesProps {
  files: FileItem[]
  onFileClick: (file: FileItem) => void
  onEditFile: (file: FileItem) => void
  onDeleteFile: (file: FileItem) => void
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

export function RecentFiles({ files, onFileClick, onEditFile, onDeleteFile }: RecentFilesProps) {
  return (
    <div className="px-4 py-4">
      <h2 className="text-sm font-medium text-muted-foreground mb-3">Recent Files</h2>
      <div className="space-y-2">
        {files.map((file) => {
          const Icon = fileIcons[file.type]
          const iconColor = fileIconColors[file.type]
          
          return (
            <div
              key={file.id}
              className="flex items-center gap-3 p-3 rounded-lg bg-card border border-border hover:bg-secondary/50 cursor-pointer transition-colors"
              onClick={() => onFileClick(file)}
            >
              <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center">
                <Icon className={`h-5 w-5 ${iconColor}`} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground truncate">{file.name}</p>
                <p className="text-xs text-muted-foreground">{file.date}</p>
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground">
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="bg-popover border-border">
                  <DropdownMenuItem 
                    onClick={(e) => { e.stopPropagation(); onEditFile(file) }}
                    className="text-foreground focus:bg-secondary focus:text-foreground"
                  >
                    Edit
                  </DropdownMenuItem>
                  <DropdownMenuItem 
                    onClick={(e) => { e.stopPropagation(); onDeleteFile(file) }}
                    className="text-destructive focus:bg-destructive/10 focus:text-destructive"
                  >
                    Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )
        })}
      </div>
    </div>
  )
}
