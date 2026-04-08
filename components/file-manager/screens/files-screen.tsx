"use client"

import { FileText, FileImage, FileVideo, FileArchive, MoreVertical, ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { FileItem } from "../recent-files"
import type { Category } from "../categories"

interface FilesScreenProps {
  files: FileItem[]
  selectedCategory: Category | null
  onBack: () => void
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

export function FilesScreen({ files, selectedCategory, onBack, onFileClick, onEditFile, onDeleteFile }: FilesScreenProps) {
  return (
    <div className="px-4 py-4">
      <div className="flex items-center gap-3 mb-4">
        {selectedCategory && (
          <Button variant="ghost" size="icon" onClick={onBack} className="text-muted-foreground">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        )}
        <h2 className="text-lg font-semibold text-foreground">
          {selectedCategory ? selectedCategory.name : "All Files"}
        </h2>
      </div>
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
        {files.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            <p>No files found</p>
          </div>
        )}
      </div>
    </div>
  )
}
