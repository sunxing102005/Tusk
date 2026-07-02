import { NextRequest, NextResponse } from "next/server"
import { validateSession } from "@/lib/auth/middleware"
import { fetchFigmaNodes } from "@/app/api/ai-core/steps/extract-figma-data/figma-semantic"

export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  try {
    const authError = await validateSession()
    if (authError) {
      return authError
    }

    const fileKey = request.nextUrl.searchParams.get("fileKey")?.trim()
    const frameId = request.nextUrl.searchParams.get("frameId")?.trim()

    if (!fileKey || !frameId) {
      return NextResponse.json(
        { error: "Missing required fields: fileKey, frameId" },
        { status: 400 },
      )
    }

    const normalizedFrameId = frameId.replace("-", ":")
    const data = await fetchFigmaNodes(fileKey, [normalizedFrameId])

    return NextResponse.json({
      ok: true,
      input: { fileKey, frameId },
      data,
    })
  } catch (error) {
    console.error("[AI_CORE_DEBUG_FETCH_FIGMA_NODES]", error)
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      },
      { status: 500 },
    )
  }
}
