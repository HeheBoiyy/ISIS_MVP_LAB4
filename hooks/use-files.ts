"use client"

import { createClient } from "@/lib/supabase/client"
import useSWR from "swr"
import type { FileItem } from "@/components/file-manager/recent-files"

const MVP_USER_ID = "11111111-1111-1111-1111-111111111111"
const FOLDER_BY_TYPE: Record<"document" | "image" | "video" | "archive", string> = {
  document: "55555555-5555-5555-5555-555555555555",
  image: "66666666-6666-6666-6666-666666666666",
  video: "77777777-7777-7777-7777-777777777777",
  archive: "88888888-8888-8888-8888-888888888888",
}

// Type for database file
interface DbFile {
  file_id: string
  name: string
  file_type: string | null
  folder_id: string | null
  created_at: string
  path: string
  size: number
}

// Convert database file to UI file
function dbFileToFileItem(dbFile: DbFile): FileItem {
  const date = new Date(dbFile.created_at)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  let dateStr: string
  if (diffMins < 1) {
    dateStr = "Just now"
  } else if (diffMins < 60) {
    dateStr = `${diffMins} min ago`
  } else if (diffHours < 24) {
    dateStr = `${diffHours} hours ago`
  } else if (diffDays === 1) {
    dateStr = "Yesterday"
  } else {
    dateStr = date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
  }

  // Prefer explicit DB file_type from Add File modal/upload metadata.
  let type: "document" | "image" | "video" | "archive" = "document"
  if (dbFile.file_type === "document" || dbFile.file_type === "image" || dbFile.file_type === "video" || dbFile.file_type === "archive") {
    type = dbFile.file_type
  } else {
    const ext = dbFile.name.split(".").pop()?.toLowerCase() || ""
    if (["jpg", "jpeg", "png", "gif", "webp", "svg"].includes(ext)) type = "image"
    else if (["mp4", "mov", "avi", "mkv", "webm"].includes(ext)) type = "video"
    else if (["zip", "rar", "7z", "tar", "gz"].includes(ext)) type = "archive"
  }

  return {
    id: dbFile.file_id,
    name: dbFile.name,
    type,
    date: dateStr,
    folderId: dbFile.folder_id || undefined,
  }
}

const fetcher = async (): Promise<FileItem[]> => {
  const supabase = createClient()
  const { data, error } = await supabase
    .from("files")
    .select("file_id, name, file_type, folder_id, created_at, path, size")
    .eq("user_id", MVP_USER_ID)
    .order("created_at", { ascending: false })
    .limit(50)

  if (error) {
    console.log("[v0] Error fetching files:", error.message)
    return []
  }

  return (data || []).map(dbFileToFileItem)
}

export function useFiles() {
  const { data: files, error, isLoading, mutate } = useSWR<FileItem[]>("files", fetcher)

  const addFile = async (
    name: string,
    type: "document" | "image" | "video" | "archive",
    options?: { size?: number; path?: string },
  ) => {
    const supabase = createClient()

    const payload = {
      user_id: MVP_USER_ID,
      name,
      path: options?.path || `/${name}`,
      file_type: type,
      size: options?.size ?? 0,
      folder_id: FOLDER_BY_TYPE[type],
    }

    let { data, error } = await supabase
      .from("files")
      .insert(payload)
      .select()
      .single()

    if (error) {
      // Fallback: if folders are not seeded yet, still save file without folder link.
      const retry = await supabase
        .from("files")
        .insert({
          user_id: MVP_USER_ID,
          name,
          path: options?.path || `/${name}`,
          file_type: type,
          size: options?.size ?? 0,
        })
        .select()
        .single()

      data = retry.data
      error = retry.error
    }

    if (error) {
      console.log("[v0] Error adding file:", error.message)
      return null
    }

    mutate()
    return dbFileToFileItem(data)
  }

  const deleteFile = async (fileId: string) => {
    const supabase = createClient()
    
    // Optimistic update
    mutate(files?.filter((f) => f.id !== fileId), false)

    const { error } = await supabase
      .from("files")
      .delete()
      .eq("file_id", fileId)

    if (error) {
      console.log("[v0] Error deleting file:", error.message)
      // Revert on error
      mutate()
    }
  }

  return {
    files: files || [],
    isLoading,
    error,
    addFile,
    deleteFile,
    refresh: mutate,
  }
}
