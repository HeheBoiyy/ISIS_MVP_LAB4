"use client"

import { Settings, User } from "lucide-react"
import { Button } from "@/components/ui/button"

interface HeaderProps {
  title?: string
  onProfileClick: () => void
  onSettingsClick: () => void
}

export function Header({ title = "CloudFiles", onProfileClick, onSettingsClick }: HeaderProps) {
  return (
    <header className="flex items-center justify-between px-4 py-3 border-b border-border">
      <h1 className="text-lg font-semibold text-foreground">{title}</h1>
      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="icon"
          onClick={onProfileClick}
          className="text-muted-foreground hover:text-foreground hover:bg-secondary"
        >
          <User className="h-5 w-5" />
          <span className="sr-only">Profile</span>
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={onSettingsClick}
          className="text-muted-foreground hover:text-foreground hover:bg-secondary"
        >
          <Settings className="h-5 w-5" />
          <span className="sr-only">Settings</span>
        </Button>
      </div>
    </header>
  )
}
