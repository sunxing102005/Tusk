import { NextRequest, NextResponse } from "next/server"
import { validateSession } from "@/lib/auth/middleware"
import {
  buildSemanticNodesFromFigma,
  type SemanticNode,
} from "@/app/api/ai-core/steps/extract-figma-data/figma-semantic"

export const dynamic = "force-dynamic"

function countNodes(node: SemanticNode | null | undefined): number {
  if (!node) return 0
  const children = node.children || []
  return 1 + children.reduce((acc, child) => acc + countNodes(child), 0)
}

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

    const figmaData = await buildSemanticNodesFromFigma(fileKey, frameId)
    const nodeCount = figmaData?.root ? countNodes(figmaData.root) : 0

    return NextResponse.json({
      ok: true,
      input: { fileKey, frameId },
      stats: { nodeCount },
      figmaData,
    })
  } catch (error) {
    console.error("[AI_CORE_DEBUG_FIGMA_SEMANTIC]", error)
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      },
      { status: 500 },
    )
  }
}
