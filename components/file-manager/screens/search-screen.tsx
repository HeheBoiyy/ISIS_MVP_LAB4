"use client"

import { useState } from "react"
import { Search, FileText, FileImage, FileVideo, FileArchive, MoreVertical } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { FileItem } from "../recent-files"

interface SearchScreenProps {
  allFiles: FileItem[]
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

export function SearchScreen({ allFiles, onFileClick, onEditFile, onDeleteFile }: SearchScreenProps) {
  const [query, setQuery] = useState("")
  
  const filteredFiles = query.trim()
    ? allFiles.filter(file => 
        file.name.toLowerCase().includes(query.toLowerCase())
      )
    : []

  return (
    <div className="px-4 py-4">
      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search files..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="pl-10 bg-secondary border-border text-foreground placeholder:text-muted-foreground"
        />
      </div>
      
      {query.trim() ? (
        <div className="space-y-2">
          {filteredFiles.length > 0 ? (
            filteredFiles.map((file) => {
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
            })
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <Search className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No files found for &ldquo;{query}&rdquo;</p>
            </div>
          )}
        </div>
      ) : (
        <div className="text-center py-12 text-muted-foreground">
          <Search className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>Start typing to search files</p>
        </div>
      )}
    </div>
  )
}
