"use client"

import { ArrowLeft, Shield, Cloud, User, Monitor, Info, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"

interface SettingsScreenProps {
  userName: string
  isAgentConnected: boolean
  appVersion: string
  onBack: () => void
  onSecurityClick: () => void
  onSyncClick: () => void
  onAccountClick: () => void
  onAboutClick: () => void
}

export function SettingsScreen({
  userName,
  isAgentConnected,
  appVersion,
  onBack,
  onSecurityClick,
  onSyncClick,
  onAccountClick,
  onAboutClick,
}: SettingsScreenProps) {
  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-border">
        <Button
          variant="ghost"
          size="icon"
          onClick={onBack}
          className="text-muted-foreground"
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h1 className="text-lg font-semibold text-foreground">Настройки</h1>
      </div>

      <div className="flex-1 overflow-auto p-4 space-y-6">
        {/* Settings Categories */}
        <div>
          <h2 className="text-sm font-medium text-muted-foreground mb-3">Категории настроек</h2>
          <div className="space-y-2">
            {/* Security */}
            <button
              onClick={onSecurityClick}
              className="w-full flex items-center justify-between p-4 rounded-xl bg-secondary hover:bg-secondary/80 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Shield className="h-5 w-5 text-primary" />
                </div>
                <div className="text-left">
                  <p className="text-sm font-medium text-foreground">Безопасность</p>
                  <p className="text-xs text-muted-foreground">Защита данных и доступа</p>
                </div>
              </div>
              <ChevronRight className="h-5 w-5 text-muted-foreground" />
            </button>

            {/* Sync & Backup */}
            <button
              onClick={onSyncClick}
              className="w-full flex items-center justify-between p-4 rounded-xl bg-secondary hover:bg-secondary/80 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Cloud className="h-5 w-5 text-primary" />
                </div>
                <div className="text-left">
                  <p className="text-sm font-medium text-foreground">Синхронизация и резервное копирование</p>
                  <p className="text-xs text-muted-foreground">Управление данными в облаке</p>
                </div>
              </div>
              <ChevronRight className="h-5 w-5 text-muted-foreground" />
            </button>
          </div>
        </div>

        {/* Account Info Block */}
        <div>
          <h2 className="text-sm font-medium text-muted-foreground mb-3">Информация об аккаунте</h2>
          <button
            onClick={onAccountClick}
            className="w-full flex items-center justify-between p-4 rounded-xl bg-secondary hover:bg-secondary/80 transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center">
                <User className="h-6 w-6 text-primary" />
              </div>
              <div className="text-left">
                <p className="text-sm font-medium text-foreground">{userName}</p>
                <div className="flex items-center gap-2 mt-1">
                  <Monitor className="h-3 w-3 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">ПК-агент:</span>
                  <span className={`text-xs font-medium ${isAgentConnected ? "text-primary" : "text-destructive"}`}>
                    {isAgentConnected ? "Подключён" : "Отключён"}
                  </span>
                  <div className={`w-2 h-2 rounded-full ${isAgentConnected ? "bg-primary" : "bg-destructive"}`} />
                </div>
              </div>
            </div>
            <ChevronRight className="h-5 w-5 text-muted-foreground" />
          </button>
        </div>

        {/* App Info Block */}
        <div>
          <h2 className="text-sm font-medium text-muted-foreground mb-3">Информация о приложении</h2>
          <div className="rounded-xl bg-secondary p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Версия приложения</span>
              <span className="text-sm font-medium text-foreground">{appVersion}</span>
            </div>
            <div className="border-t border-border pt-3">
              <button
                onClick={onAboutClick}
                className="w-full flex items-center justify-between hover:opacity-80 transition-opacity"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Info className="h-4 w-4 text-primary" />
                  </div>
                  <span className="text-sm font-medium text-foreground">О приложении</span>
                </div>
                <ChevronRight className="h-5 w-5 text-muted-foreground" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
