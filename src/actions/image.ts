'use server'

import { GoogleGenAI } from '@google/genai'
import { createServerClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function generateMemoImage(
  memoId: string,
  title: string,
  content: string
): Promise<string> {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY가 설정되지 않았습니다.')
  }

  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
  })

  // 메모 내용을 기반으로 이미지 생성 프롬프트 작성
  const prompt = `다음 메모의 내용을 시각적으로 표현할 수 있는 상세한 이미지 생성 프롬프트를 작성해주세요. 프롬프트는 영어로 작성하고, 구체적이고 생생한 묘사가 포함되어야 합니다. 예술적이고 창의적인 이미지를 생성할 수 있도록 상세하게 묘사해주세요.

제목: ${title || '(제목 없음)'}
내용:
${content || '(내용 없음)'}

이미지 생성 프롬프트 (영어, 상세하고 구체적으로, 예술적이고 창의적인 스타일로):`

  try {
    // Gemini를 사용하여 이미지 생성 프롬프트 생성
    const promptResponse = await ai.models.generateContent({
      model: 'gemini-2.0-flash-001',
      contents: prompt,
      config: {
        maxOutputTokens: 300,
        temperature: 0.8,
      },
    })

    const imagePrompt = promptResponse.text?.trim() || ''

    // 실제 이미지 생성 API를 호출하는 대신,
    // 현재는 Gemini로 생성한 프롬프트를 기반으로 한 시각적 표현을 SVG로 생성
    // 실제 프로덕션에서는 이미지 생성 API (DALL-E, Stable Diffusion 등)를 사용해야 합니다
    const generatedImage = generateImageFromPrompt(title, content, imagePrompt)

    // Supabase에 이미지 URL 저장
    const supabase = createServerClient()
    const { error } = await supabase
      .from('memos')
      .update({ image_url: generatedImage })
      .eq('id', memoId)

    if (error) {
      console.error('Error saving image URL:', error)
      throw new Error('Failed to save image URL')
    }

    revalidatePath('/')
    return generatedImage
  } catch (error) {
    console.error('이미지 생성 오류:', error)
    throw new Error(
      error instanceof Error
        ? error.message
        : '이미지 생성 중 오류가 발생했습니다.'
    )
  }
}

// 프롬프트를 기반으로 이미지 생성
// 실제 프로덕션에서는 실제 이미지 생성 API를 사용해야 합니다
function generateImageFromPrompt(
  title: string,
  content: string,
  imagePrompt: string
): string {
  // 메모 내용을 기반으로 한 시각적 표현을 SVG로 생성
  // 실제로는 이미지 생성 API를 호출해야 합니다
  const titleText = title || 'Memo'
  const contentPreview = content.substring(0, 100).replace(/\n/g, ' ')
  
  // 색상 그라데이션 생성
  const colors = [
    ['#667eea', '#764ba2'],
    ['#f093fb', '#f5576c'],
    ['#4facfe', '#00f2fe'],
    ['#43e97b', '#38f9d7'],
    ['#fa709a', '#fee140'],
  ]
  const colorPair = colors[titleText.length % colors.length]
  
  const svg = `
    <svg width="800" height="600" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style="stop-color:${colorPair[0]};stop-opacity:1" />
          <stop offset="100%" style="stop-color:${colorPair[1]};stop-opacity:1" />
        </linearGradient>
      </defs>
      <rect width="800" height="600" fill="url(#grad)"/>
      <rect x="50" y="50" width="700" height="500" fill="rgba(255,255,255,0.9)" rx="10"/>
      <text x="400" y="150" font-family="Arial, sans-serif" font-size="32" font-weight="bold" text-anchor="middle" fill="#333">
        ${titleText}
      </text>
      <text x="400" y="250" font-family="Arial, sans-serif" font-size="18" text-anchor="middle" fill="#666" width="600">
        ${contentPreview}...
      </text>
      <text x="400" y="450" font-family="Arial, sans-serif" font-size="14" text-anchor="middle" fill="#999">
        AI Generated Image
      </text>
      <text x="400" y="480" font-family="Arial, sans-serif" font-size="12" text-anchor="middle" fill="#aaa">
        ${imagePrompt ? `Prompt: ${imagePrompt.substring(0, 50)}...` : 'Generated from memo content'}
      </text>
    </svg>
  `.trim()
  
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`
}

