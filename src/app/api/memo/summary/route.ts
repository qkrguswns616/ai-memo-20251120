import { NextRequest, NextResponse } from 'next/server'
import { GoogleGenAI } from '@google/genai'

export async function POST(request: NextRequest) {
  try {
    const { title, content } = await request.json()

    if (!title && !content) {
      return NextResponse.json(
        { error: '제목 또는 내용이 필요합니다.' },
        { status: 400 }
      )
    }

    if (!process.env.GEMINI_API_KEY) {
      console.error('GEMINI_API_KEY가 설정되지 않았습니다.')
      return NextResponse.json(
        { error: 'GEMINI_API_KEY가 설정되지 않았습니다.' },
        { status: 500 }
      )
    }

    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
    })

    const prompt = `다음 메모를 간결하고 명확하게 요약해주세요. 핵심 내용만 2-3문장으로 정리해주세요.

제목: ${title || '(제목 없음)'}
내용:
${content || '(내용 없음)'}

요약:`

    const response = await ai.models.generateContent({
      model: 'gemini-2.0-flash-001',
      contents: prompt,
      config: {
        maxOutputTokens: 200,
        temperature: 0.7,
      },
    })

    const summary = response.text || '요약을 생성할 수 없습니다.'

    return NextResponse.json({ summary })
  } catch (error) {
    console.error('Gemini API 오류:', error)
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : '요약 생성 중 오류가 발생했습니다.',
      },
      { status: 500 }
    )
  }
}

