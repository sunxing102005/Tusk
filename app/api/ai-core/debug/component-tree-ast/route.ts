import { NextRequest, NextResponse } from "next/server"
import { LanguageModel } from "ai"
import { validateSession } from "@/lib/auth/middleware"
import { extractFigmaData } from "@/app/api/ai-core/steps/extract-figma-data"
import { generateComponentDSL } from "@/app/api/ai-core/steps/generate-component-dsl"
import { getAIClient } from "@/app/api/ai-core/utils/aiClient"
import { type AIProvider } from "@/lib/config/ai-providers"
import { type InitialWorkflowContext } from "@/app/api/ai-core/type"
import { type Prompt } from "@/lib/db/componentCode/types"

export const dynamic = "force-dynamic"

const DEFAULT_DEBUG_PROVIDER: AIProvider = "aliyun"
const DEFAULT_DEBUG_MODEL = "qwen3.7-plus"

function buildFigmaPrompt(fileKey: string, frameId: string): Prompt[] {
  return [
    {
      type: "text",
      text: `https://www.figma.com/design/${fileKey}/debug?node-id=${frameId}`,
    },
  ]
}

function getDebugModel(request: NextRequest): {
  provider: AIProvider
  model: string
} {
  const provider =
    (request.nextUrl.searchParams.get("provider")?.trim() as AIProvider | null) ||
    DEFAULT_DEBUG_PROVIDER
  const model =
    request.nextUrl.searchParams.get("model")?.trim() || DEFAULT_DEBUG_MODEL

  return { provider, model }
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

    const { provider, model } = getDebugModel(request)
    const aiModel = getAIClient(provider, model)
    const logs: string[] = []

    const baseContext: InitialWorkflowContext = {
      stream: {
        write: (chunk: string) => {
          logs.push(chunk)
        },
        close: () => {},
      },
      query: {
        prompt: buildFigmaPrompt(fileKey, frameId),
        aiModel: aiModel as LanguageModel,
        userId: "debug",
      },
    }

    const figmaContext = await extractFigmaData(baseContext)
    const dslContext = await generateComponentDSL(figmaContext)

    return NextResponse.json({
      ok: true,
      input: { fileKey, frameId },
      model: { provider, model },
      componentTreeDSL: dslContext.state.componentTreeDSL,
      logs,
    })
  } catch (error) {
    console.error("[AI_CORE_DEBUG_COMPONENT_TREE_AST]", error)
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      },
      { status: 500 },
    )
  }
}
