import { NextRequest } from "next/server"
import { connectToDatabase } from "@/lib/db/mongo"
import { KnowledgeBase } from "@/lib/db/rag"
import { join } from "path"
import { mkdir } from "fs/promises"

// 确保上传目录存在
const UPLOAD_DIR = join(process.cwd(), "public", "uploads", "rag")
await mkdir(UPLOAD_DIR, { recursive: true })

const normalizeChunkingConfig = (chunkingConfig: any) => {
  if (!chunkingConfig || typeof chunkingConfig !== "object") {
    return {
      type: "length",
      chunkSize: 1000,
      chunkOverlap: 200,
      customSeparator: "\n\n",
    }
  }

  if (chunkingConfig.type === "custom") {
    return {
      ...chunkingConfig,
      customSeparator: chunkingConfig.customSeparator ?? chunkingConfig.separator ?? "\n\n",
    }
  }

  return chunkingConfig
}

// GET: 获取所有知识库
export async function GET() {
  try {
    await connectToDatabase()
    const knowledgeBases = await KnowledgeBase.find().sort({ createdAt: -1 })
    return Response.json({ success: true, data: knowledgeBases })
  } catch (error) {
    console.error("Error fetching knowledge bases:", error)
    return Response.json({ success: false, error: "Failed to fetch knowledge bases" }, { status: 500 })
  }
}

// POST: 创建新知识库
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, description, chunkingConfig } = body

    if (!name) {
      return Response.json({ success: false, error: "Name is required" }, { status: 400 })
    }

    await connectToDatabase()
    const knowledgeBase = new KnowledgeBase({
      name,
      description: description || "",
      chunkingConfig: normalizeChunkingConfig(chunkingConfig),
    })

    await knowledgeBase.save()
    return Response.json({ success: true, data: knowledgeBase })
  } catch (error) {
    console.error("Error creating knowledge base:", error)
    return Response.json({ success: false, error: "Failed to create knowledge base" }, { status: 500 })
  }
}
