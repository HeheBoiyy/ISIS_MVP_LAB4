"use client"

import { createClient } from "@/lib/supabase/client"
import useSWR from "swr"

export interface Backup {
  id: string
  name: string
  date: string
  size: string
}

interface DbBackup {
  backup_id: string
  name: string
  created_at: string
  size: number
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`
}

function dbBackupToBackup(db: DbBackup): Backup {
  const date = new Date(db.created_at)
  return {
    id: db.backup_id,
    name: db.name,
    date: date.toLocaleDateString("ru-RU", { day: "numeric", month: "short", year: "numeric" }),
    size: formatSize(db.size),
  }
}

async function getOrCreateUser() {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (user) return user

  const { data, error } = await supabase.auth.signInAnonymously()
  if (error) {
    console.log("[v0] Anonymous sign-in failed:", error.message)
    return null
  }

  return data.user
}

const fetcher = async (): Promise<Backup[]> => {
  const user = await getOrCreateUser()
  if (!user) return []

  const supabase = createClient()
  const { data, error } = await supabase
    .from("backups")
    .select("backup_id, name, created_at, size")
    .order("created_at", { ascending: false })

  if (error) {
    console.log("[v0] Error fetching backups:", error.message)
    return []
  }

  return (data || []).map(dbBackupToBackup)
}

export function useBackups() {
  const { data: backups, error, isLoading, mutate } = useSWR<Backup[]>("backups", fetcher)

  const createBackup = async () => {
    const supabase = createClient()
    const user = await getOrCreateUser()
    if (!user) return null

    const { data, error } = await supabase
      .from("backups")
      .insert({
        user_id: user.id,
        name: `Backup_${new Date().toISOString().split("T")[0]}`,
        size: 0,
      })
      .select()
      .single()

    if (error) {
      console.log("[v0] Error creating backup:", error.message)
      return null
    }

    mutate()
    return dbBackupToBackup(data)
  }

  const deleteBackup = async (backupId: string) => {
    mutate(backups?.filter((b) => b.id !== backupId), false)

    const supabase = createClient()
    const { error } = await supabase
      .from("backups")
      .delete()
      .eq("backup_id", backupId)

    if (error) {
      console.log("[v0] Error deleting backup:", error.message)
      mutate()
    }
  }

  return {
    backups: backups || [],
    isLoading,
    error,
    createBackup,
    deleteBackup,
    refresh: mutate,
  }
}
