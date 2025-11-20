'use server'

import { revalidatePath } from 'next/cache'
import { createServerClient } from '@/lib/supabase/server'
import { Memo, MemoFormData } from '@/types/memo'

// Database row type (snake_case from DB)
interface MemoRow {
  id: string
  title: string
  content: string
  category: string
  tags: string[]
  summary: string | null
  image_url: string | null
  created_at: string
  updated_at: string
}

// Convert DB row to Memo interface
function rowToMemo(row: MemoRow): Memo {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    category: row.category,
    tags: row.tags,
    summary: row.summary || undefined,
    imageUrl: row.image_url || undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

// Get all memos
export async function getMemos(): Promise<Memo[]> {
  const supabase = createServerClient()
  const { data, error } = await supabase
    .from('memos')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) {
    console.error('Error fetching memos:', error)
    throw new Error('Failed to fetch memos')
  }

  return (data || []).map(rowToMemo)
}

// Get memo by ID
export async function getMemoById(id: string): Promise<Memo | null> {
  const supabase = createServerClient()
  const { data, error } = await supabase
    .from('memos')
    .select('*')
    .eq('id', id)
    .single()

  if (error) {
    console.error('Error fetching memo:', error)
    return null
  }

  return data ? rowToMemo(data) : null
}

// Create memo
export async function createMemo(formData: MemoFormData): Promise<Memo> {
  const supabase = createServerClient()
  const { data, error } = await supabase
    .from('memos')
    .insert({
      title: formData.title,
      content: formData.content,
      category: formData.category,
      tags: formData.tags,
    })
    .select()
    .single()

  if (error) {
    console.error('Error creating memo:', error)
    throw new Error('Failed to create memo')
  }

  revalidatePath('/')
  return rowToMemo(data)
}

// Update memo
export async function updateMemo(
  id: string,
  formData: MemoFormData
): Promise<Memo> {
  const supabase = createServerClient()
  const { data, error } = await supabase
    .from('memos')
    .update({
      title: formData.title,
      content: formData.content,
      category: formData.category,
      tags: formData.tags,
    })
    .eq('id', id)
    .select()
    .single()

  if (error) {
    console.error('Error updating memo:', error)
    throw new Error('Failed to update memo')
  }

  revalidatePath('/')
  return rowToMemo(data)
}

// Delete memo
export async function deleteMemo(id: string): Promise<void> {
  const supabase = createServerClient()
  const { error } = await supabase.from('memos').delete().eq('id', id)

  if (error) {
    console.error('Error deleting memo:', error)
    throw new Error('Failed to delete memo')
  }

  revalidatePath('/')
}

// Update memo summary
export async function updateMemoSummary(
  id: string,
  summary: string
): Promise<Memo> {
  const supabase = createServerClient()
  const { data, error } = await supabase
    .from('memos')
    .update({ summary })
    .eq('id', id)
    .select()
    .single()

  if (error) {
    console.error('Error updating memo summary:', error)
    throw new Error('Failed to update memo summary')
  }

  revalidatePath('/')
  return rowToMemo(data)
}

