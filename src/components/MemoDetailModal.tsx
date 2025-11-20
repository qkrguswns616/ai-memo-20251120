'use client'

import { useEffect, useState, useCallback } from 'react'
import { createPortal } from 'react-dom'
import dynamic from 'next/dynamic'

import { Memo, MEMO_CATEGORIES } from '@/types/memo'
import { generateAndSaveSummary } from '@/actions/summary'
import { getMemoById } from '@/actions/memos'
import { generateMemoImage } from '@/actions/image'

// MarkdownPreview를 동적으로 import (SSR 방지)
const MarkdownPreview = dynamic(
  () => import('@uiw/react-markdown-preview'),
  {
    ssr: false,
    loading: () => <div className="text-gray-500">로딩 중...</div>
  }
)

interface MemoDetailModalProps {
  memo: Memo | null
  isOpen: boolean
  onClose: () => void
  onEdit: (memo: Memo) => void
  onDelete: (id: string) => void
}

export default function MemoDetailModal({
  memo,
  isOpen,
  onClose,
  onEdit,
  onDelete,
}: MemoDetailModalProps) {
  const [summary, setSummary] = useState<string | null>(null)
  const [summaryLoading, setSummaryLoading] = useState(false)
  const [summaryError, setSummaryError] = useState<string | null>(null)
  const [currentMemo, setCurrentMemo] = useState<Memo | null>(memo)
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [imageLoading, setImageLoading] = useState(false)
  const [imageError, setImageError] = useState<string | null>(null)
  const [showImage, setShowImage] = useState(false)

  const generateSummary = useCallback(async (memoId: string, title: string, content: string) => {
    setSummaryLoading(true)
    setSummaryError(null)

    try {
      const generatedSummary = await generateAndSaveSummary(memoId, title, content)
      setSummary(generatedSummary)
      // 최신 메모 데이터 다시 가져오기
      const updatedMemo = await getMemoById(memoId)
      if (updatedMemo) {
        setCurrentMemo(updatedMemo)
      }
    } catch (error) {
      console.error('요약 생성 오류:', error)
      setSummaryError(
        error instanceof Error
          ? error.message
          : '요약을 생성하는 중 오류가 발생했습니다.'
      )
    } finally {
      setSummaryLoading(false)
    }
  }, [])

  // 메모가 변경되거나 모달이 열릴 때 최신 데이터 가져오기
  useEffect(() => {
    if (!isOpen || !memo) {
      setCurrentMemo(null)
      setSummary(null)
      setSummaryError(null)
      return
    }

    const loadMemo = async () => {
      try {
        const latestMemo = await getMemoById(memo.id)
        if (latestMemo) {
          setCurrentMemo(latestMemo)
          // DB에 저장된 summary가 있으면 사용
          if (latestMemo.summary) {
            setSummary(latestMemo.summary)
          } else {
            // summary가 없으면 생성
            generateSummary(latestMemo.id, latestMemo.title, latestMemo.content)
          }
          // DB에 저장된 이미지가 있으면 사용
          if (latestMemo.imageUrl) {
            setImageUrl(latestMemo.imageUrl)
          }
        }
      } catch (error) {
        console.error('Failed to load memo:', error)
      }
    }

    loadMemo()
  }, [isOpen, memo, generateSummary])

  useEffect(() => {
    if (!isOpen) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, onClose])

  if (!isOpen || !currentMemo || typeof document === 'undefined') {
    return null
  }

  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleString('ko-KR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const handleDelete = () => {
    if (window.confirm('이 메모를 삭제하시겠습니까?')) {
      onDelete(currentMemo.id)
    }
  }

  const handleGenerateImage = useCallback(async () => {
    if (!currentMemo) return

    setImageLoading(true)
    setImageError(null)
    setShowImage(true)

    try {
      const generatedImageUrl = await generateMemoImage(
        currentMemo.id,
        currentMemo.title,
        currentMemo.content
      )
      setImageUrl(generatedImageUrl)
      
      // 최신 메모 데이터 다시 가져오기
      const updatedMemo = await getMemoById(currentMemo.id)
      if (updatedMemo) {
        setCurrentMemo(updatedMemo)
      }
    } catch (error) {
      console.error('이미지 생성 오류:', error)
      setImageError(
        error instanceof Error
          ? error.message
          : '이미지를 생성하는 중 오류가 발생했습니다.'
      )
    } finally {
      setImageLoading(false)
    }
  }, [currentMemo])

  const modalContent = (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={onClose}
      ></div>

      <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-gray-200 overflow-hidden transition-all duration-200">
        <header className="flex items-start justify-between px-6 py-4 border-b border-gray-100 bg-gray-50">
          <div>
            <p className="text-sm text-gray-500 mb-1">
              {MEMO_CATEGORIES[currentMemo.category as keyof typeof MEMO_CATEGORIES] ||
                currentMemo.category}
            </p>
            <h2 className="text-2xl font-bold text-gray-900 break-words">
              {currentMemo.title}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-500 hover:text-gray-700 rounded-lg hover:bg-gray-100 transition-colors"
            aria-label="닫기"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </header>

        <section className="px-6 py-4 space-y-6 max-h-[70vh] overflow-y-auto">
          <div className="text-sm text-gray-500 flex flex-wrap gap-4">
            <span>생성: {formatDateTime(currentMemo.createdAt)}</span>
            <span>수정: {formatDateTime(currentMemo.updatedAt)}</span>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-2">
              내용
            </h3>
            <div data-color-mode="light" className="w-full">
              <MarkdownPreview
                source={currentMemo.content}
                wrapperElement={{
                  'data-color-mode': 'light',
                }}
                style={{
                  backgroundColor: 'transparent',
                  padding: 0,
                }}
                className="markdown-body"
              />
            </div>
          </div>

          {currentMemo.tags.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-2">
                태그
              </h3>
              <div className="flex flex-wrap gap-2">
                {currentMemo.tags.map((tag, index) => (
                  <span
                    key={`${tag}-${index}`}
                    className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">
                AI 이미지
              </h3>
              {!imageUrl && (
                <button
                  onClick={handleGenerateImage}
                  disabled={imageLoading}
                  className="text-xs px-3 py-1 bg-green-100 text-green-700 hover:bg-green-200 disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed rounded-lg transition-colors flex items-center gap-1"
                >
                  {imageLoading ? (
                    <>
                      <svg
                        className="animate-spin h-3 w-3"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        ></circle>
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        ></path>
                      </svg>
                      생성 중...
                    </>
                  ) : (
                    <>
                      <svg
                        className="w-3 h-3"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                        />
                      </svg>
                      이미지 보기
                    </>
                  )}
                </button>
              )}
            </div>
            {imageLoading ? (
              <div className="flex items-center justify-center py-12 bg-gray-50 rounded-lg border border-gray-200">
                <div className="flex flex-col items-center gap-3">
                  <svg
                    className="animate-spin h-8 w-8 text-blue-600"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    ></circle>
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    ></path>
                  </svg>
                  <span className="text-gray-600">이미지 생성 중...</span>
                </div>
              </div>
            ) : imageError ? (
              <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg text-sm text-yellow-800">
                <p className="font-medium mb-1">이미지 생성 실패</p>
                <p>{imageError}</p>
                <button
                  onClick={handleGenerateImage}
                  className="mt-2 text-xs px-3 py-1 bg-yellow-100 hover:bg-yellow-200 rounded transition-colors"
                >
                  다시 시도
                </button>
              </div>
            ) : imageUrl && showImage ? (
              <div className="space-y-2">
                <div className="relative bg-gray-50 rounded-lg border border-gray-200 overflow-hidden">
                  <img
                    src={imageUrl}
                    alt={`${currentMemo.title} 이미지`}
                    className="w-full h-auto max-h-96 object-contain"
                    onError={() => setImageError('이미지를 불러올 수 없습니다.')}
                  />
                </div>
                <button
                  onClick={() => setShowImage(false)}
                  className="text-xs text-gray-500 hover:text-gray-700"
                >
                  이미지 숨기기
                </button>
              </div>
            ) : imageUrl ? (
              <button
                onClick={() => setShowImage(true)}
                className="text-xs px-3 py-1 bg-green-100 text-green-700 hover:bg-green-200 rounded-lg transition-colors flex items-center gap-1"
              >
                <svg
                  className="w-3 h-3"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                  />
                </svg>
                이미지 보기
              </button>
            ) : null}
          </div>

          <div>
            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-2">
              AI 요약
            </h3>
            {summaryLoading ? (
              <div className="flex items-center gap-2 text-gray-500">
                <svg
                  className="animate-spin h-4 w-4"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  ></circle>
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  ></path>
                </svg>
                <span>요약 생성 중...</span>
              </div>
            ) : summaryError ? (
              <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg text-sm text-yellow-800">
                <p className="font-medium mb-1">요약 생성 실패</p>
                <p>{summaryError}</p>
              </div>
            ) : summary ? (
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <p className="text-gray-800 leading-relaxed">{summary}</p>
              </div>
            ) : null}
          </div>
        </section>

        <footer className="px-6 py-4 border-t border-gray-100 bg-gray-50 flex justify-between gap-3">
          <button
            onClick={handleDelete}
            className="inline-flex justify-center items-center px-4 py-2 rounded-lg border border-transparent text-sm font-medium text-white bg-red-500 hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 transition-colors"
          >
            삭제
          </button>
          <div className="flex gap-3">
            <button
              onClick={() => onEdit(currentMemo)}
              className="inline-flex justify-center items-center px-4 py-2 rounded-lg border border-transparent text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
            >
              편집
            </button>
            <button
              onClick={onClose}
              className="inline-flex justify-center items-center px-4 py-2 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-300 transition-colors"
            >
              닫기
            </button>
          </div>
        </footer>
      </div>
    </div>
  )

  return createPortal(modalContent, document.body)
}
