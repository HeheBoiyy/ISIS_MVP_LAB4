"use client"

import { ArrowLeft, Cloud } from "lucide-react"
import { Button } from "@/components/ui/button"

interface AboutScreenProps {
  appVersion: string
  onBack: () => void
}

export function AboutScreen({ appVersion, onBack }: AboutScreenProps) {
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
        <h1 className="text-lg font-semibold text-foreground">О приложении</h1>
      </div>

      <div className="flex-1 overflow-auto p-4">
        <div className="flex flex-col items-center justify-center py-12 space-y-6">
          {/* App Icon */}
          <div className="w-20 h-20 rounded-2xl bg-primary/20 flex items-center justify-center">
            <Cloud className="h-10 w-10 text-primary" />
          </div>
          
          {/* App Name */}
          <div className="text-center">
            <h2 className="text-xl font-semibold text-foreground">CloudFiles</h2>
            <p className="text-sm text-muted-foreground mt-1">Версия {appVersion}</p>
          </div>

          {/* Description */}
          <div className="text-center max-w-xs">
            <p className="text-sm text-muted-foreground leading-relaxed">
              Безопасное хранение и управление вашими файлами. 
              Синхронизация между устройствами и резервное копирование в облако.
            </p>
          </div>

          {/* Copyright */}
          <p className="text-xs text-muted-foreground mt-8">
            © 2026 CloudFiles. Все права защищены.
          </p>
        </div>
      </div>
    </div>
  )
}
