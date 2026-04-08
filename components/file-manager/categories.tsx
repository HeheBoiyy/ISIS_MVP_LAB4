"use client"

import { Folder, ChevronRight } from "lucide-react"

export interface Category {
  id: string
  name: string
  fileCount: number
  color: string
}

interface CategoriesProps {
  categories: Category[]
  onCategoryClick: (category: Category) => void
}

export function Categories({ categories, onCategoryClick }: CategoriesProps) {
  return (
    <div className="px-4 py-4">
      <h2 className="text-sm font-medium text-muted-foreground mb-3">Categories</h2>
      <div className="grid grid-cols-2 gap-3">
        {categories.map((category) => (
          <div
            key={category.id}
            className="flex items-center gap-3 p-3 rounded-lg bg-card border border-border hover:bg-secondary/50 cursor-pointer transition-colors"
            onClick={() => onCategoryClick(category)}
          >
            <div 
              className="w-10 h-10 rounded-lg flex items-center justify-center"
              style={{ backgroundColor: `${category.color}20` }}
            >
              <Folder className="h-5 w-5" style={{ color: category.color }} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground truncate">{category.name}</p>
              <p className="text-xs text-muted-foreground">{category.fileCount} files</p>
            </div>
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          </div>
        ))}
      </div>
    </div>
  )
}
