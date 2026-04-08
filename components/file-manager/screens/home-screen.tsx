"use client"

import { QuickActions } from "../quick-actions"
import { RecentFiles, type FileItem } from "../recent-files"
import { Categories, type Category } from "../categories"
import { StorageStats } from "../storage-stats"

interface HomeScreenProps {
  files: FileItem[]
  categories: Category[]
  totalFiles: number
  usedStorage: number
  totalStorage: number
  onAddFile: () => void
  onUploadFile: () => void
  onSearch: () => void
  onDashboard: () => void
  onFileClick: (file: FileItem) => void
  onEditFile: (file: FileItem) => void
  onDeleteFile: (file: FileItem) => void
  onCategoryClick: (category: Category) => void
  onStorageClick: () => void
}

export function HomeScreen({
  files,
  categories,
  totalFiles,
  usedStorage,
  totalStorage,
  onAddFile,
  onUploadFile,
  onSearch,
  onDashboard,
  onFileClick,
  onEditFile,
  onDeleteFile,
  onCategoryClick,
  onStorageClick,
}: HomeScreenProps) {
  return (
    <div className="pb-4">
      <QuickActions
        onAddFile={onAddFile}
        onUploadFile={onUploadFile}
        onSearch={onSearch}
        onDashboard={onDashboard}
      />
      <RecentFiles
        files={files}
        onFileClick={onFileClick}
        onEditFile={onEditFile}
        onDeleteFile={onDeleteFile}
      />
      <Categories
        categories={categories}
        onCategoryClick={onCategoryClick}
      />
      <StorageStats
        totalFiles={totalFiles}
        usedStorage={usedStorage}
        totalStorage={totalStorage}
        onClick={onStorageClick}
      />
    </div>
  )
}
