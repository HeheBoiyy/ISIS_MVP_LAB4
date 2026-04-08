"use client"

import { useState } from "react"
import { X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

interface AddFileModalProps {
  isOpen: boolean
  onClose: () => void
  onAdd: (name: string, type: "document" | "image" | "video" | "archive") => Promise<boolean> | boolean
}

export function AddFileModal({ isOpen, onClose, onAdd }: AddFileModalProps) {
  const [name, setName] = useState("")
  const [type, setType] = useState<"document" | "image" | "video" | "archive">("document")

  if (!isOpen) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (name.trim()) {
      const added = await onAdd(name.trim(), type)
      if (!added) {
        window.alert("Не удалось добавить файл. Проверьте подключение к Supabase и Anonymous sign-in.")
        return
      }
      setName("")
      setType("document")
      onClose()
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-background/80 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-t-2xl bg-card border-t border-x border-border p-6 animate-in slide-in-from-bottom-10">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-foreground">Add New File</h2>
          <Button variant="ghost" size="icon" onClick={onClose} className="text-muted-foreground">
            <X className="h-5 w-5" />
          </Button>
        </div>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="fileName" className="text-foreground">File Name</Label>
            <Input
              id="fileName"
              placeholder="Enter file name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="bg-secondary border-border text-foreground placeholder:text-muted-foreground"
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="fileType" className="text-foreground">File Type</Label>
            <Select value={type} onValueChange={(v) => setType(v as typeof type)}>
              <SelectTrigger className="bg-secondary border-border text-foreground">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-popover border-border">
                <SelectItem value="document">Document</SelectItem>
                <SelectItem value="image">Image</SelectItem>
                <SelectItem value="video">Video</SelectItem>
                <SelectItem value="archive">Archive</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <Button type="submit" className="w-full bg-primary text-primary-foreground hover:bg-primary/90">
            Add File
          </Button>
        </form>
      </div>
    </div>
  )
}
