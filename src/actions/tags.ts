'use server'

import { GoogleGenAI } from '@google/genai'

export async function generateTags(
  title: string,
  content: string,
  existingTags: string[] = []
): Promise<string[]> {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY가 설정되지 않았습니다.')
  }

  const MAX_TAGS = 5
  const existingCount = existingTags.length
  const remainingSlots = Math.max(0, MAX_TAGS - existingCount)

  // 이미 최대 개수에 도달한 경우 빈 배열 반환
  if (remainingSlots === 0) {
    return []
  }

  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
  })

  const existingTagsText = existingTags.length > 0 
    ? `\n\n기존 태그: ${existingTags.join(', ')}` 
    : ''

  const prompt = `다음 메모의 제목과 내용을 분석하여 적절한 태그를 ${remainingSlots}개 생성해주세요. 태그는 한글이나 영어로 작성할 수 있으며, 핵심 키워드만 간결하게 추출해주세요. 태그는 쉼표로 구분하여 반환해주세요.${existingTagsText}

제목: ${title || '(제목 없음)'}
내용:
${content || '(내용 없음)'}

태그 (쉼표로 구분, 정확히 ${remainingSlots}개만):`

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.0-flash-001',
      contents: prompt,
      config: {
        maxOutputTokens: 100,
        temperature: 0.7,
      },
    })

    const tagsText = response.text || ''
    
    // 태그를 파싱하여 배열로 변환
    const tags = tagsText
      .split(',')
      .map(tag => tag.trim())
      .filter(tag => tag.length > 0)
      .slice(0, remainingSlots) // 남은 슬롯만큼만

    return tags.length > 0 ? tags : []
  } catch (error) {
    console.error('태그 생성 오류:', error)
    throw new Error(
      error instanceof Error
        ? error.message
        : '태그 생성 중 오류가 발생했습니다.'
    )
  }
}

