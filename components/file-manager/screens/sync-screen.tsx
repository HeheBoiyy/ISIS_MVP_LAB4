"use client"

import { useCallback, useEffect, useState } from "react"
import { ArrowLeft, Monitor, Clock, RefreshCw, Download, Upload, Trash2, RotateCcw, X, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { createClient } from "@/lib/supabase/client"
import { useBackups, type Backup } from "@/hooks/use-backups"

interface SyncScreenProps {
  onBack: () => void
}

function formatLastSync(dateString?: string | null): string {
  if (!dateString) return "Нет синхронизаций"

  const date = new Date(dateString)
  const diffMs = Date.now() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)

  if (diffMins < 1) return "Только что"
  if (diffMins < 60) return `${diffMins} мин назад`
  if (diffHours < 24) return `${diffHours} ч назад`

  return date.toLocaleString("ru-RU", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

export function SyncScreen({ onBack }: SyncScreenProps) {
  const supabase = createClient()
  const { backups, createBackup, deleteBackup, refresh: refreshBackups } = useBackups()

  const [isAgentConnected, setIsAgentConnected] = useState(false)
  const [agentDeviceName, setAgentDeviceName] = useState("ПК-агент")
  const [lastSyncTime, setLastSyncTime] = useState("Нет синхронизаций")
  const [autoSync, setAutoSync] = useState(false)
  const [isSyncing, setIsSyncing] = useState(false)
  const [isCreatingBackup, setIsCreatingBackup] = useState(false)
  const [showConnectionDetails, setShowConnectionDetails] = useState(false)
  const [selectedBackup, setSelectedBackup] = useState<Backup | null>(null)
  const [pcDeviceId, setPcDeviceId] = useState<string | null>(null)
  const [totalSyncedFiles, setTotalSyncedFiles] = useState(0)

  const loadSyncData = useCallback(async () => {
    const { data: authData } = await supabase.auth.getUser()
    const user = authData.user

    if (!user) {
      setIsAgentConnected(false)
      setAutoSync(false)
      setLastSyncTime("Нет синхронизаций")
      setTotalSyncedFiles(0)
      setPcDeviceId(null)
      return
    }

    const { data: pcDevices } = await supabase
      .from("devices")
      .select("device_id, device_name")
      .eq("user_id", user.id)
      .eq("device_type", "pc")
      .order("last_seen", { ascending: false })
      .limit(1)

    const pcDevice = pcDevices?.[0]
    setPcDeviceId(pcDevice?.device_id || null)
    setAgentDeviceName(pcDevice?.device_name || "ПК-агент")

    if (!pcDevice) {
      setIsAgentConnected(false)
      setAutoSync(false)
    } else {
      const { data: agent } = await supabase
        .from("agents")
        .select("agent_id, status")
        .eq("device_id", pcDevice.device_id)
        .maybeSingle()

      const isRunning = agent?.status === "running"
      setIsAgentConnected(isRunning)
      setAutoSync(isRunning)
    }

    const [{ data: syncTask }, { count }] = await Promise.all([
      supabase
        .from("sync_tasks")
        .select("finished_at")
        .eq("user_id", user.id)
        .eq("status", "done")
        .order("finished_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from("transfers")
        .select("transfer_id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .eq("status", "done"),
    ])

    setLastSyncTime(formatLastSync(syncTask?.finished_at))
    setTotalSyncedFiles(count || 0)
  }, [supabase])

  useEffect(() => {
    loadSyncData()
  }, [loadSyncData])

  const createCompletedSyncTask = async () => {
    const { data: authData } = await supabase.auth.getUser()
    const user = authData.user
    if (!user) return

    const startedAt = new Date().toISOString()
    const { data: task } = await supabase
      .from("sync_tasks")
      .insert({
        user_id: user.id,
        status: "pending",
        started_at: startedAt,
      })
      .select("sync_id")
      .single()

    if (task?.sync_id) {
      await supabase
        .from("sync_tasks")
        .update({
          status: "done",
          finished_at: new Date().toISOString(),
        })
        .eq("sync_id", task.sync_id)
    }
  }

  const handleManualSync = async () => {
    if (!isAgentConnected) return

    setIsSyncing(true)
    await createCompletedSyncTask()
    await loadSyncData()
    setIsSyncing(false)
  }

  const handleAutoSyncToggle = async (checked: boolean) => {
    setAutoSync(checked)
    if (!pcDeviceId) return

    await supabase
      .from("agents")
      .update({ status: checked ? "running" : "stopped" })
      .eq("device_id", pcDeviceId)

    await loadSyncData()
  }

  const handleCreateBackup = async () => {
    setIsCreatingBackup(true)
    await createBackup()
    await createCompletedSyncTask()
    await refreshBackups()
    await loadSyncData()
    setIsCreatingBackup(false)
  }

  const handleRestoreBackup = async (_backup: Backup) => {
    setSelectedBackup(null)
    await createCompletedSyncTask()
    await loadSyncData()
  }

  const handleDeleteBackup = async (backup: Backup) => {
    await deleteBackup(backup.id)
    setSelectedBackup(null)
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-3 px-4 py-3 border-b border-border">
        <Button
          variant="ghost"
          size="icon"
          onClick={onBack}
          className="text-muted-foreground"
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h1 className="text-lg font-semibold text-foreground">Синхронизация и резервное копирование</h1>
      </div>

      <div className="flex-1 overflow-auto p-4 space-y-6">
        <div>
          <h2 className="text-sm font-medium text-muted-foreground mb-3">Статус синхронизации</h2>
          <Card
            className="bg-card border-border cursor-pointer hover:bg-secondary/50 transition-colors"
            onClick={() => setShowConnectionDetails(true)}
          >
            <CardContent className="p-4">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                  <Monitor className="h-6 w-6 text-primary" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-foreground">{agentDeviceName}</span>
                    <div
                      className={`w-2 h-2 rounded-full ${
                        isAgentConnected ? "bg-green-500" : "bg-red-500"
                      }`}
                    />
                    <span className="text-sm text-muted-foreground">
                      {isAgentConnected ? "Подключен" : "Отключен"}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 mt-1 text-sm text-muted-foreground">
                    <Clock className="h-3.5 w-3.5" />
                    <span>Последняя синхронизация: {lastSyncTime}</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div>
          <h2 className="text-sm font-medium text-muted-foreground mb-3">Управление синхронизацией</h2>
          <Card className="bg-card border-border">
            <CardContent className="p-4 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <RefreshCw className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="font-medium text-foreground">Автоматическая синхронизация</p>
                    <p className="text-sm text-muted-foreground">Синхронизировать файлы автоматически</p>
                  </div>
                </div>
                <Switch checked={autoSync} onCheckedChange={handleAutoSyncToggle} />
              </div>

              <Button
                onClick={handleManualSync}
                disabled={isSyncing || !isAgentConnected}
                className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
              >
                {isSyncing ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Синхронизация...
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4 mr-2" />
                    Запустить синхронизацию
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </div>

        <div>
          <h2 className="text-sm font-medium text-muted-foreground mb-3">Резервное копирование</h2>
          <Card className="bg-card border-border">
            <CardContent className="p-4 space-y-4">
              <Button
                onClick={handleCreateBackup}
                disabled={isCreatingBackup}
                variant="outline"
                className="w-full border-border text-foreground hover:bg-secondary"
              >
                {isCreatingBackup ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Создание копии...
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4 mr-2" />
                    Создать резервную копию
                  </>
                )}
              </Button>

              {backups.length > 0 && (
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">Последние резервные копии</p>
                  {backups.map((backup: Backup) => (
                    <div
                      key={backup.id}
                      onClick={() => setSelectedBackup(backup)}
                      className="flex items-center gap-3 p-3 rounded-lg bg-secondary/50 cursor-pointer hover:bg-secondary transition-colors"
                    >
                      <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                        <Download className="h-5 w-5 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-foreground truncate">{backup.name}</p>
                        <p className="text-xs text-muted-foreground">{backup.date}</p>
                      </div>
                      <span className="text-sm text-muted-foreground">{backup.size}</span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {showConnectionDetails && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-end">
          <div className="bg-card w-full rounded-t-2xl border-t border-border animate-in slide-in-from-bottom">
            <div className="flex items-center justify-between p-4 border-b border-border">
              <h2 className="text-lg font-semibold text-foreground">Информация о соединении</h2>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShowConnectionDetails(false)}
                className="text-muted-foreground"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
            <div className="p-4 space-y-4">
              <div className="flex items-center justify-between py-2">
                <span className="text-muted-foreground">Статус</span>
                <div className="flex items-center gap-2">
                  <div
                    className={`w-2 h-2 rounded-full ${
                      isAgentConnected ? "bg-green-500" : "bg-red-500"
                    }`}
                  />
                  <span className="font-medium text-foreground">
                    {isAgentConnected ? "Подключен" : "Отключен"}
                  </span>
                </div>
              </div>
              <div className="flex items-center justify-between py-2">
                <span className="text-muted-foreground">Устройство</span>
                <span className="font-medium text-foreground">{agentDeviceName}</span>
              </div>
              <div className="flex items-center justify-between py-2">
                <span className="text-muted-foreground">IP-адрес</span>
                <span className="font-medium text-foreground">Не определен</span>
              </div>
              <div className="flex items-center justify-between py-2">
                <span className="text-muted-foreground">Последняя синхронизация</span>
                <span className="font-medium text-foreground">{lastSyncTime}</span>
              </div>
              <div className="flex items-center justify-between py-2">
                <span className="text-muted-foreground">Синхронизировано файлов</span>
                <span className="font-medium text-foreground">{totalSyncedFiles}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {selectedBackup && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-end">
          <div className="bg-card w-full rounded-t-2xl border-t border-border animate-in slide-in-from-bottom">
            <div className="flex items-center justify-between p-4 border-b border-border">
              <div>
                <h2 className="text-lg font-semibold text-foreground">{selectedBackup.name}</h2>
                <p className="text-sm text-muted-foreground">{selectedBackup.date}</p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setSelectedBackup(null)}
                className="text-muted-foreground"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
            <div className="p-4 space-y-3">
              <Button
                onClick={() => handleRestoreBackup(selectedBackup)}
                className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
              >
                <RotateCcw className="h-4 w-4 mr-2" />
                Восстановить
              </Button>
              <Button
                onClick={() => handleDeleteBackup(selectedBackup)}
                variant="outline"
                className="w-full border-destructive text-destructive hover:bg-destructive/10"
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Удалить
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
