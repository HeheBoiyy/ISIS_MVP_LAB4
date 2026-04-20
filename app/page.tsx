"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Header } from "@/components/file-manager/header"
import { BottomNav, type NavItem } from "@/components/file-manager/bottom-nav"
import { HomeScreen } from "@/components/file-manager/screens/home-screen"
import { FilesScreen } from "@/components/file-manager/screens/files-screen"
import { SearchScreen } from "@/components/file-manager/screens/search-screen"
import { ProfileScreen } from "@/components/file-manager/screens/profile-screen"
import { DashboardScreen } from "@/components/file-manager/screens/dashboard-screen"
import { SettingsScreen } from "@/components/file-manager/screens/settings-screen"
import { SecurityScreen } from "@/components/file-manager/screens/security-screen"
import { SyncScreen } from "@/components/file-manager/screens/sync-screen"
import { AboutScreen } from "@/components/file-manager/screens/about-screen"
import { AddFileModal } from "@/components/file-manager/modals/add-file-modal"
import { FileViewModal } from "@/components/file-manager/modals/file-view-modal"
import type { FileItem } from "@/components/file-manager/recent-files"
import type { Category } from "@/components/file-manager/categories"
import { useFiles } from "@/hooks/use-files"
import { createClient } from "@/lib/supabase/client"

const MVP_USER_ID = "11111111-1111-1111-1111-111111111111"

type ExtendedNavItem = NavItem | "dashboard" | "settings" | "security" | "sync" | "about"

type ActivityItem = {
  id: string
  fileName: string
  action: "upload" | "download" | "delete"
  time: string
}

type CrmFilePayload = {
  fileId: string
  fileName: string
  fileType: "document" | "image" | "video" | "archive"
  sizeBytes: number
  path: string
  userEmail: string
  deviceName: string
  uploadedAt: string
  syncStatus: "pending" | "in_progress" | "done" | "failed"
}

function detectFileType(name: string): "document" | "image" | "video" | "archive" {
  const ext = name.split(".").pop()?.toLowerCase() || ""
  if (["jpg", "jpeg", "png", "gif", "webp", "svg"].includes(ext)) return "image"
  if (["mp4", "mov", "avi", "mkv", "webm"].includes(ext)) return "video"
  if (["zip", "rar", "7z", "tar", "gz"].includes(ext)) return "archive"
  return "document"
}

function formatRelativeTime(dateString?: string | null): string {
  if (!dateString) return "Нет данных"

  const date = new Date(dateString)
  const diffMs = Date.now() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  if (diffMins < 1) return "Только что"
  if (diffMins < 60) return `${diffMins} мин назад`
  if (diffHours < 24) return `${diffHours} ч назад`
  if (diffDays === 1) return "Вчера"

  return date.toLocaleDateString("ru-RU", { day: "numeric", month: "short", year: "numeric" })
}

function bytesToMb(value?: number | null): number {
  if (!value) return 0
  return value / (1024 * 1024)
}

