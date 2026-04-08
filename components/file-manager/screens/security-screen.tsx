"use client"

import { useCallback, useEffect, useState } from "react"
import { ArrowLeft, Smartphone, Monitor, LogOut, ChevronRight, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { createClient } from "@/lib/supabase/client"

interface Device {
  id: string
  sessionId: string
  name: string
  type: "mobile" | "desktop"
  location: string
  lastActive: string
  isCurrent: boolean
}

interface SecurityScreenProps {
  onBack: () => void
}

function formatLastActive(dateString?: string | null): string {
  if (!dateString) return "Нет данных"

  const date = new Date(dateString)
  const diffMs = Date.now() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  if (diffMins < 1) return "Сейчас активен"
  if (diffMins < 60) return `${diffMins} мин назад`
  if (diffHours < 24) return `${diffHours} ч назад`
  if (diffDays === 1) return "Вчера"

  return date.toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" })
}

export function SecurityScreen({ onBack }: SecurityScreenProps) {
  const [pinEnabled, setPinEnabled] = useState(false)
  const [biometricEnabled, setBiometricEnabled] = useState(false)
  const [showPinForm, setShowPinForm] = useState(false)
  const [showPasswordForm, setShowPasswordForm] = useState(false)
  const [showDeviceInfo, setShowDeviceInfo] = useState<Device | null>(null)
  const [pinCode, setPinCode] = useState("")
  const [confirmPinCode, setConfirmPinCode] = useState("")
  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [devices, setDevices] = useState<Device[]>([])
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)

  const supabase = createClient()

  const loadSecurityData = useCallback(async () => {
    const { data: authData } = await supabase.auth.getUser()
    const user = authData.user

    if (!user) {
      setCurrentUserId(null)
      setDevices([])
      setPinEnabled(false)
      setBiometricEnabled(false)
      return
    }

    setCurrentUserId(user.id)

    const [{ data: security }, { data: sessions }] = await Promise.all([
      supabase
        .from("security_settings")
        .select("pin_enabled, biometric_enabled")
        .eq("user_id", user.id)
        .maybeSingle(),
      supabase
        .from("sessions")
        .select("session_id, created_at, expires_at, device_id, devices(device_name, device_type, last_seen)")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
    ])

    setPinEnabled(Boolean(security?.pin_enabled))
    setBiometricEnabled(Boolean(security?.biometric_enabled))

    const mappedDevices: Device[] = (sessions || []).map((session: any, index: number) => {
      const device = Array.isArray(session.devices) ? session.devices[0] : session.devices
      const rawType = device?.device_type as string | undefined

      return {
        id: session.device_id,
        sessionId: session.session_id,
        name: device?.device_name || "Неизвестное устройство",
        type: rawType === "mobile" ? "mobile" : "desktop",
        location: "Не определено",
        lastActive: formatLastActive(device?.last_seen || session.created_at),
        isCurrent: index === 0,
      }
    })

    setDevices(mappedDevices)
  }, [supabase])

  useEffect(() => {
    loadSecurityData()
  }, [loadSecurityData])

  const upsertSecurity = async (patch: { pin_enabled?: boolean; biometric_enabled?: boolean; pin_hash?: string | null }) => {
    if (!currentUserId) return

    await supabase
      .from("security_settings")
      .upsert(
        {
          user_id: currentUserId,
          pin_enabled: patch.pin_enabled ?? pinEnabled,
          biometric_enabled: patch.biometric_enabled ?? biometricEnabled,
          pin_hash: patch.pin_hash,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" },
      )

    await loadSecurityData()
  }

  const handlePinToggle = async (checked: boolean) => {
    if (checked) {
      setShowPinForm(true)
      return
    }

    setPinEnabled(false)
    await upsertSecurity({ pin_enabled: false, pin_hash: null })
  }

  const handleBiometricToggle = async (checked: boolean) => {
    setBiometricEnabled(checked)
    await upsertSecurity({ biometric_enabled: checked })
  }

  const handlePinSubmit = async () => {
    if (pinCode.length !== 4 || pinCode !== confirmPinCode) return

    setPinEnabled(true)
    setShowPinForm(false)
    await upsertSecurity({ pin_enabled: true, pin_hash: pinCode })
    setPinCode("")
    setConfirmPinCode("")
  }

  const handlePasswordSubmit = async () => {
    if (!newPassword || newPassword !== confirmPassword) return

    await supabase.auth.updateUser({ password: newPassword })

    setShowPasswordForm(false)
    setCurrentPassword("")
    setNewPassword("")
    setConfirmPassword("")
  }

  const handleEndSession = async (sessionId: string) => {
    await supabase.from("sessions").delete().eq("session_id", sessionId)
    setShowDeviceInfo(null)
    await loadSecurityData()
  }

  const handleEndAllSessions = async () => {
    if (!currentUserId) return

    await supabase.from("sessions").delete().eq("user_id", currentUserId)
    setShowDeviceInfo(null)
    await loadSecurityData()
  }

  if (showPinForm) {
    return (
      <div className="flex flex-col h-full">
        <div className="flex items-center gap-3 px-4 py-3 border-b border-border">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => {
              setShowPinForm(false)
              setPinCode("")
              setConfirmPinCode("")
            }}
            className="text-muted-foreground"
          >
            <X className="h-5 w-5" />
          </Button>
          <h1 className="text-lg font-semibold text-foreground">Создание PIN-кода</h1>
        </div>

        <div className="flex-1 overflow-auto p-4">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="pin">PIN-код (4 цифры)</Label>
              <Input
                id="pin"
                type="password"
                maxLength={4}
                value={pinCode}
                onChange={(e) => setPinCode(e.target.value.replace(/\D/g, ""))}
                placeholder="Введите PIN-код"
                className="bg-secondary border-border"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirmPin">Подтвердите PIN-код</Label>
              <Input
                id="confirmPin"
                type="password"
                maxLength={4}
                value={confirmPinCode}
                onChange={(e) => setConfirmPinCode(e.target.value.replace(/\D/g, ""))}
                placeholder="Повторите PIN-код"
                className="bg-secondary border-border"
              />
            </div>
            <Button
              onClick={handlePinSubmit}
              disabled={pinCode.length !== 4 || pinCode !== confirmPinCode}
              className="w-full bg-primary text-primary-foreground"
            >
              Сохранить
            </Button>
          </div>
        </div>
      </div>
    )
  }

  if (showPasswordForm) {
    return (
      <div className="flex flex-col h-full">
        <div className="flex items-center gap-3 px-4 py-3 border-b border-border">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => {
              setShowPasswordForm(false)
              setCurrentPassword("")
              setNewPassword("")
              setConfirmPassword("")
            }}
            className="text-muted-foreground"
          >
            <X className="h-5 w-5" />
          </Button>
          <h1 className="text-lg font-semibold text-foreground">Изменить пароль</h1>
        </div>

        <div className="flex-1 overflow-auto p-4">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="currentPassword">Текущий пароль</Label>
              <Input
                id="currentPassword"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Введите текущий пароль"
                className="bg-secondary border-border"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="newPassword">Новый пароль</Label>
              <Input
                id="newPassword"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Введите новый пароль"
                className="bg-secondary border-border"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirmNewPassword">Подтвердите новый пароль</Label>
              <Input
                id="confirmNewPassword"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Повторите новый пароль"
                className="bg-secondary border-border"
              />
            </div>
            <Button
              onClick={handlePasswordSubmit}
              disabled={!currentPassword || !newPassword || newPassword !== confirmPassword}
              className="w-full bg-primary text-primary-foreground"
            >
              Изменить пароль
            </Button>
          </div>
        </div>
      </div>
    )
  }

  if (showDeviceInfo) {
    return (
      <div className="flex flex-col h-full">
        <div className="flex items-center gap-3 px-4 py-3 border-b border-border">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setShowDeviceInfo(null)}
            className="text-muted-foreground"
          >
            <X className="h-5 w-5" />
          </Button>
          <h1 className="text-lg font-semibold text-foreground">Информация об устройстве</h1>
        </div>

        <div className="flex-1 overflow-auto p-4">
          <Card className="bg-card border-border">
            <CardContent className="p-4 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                  {showDeviceInfo.type === "mobile" ? (
                    <Smartphone className="h-6 w-6 text-primary" />
                  ) : (
                    <Monitor className="h-6 w-6 text-primary" />
                  )}
                </div>
                <div>
                  <p className="font-medium text-foreground">{showDeviceInfo.name}</p>
                  {showDeviceInfo.isCurrent && (
                    <span className="text-xs text-primary">Текущее устройство</span>
                  )}
                </div>
              </div>

              <div className="space-y-3 pt-2 border-t border-border">
                <div className="flex justify-between">
                  <span className="text-muted-foreground text-sm">Местоположение</span>
                  <span className="text-foreground text-sm">{showDeviceInfo.location}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground text-sm">Последняя активность</span>
                  <span className="text-foreground text-sm">{showDeviceInfo.lastActive}</span>
                </div>
              </div>

              {!showDeviceInfo.isCurrent && (
                <Button
                  variant="destructive"
                  className="w-full mt-4"
                  onClick={() => handleEndSession(showDeviceInfo.sessionId)}
                >
                  Завершить сессию
                </Button>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    )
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
        <h1 className="text-lg font-semibold text-foreground">Безопасность</h1>
      </div>

      <div className="flex-1 overflow-auto p-4 space-y-4">
        <div>
          <h2 className="text-sm font-medium text-muted-foreground mb-3">Настройки аутентификации</h2>
          <Card className="bg-card border-border">
            <CardContent className="p-0">
              <div className="flex items-center justify-between p-4 border-b border-border">
                <div>
                  <p className="font-medium text-foreground">PIN-код</p>
                  <p className="text-sm text-muted-foreground">Включить защиту PIN-кодом</p>
                </div>
                <Switch
                  checked={pinEnabled}
                  onCheckedChange={handlePinToggle}
                />
              </div>
              <div className="flex items-center justify-between p-4">
                <div>
                  <p className="font-medium text-foreground">Биометрия</p>
                  <p className="text-sm text-muted-foreground">Face ID / Touch ID</p>
                </div>
                <Switch
                  checked={biometricEnabled}
                  onCheckedChange={handleBiometricToggle}
                />
              </div>
            </CardContent>
          </Card>
        </div>

        <div>
          <h2 className="text-sm font-medium text-muted-foreground mb-3">Управление паролем</h2>
          <Card className="bg-card border-border">
            <CardContent className="p-0">
              <button
                onClick={() => setShowPasswordForm(true)}
                className="w-full flex items-center justify-between p-4 text-left hover:bg-secondary/50 transition-colors"
              >
                <p className="font-medium text-foreground">Изменить пароль</p>
                <ChevronRight className="h-5 w-5 text-muted-foreground" />
              </button>
            </CardContent>
          </Card>
        </div>

        <div>
          <h2 className="text-sm font-medium text-muted-foreground mb-3">Управление сессиями</h2>
          <Card className="bg-card border-border">
            <CardContent className="p-0">
              {devices.map((device, index) => (
                <button
                  key={`${device.id}-${device.sessionId}`}
                  onClick={() => setShowDeviceInfo(device)}
                  className={`w-full flex items-center gap-3 p-4 text-left hover:bg-secondary/50 transition-colors ${
                    index < devices.length - 1 ? "border-b border-border" : ""
                  }`}
                >
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                    {device.type === "mobile" ? (
                      <Smartphone className="h-5 w-5 text-primary" />
                    ) : (
                      <Monitor className="h-5 w-5 text-primary" />
                    )}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-foreground">{device.name}</p>
                      {device.isCurrent && (
                        <span className="text-xs bg-primary/20 text-primary px-2 py-0.5 rounded">
                          Это устройство
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">{device.lastActive}</p>
                  </div>
                  <ChevronRight className="h-5 w-5 text-muted-foreground" />
                </button>
              ))}
            </CardContent>
          </Card>

          <Button
            variant="destructive"
            className="w-full mt-3 gap-2"
            onClick={handleEndAllSessions}
          >
            <LogOut className="h-4 w-4" />
            Завершить все сессии
          </Button>
        </div>
      </div>
    </div>
  )
}