export default function FileManagerApp() {
  const supabase = useMemo(() => createClient(), [])

  const [activeNav, setActiveNav] = useState<ExtendedNavItem>("home")
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null)
  const [selectedFile, setSelectedFile] = useState<FileItem | null>(null)
  const [isAddFileModalOpen, setIsAddFileModalOpen] = useState(false)
  const [isFileViewModalOpen, setIsFileViewModalOpen] = useState(false)
  const [previousNav, setPreviousNav] = useState<ExtendedNavItem>("home")

  const [userName, setUserName] = useState("Пользователь")
  const [userEmail, setUserEmail] = useState("-")
  const [isAgentConnected, setIsAgentConnected] = useState(false)
  const [deviceName, setDeviceName] = useState("ПК-агент")
  const [lastSyncTime, setLastSyncTime] = useState("Нет данных")
  const [recentActivity, setRecentActivity] = useState<ActivityItem[]>([])
  const [usedStorage, setUsedStorage] = useState(0)
  const [totalStorage, setTotalStorage] = useState(1024)

  const fileInputRef = useRef<HTMLInputElement>(null)

  const { files: rawFiles, addFile, deleteFile, refresh: refreshFiles } = useFiles()
  const files: FileItem[] = rawFiles

  const loadContextData = useCallback(async () => {
    const [{ data: userRow }, { data: pcDevices }, { data: lastSync }, { data: transfers }, { data: fileSizes }] =
      await Promise.all([
        supabase.from("users").select("email").eq("user_id", MVP_USER_ID).maybeSingle(),
        supabase
          .from("devices")
          .select("device_id, device_name")
          .eq("user_id", MVP_USER_ID)
          .eq("device_type", "pc")
          .order("last_seen", { ascending: false })
          .limit(1),
        supabase
          .from("sync_tasks")
          .select("finished_at")
          .eq("user_id", MVP_USER_ID)
          .eq("status", "done")
          .order("finished_at", { ascending: false })
          .limit(1)
          .maybeSingle(),
        supabase
          .from("transfers")
          .select("transfer_id, type, started_at, finished_at, files(name)")
          .eq("user_id", MVP_USER_ID)
          .order("started_at", { ascending: false })
          .limit(8),
        supabase.from("files").select("size").eq("user_id", MVP_USER_ID),
      ])

    const resolvedEmail = userRow?.email || "mvp.user@example.com"
    setUserEmail(resolvedEmail)
    setUserName(resolvedEmail.includes("@") ? resolvedEmail.split("@")[0] : "Пользователь")

    const pcDevice = pcDevices?.[0]
    setDeviceName(pcDevice?.device_name || "ПК-агент")

    let connected = false
    let storageUsedMb = 0
    let storageTotalMb = 0

    if (pcDevice?.device_id) {
      const { data: agent } = await supabase
        .from("agents")
        .select("agent_id, status")
        .eq("device_id", pcDevice.device_id)
        .maybeSingle()

      connected = agent?.status === "running"

      if (agent?.agent_id) {
        const { data: storage } = await supabase
          .from("storage")
          .select("used_space, total_space")
          .eq("agent_id", agent.agent_id)
          .maybeSingle()

        storageUsedMb = bytesToMb(storage?.used_space)
        storageTotalMb = bytesToMb(storage?.total_space)
      }
    }

    const computedUsedMb = (fileSizes || []).reduce((sum: number, row: any) => sum + bytesToMb(row.size), 0)
    const finalUsedMb = storageUsedMb > 0 ? storageUsedMb : computedUsedMb
    const finalTotalMb = storageTotalMb > 0 ? storageTotalMb : Math.max(finalUsedMb * 2, 1024)

    setUsedStorage(finalUsedMb)
    setTotalStorage(finalTotalMb)
    setIsAgentConnected(connected)
    setLastSyncTime(formatRelativeTime(lastSync?.finished_at))

    const activityItems: ActivityItem[] = (transfers || []).map((item: any) => {
      const fileInfo = Array.isArray(item.files) ? item.files[0] : item.files
      return {
        id: item.transfer_id,
        fileName: fileInfo?.name || "Файл",
        action: item.type === "download" ? "download" : "upload",
        time: formatRelativeTime(item.finished_at || item.started_at),
      }
    })

    setRecentActivity(activityItems)
  }, [supabase])

  useEffect(() => {
    loadContextData()
  }, [loadContextData])

  const createFinishedSyncTask = async () => {
    const startedAt = new Date().toISOString()
    const { data: task } = await supabase
      .from("sync_tasks")
      .insert({
        user_id: MVP_USER_ID,
        status: "pending",
        started_at: startedAt,
      })
      .select("sync_id")
      .single()

    if (task?.sync_id) {
      await supabase
        .from("sync_tasks")
        .update({ status: "done", finished_at: new Date().toISOString() })
        .eq("sync_id", task.sync_id)
    }
  }

  const createTransfer = async (fileId: string, type: "upload" | "download") => {
    const now = new Date().toISOString()
    await supabase.from("transfers").insert({
      user_id: MVP_USER_ID,
      file_id: fileId,
      type,
      status: "done",
      started_at: now,
      finished_at: now,
    })
  }

  const sendFileToCrm = async (payload: CrmFilePayload) => {
    try {
      const response = await fetch("/api/crm/file-created", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      if (!response.ok) {
        const details = await response.text()
        console.log("[v0] CRM sync failed:", details)
      }
    } catch (error) {
      console.log("[v0] CRM sync exception:", error)
    }
  }

  const deleteFileInCrm = async (fileId: string) => {
    try {
      const response = await fetch("/api/crm/file-deleted", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileId }),
      })

      if (!response.ok) {
        const details = await response.text()
        console.log("[v0] CRM delete sync failed:", details)
      }
    } catch (error) {
      console.log("[v0] CRM delete sync exception:", error)
    }
  }

  const handleAddFile = async (name: string, type: "document" | "image" | "video" | "archive") => {
    const createdFile = await addFile(name, type)
    if (!createdFile) return false

    if (createdFile?.id) {
      await createTransfer(createdFile.id, "upload")
      await createFinishedSyncTask()
      await sendFileToCrm({
        fileId: createdFile.id,
        fileName: createdFile.name,
        fileType: createdFile.type,
        sizeBytes: 0,
        path: `/${createdFile.name}`,
        userEmail,
        deviceName,
        uploadedAt: new Date().toISOString(),
        syncStatus: "done",
      })
    }

    await Promise.all([refreshFiles(), loadContextData()])
    return true
  }

  const handleUploadFile = () => {
    fileInputRef.current?.click()
  }

  const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const uploadedFiles = e.target.files
    if (uploadedFiles && uploadedFiles.length > 0) {
      const file = uploadedFiles[0]
      const type = detectFileType(file.name)
      const createdFile = await addFile(file.name, type, {
        size: file.size,
        path: `/uploads/${file.name}`,
      })

      if (createdFile?.id) {
        await createTransfer(createdFile.id, "upload")
        await createFinishedSyncTask()
        await sendFileToCrm({
          fileId: createdFile.id,
          fileName: createdFile.name,
          fileType: createdFile.type,
          sizeBytes: file.size,
          path: `/uploads/${file.name}`,
          userEmail,
          deviceName,
          uploadedAt: new Date().toISOString(),
          syncStatus: "done",
        })
      }

      await Promise.all([refreshFiles(), loadContextData()])
    }

    if (fileInputRef.current) fileInputRef.current.value = ""
  }

  const handleFileClick = (file: FileItem) => {
    setSelectedFile(file)
    setIsFileViewModalOpen(true)
  }

  const handleEditFile = (file: FileItem) => {
    setSelectedFile(file)
    setIsFileViewModalOpen(true)
  }

  const handleDeleteFile = async (file: FileItem) => {
    await deleteFile(file.id)
    void deleteFileInCrm(file.id)
    setIsFileViewModalOpen(false)
    setSelectedFile(null)
    await Promise.all([refreshFiles(), loadContextData()])
  }

  const handleCategoryClick = (category: Category) => {
    setSelectedCategory(category)
    setActiveNav("files")
  }

  const handleSearch = () => setActiveNav("search")
  const handleDashboard = () => setActiveNav("dashboard")
  const handleStorageClick = () => setActiveNav("profile")
  const handleProfileClick = () => setActiveNav("profile")

  const handleSettingsClick = () => {
    setPreviousNav(activeNav)
    setActiveNav("settings")
  }

  const handleSettingsBack = () => setActiveNav(previousNav)
  const handleSecurityClick = () => setActiveNav("security")
  const handleSyncClick = () => setActiveNav("sync")
  const handleAboutClick = () => setActiveNav("about")

  const handleNavigate = (item: NavItem) => {
    setActiveNav(item as ExtendedNavItem)
    if (item !== "files") setSelectedCategory(null)
  }

  const categories: Category[] = useMemo(() => {
    const docs = files.filter((f) => f.type === "document").length
    const images = files.filter((f) => f.type === "image").length
    const videos = files.filter((f) => f.type === "video").length
    const archives = files.filter((f) => f.type === "archive").length

    return [
      { id: "documents", name: "Documents", fileCount: docs, color: "#3b82f6" },
      { id: "images", name: "Images", fileCount: images, color: "#22c55e" },
      { id: "videos", name: "Videos", fileCount: videos, color: "#ef4444" },
      { id: "archives", name: "Archives", fileCount: archives, color: "#eab308" },
    ]
  }, [files])

  const filteredFiles = useMemo(() => {
    if (!selectedCategory) return files
    if (selectedCategory.id === "documents") return files.filter((f) => f.type === "document")
    if (selectedCategory.id === "images") return files.filter((f) => f.type === "image")
    if (selectedCategory.id === "videos") return files.filter((f) => f.type === "video")
    if (selectedCategory.id === "archives") return files.filter((f) => f.type === "archive")
    return files
  }, [files, selectedCategory])

  const getHeaderTitle = () => {
    if (activeNav === "dashboard") return "Dashboard"
    if (["settings", "security", "sync", "about"].includes(activeNav)) return ""
    return "CloudFiles"
  }

  const showHeader = !["settings", "security", "sync", "about"].includes(activeNav)
  const showBottomNav = !["settings", "security", "sync", "about"].includes(activeNav)
  const bottomNavItem: NavItem = ["home", "files", "search", "profile"].includes(activeNav)
    ? (activeNav as NavItem)
    : "home"

  return (
    <div className="min-h-screen bg-background flex flex-col max-w-md mx-auto">
      {showHeader && (
        <Header
          title={getHeaderTitle()}
          onProfileClick={handleProfileClick}
          onSettingsClick={handleSettingsClick}
        />
      )}

      <main className="flex-1 overflow-auto pb-20">
        {activeNav === "home" && (
          <HomeScreen
            files={files.slice(0, 5)}
            categories={categories}
            totalFiles={files.length}
            usedStorage={usedStorage}
            totalStorage={totalStorage}
            onAddFile={() => setIsAddFileModalOpen(true)}
            onUploadFile={handleUploadFile}
            onSearch={handleSearch}
            onDashboard={handleDashboard}
            onFileClick={handleFileClick}
            onEditFile={handleEditFile}
            onDeleteFile={handleDeleteFile}
            onCategoryClick={handleCategoryClick}
            onStorageClick={handleStorageClick}
          />
        )}

        {activeNav === "files" && (
          <FilesScreen
            files={filteredFiles}
            selectedCategory={selectedCategory}
            onBack={() => setSelectedCategory(null)}
            onFileClick={handleFileClick}
            onEditFile={handleEditFile}
            onDeleteFile={handleDeleteFile}
          />
        )}

        {activeNav === "search" && (
          <SearchScreen
            allFiles={files}
            onFileClick={handleFileClick}
            onEditFile={handleEditFile}
            onDeleteFile={handleDeleteFile}
          />
        )}

        {activeNav === "profile" && (
          <ProfileScreen
            userName={userName}
            userEmail={userEmail}
            totalFiles={files.length}
            usedStorage={usedStorage}
            totalStorage={totalStorage}
            onSettingsClick={handleSettingsClick}
          />
        )}

        {activeNav === "dashboard" && (
          <DashboardScreen
            usedStorage={usedStorage}
            totalStorage={totalStorage}
            deviceName={deviceName}
            isDeviceOnline={isAgentConnected}
            lastSyncTime={lastSyncTime}
            recentActivity={recentActivity}
            onStorageClick={handleStorageClick}
            onDeviceClick={() => setActiveNav("sync")}
            onActivityClick={(activity) => {
              const file = files.find((f) => f.name === activity.fileName)
              if (file) handleFileClick(file)
            }}
          />
        )}

        {activeNav === "settings" && (
          <SettingsScreen
            userName={userName}
            isAgentConnected={isAgentConnected}
            appVersion="1.0.0"
            onBack={handleSettingsBack}
            onSecurityClick={handleSecurityClick}
            onSyncClick={handleSyncClick}
            onAccountClick={handleProfileClick}
            onAboutClick={handleAboutClick}
          />
        )}

        {activeNav === "security" && (
          <SecurityScreen onBack={() => setActiveNav("settings")} />
        )}

        {activeNav === "sync" && (
          <SyncScreen onBack={() => setActiveNav("settings")} />
        )}

        {activeNav === "about" && (
          <AboutScreen appVersion="1.0.0" onBack={() => setActiveNav("settings")} />
        )}
      </main>

      {showBottomNav && <BottomNav activeItem={bottomNavItem} onNavigate={handleNavigate} />}

      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileInputChange}
        className="hidden"
      />

      <AddFileModal
        isOpen={isAddFileModalOpen}
        onClose={() => setIsAddFileModalOpen(false)}
        onAdd={handleAddFile}
      />

      <FileViewModal
        file={selectedFile}
        isOpen={isFileViewModalOpen}
        onClose={() => {
          setIsFileViewModalOpen(false)
          setSelectedFile(null)
        }}
        onDelete={() => selectedFile && handleDeleteFile(selectedFile)}
      />
    </div>
  )
}
