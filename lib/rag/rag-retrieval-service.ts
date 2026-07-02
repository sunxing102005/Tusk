import { connectToDatabase } from "@/lib/db/mongo"
import { DocumentChunk } from "@/lib/db/rag"
import { env } from "@/lib/env"
import { VectorSearchService } from "./vector-search-service"
import { PgVectorStore } from "./pgvector-store"

// RAG检索服务
export class RAGRetrievalService {
  private static normalizeComponentName(name: string): string {
    return name
      .trim()
      .toLowerCase()
      .replace(/组件$/u, "")
      .replace(/\s+/g, "")
  }

  private static buildComponentHeaderPatterns(componentName: string): RegExp[] {
    const escapedName = componentName.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    return [
      new RegExp(`^#\\s*${escapedName}(?:组件)?(?:的Props文档|组件文档)?\\s*$`, "im"),
      new RegExp(`^#\\s*${escapedName}(?:组件)?`, "im"),
    ]
  }

  private static matchesComponentChunk(content: string, componentName: string): boolean {
    const normalizedName = this.normalizeComponentName(componentName)
    if (!normalizedName) {
      return false
    }

    const firstNonEmptyLine = content
      .split("\n")
      .map(line => line.trim())
      .find(Boolean)

    if (!firstNonEmptyLine) {
      return false
    }

    if (this.buildComponentHeaderPatterns(componentName).some(pattern => pattern.test(firstNonEmptyLine))) {
      return true
    }

    return this.normalizeComponentName(firstNonEmptyLine).includes(normalizedName)
  }

  private static async fetchAllChunksWithMetadata(
    knowledgeBaseId: string
  ): Promise<Array<{ content: string; metadata?: Record<string, any> }>> {
    const usePgVector = env.VECTOR_STORE_TYPE === "pgvector"

    if (usePgVector) {
      return await PgVectorStore.fetchAllChunks(knowledgeBaseId)
    }

    await connectToDatabase()
    const chunks = await DocumentChunk.find({ knowledgeBaseId }).sort({
      documentId: 1,
      "metadata.chunkIndex": 1,
      createdAt: 1,
    })

    return chunks.map(chunk => ({
      content: chunk.content,
      metadata: chunk.metadata,
    }))
  }

  private static async retrieveExactComponentDocsFromChunks(
    knowledgeBaseId: string,
    componentNames: string[]
  ): Promise<string> {
    const allChunks = await this.fetchAllChunksWithMetadata(knowledgeBaseId)
    if (allChunks.length === 0) {
      return ""
    }

    const results: string[] = []

    for (const componentName of componentNames) {
      const matchedChunks = allChunks.filter(chunk =>
        this.matchesComponentChunk(chunk.content, componentName)
      )

      if (matchedChunks.length > 0) {
        results.push(
          `## Relevant documentation for component:\nComponentName: ${componentName}\n\n${matchedChunks
            .map(chunk => chunk.content)
            .join("\n\n---\n\n")}`
        )
      }
    }

    return results.join("\n\n===\n\n")
  }

  private static async fetchRecentChunksFallback(
    knowledgeBaseId: string,
    topK: number
  ): Promise<string> {
    try {
      const chunks = await PgVectorStore.fetchRecentChunks(knowledgeBaseId, topK)
      if (chunks.length > 0) {
        return chunks.map(chunk => chunk.content).join("\n\n---\n\n")
      }
    } catch (pgError) {
      console.error("PgVector fallback retrieval failed, trying MongoDB fallback:", pgError)
    }

    await connectToDatabase()
    const chunks = await DocumentChunk.find({ knowledgeBaseId }).sort({ createdAt: -1 }).limit(topK)
    return chunks.map(chunk => chunk.content).join("\n\n---\n\n")
  }

  private static async fetchAllChunksFallback(
    knowledgeBaseId: string
  ): Promise<string> {
    const usePgVector = env.VECTOR_STORE_TYPE === "pgvector"

    if (usePgVector) {
      const chunks = await PgVectorStore.fetchAllChunks(knowledgeBaseId)
      return chunks.map(chunk => chunk.content).join("\n\n---\n\n")
    }

    await connectToDatabase()
    const chunks = await DocumentChunk.find({ knowledgeBaseId }).sort({
      documentId: 1,
      "metadata.chunkIndex": 1,
      createdAt: 1,
    })
    return chunks.map(chunk => chunk.content).join("\n\n---\n\n")
  }

  // 从知识库中检索相关内容
  static async retrieveRelevantContent(
    knowledgeBaseId: string,
    query: string,
    topK: number = 5
  ): Promise<string> {
    try {
      const usePgVector = env.VECTOR_STORE_TYPE === "pgvector"

      // 如果没有配置OpenAI API key，使用降级方案
      if (!env.OPENAI_API_KEY) {
        if (usePgVector) {
          return await this.fetchRecentChunksFallback(knowledgeBaseId, topK)
        }

        await connectToDatabase()
        const chunks = await DocumentChunk.find({ knowledgeBaseId })
          .sort({ createdAt: -1 })
          .limit(topK)
        
        return chunks.map(chunk => chunk.content).join("\n\n---\n\n")
      }

      // 模型权限异常后在短时间内直接走降级，避免反复报错
      if (VectorSearchService.isEmbeddingTemporarilyDisabled()) {
        return await this.fetchAllChunksFallback(knowledgeBaseId)

        // if (usePgVector) {
        //   return await this.fetchRecentChunksFallback(knowledgeBaseId, topK)
        // }
        // await connectToDatabase()
        // const chunks = await DocumentChunk.find({ knowledgeBaseId })
        //   .sort({ createdAt: -1 })
        //   .limit(topK)
        // return chunks.map(chunk => chunk.content).join("\n\n---\n\n")
      }

      // 生成查询embedding
      const queryEmbedding = await VectorSearchService.generateQueryEmbedding(query)

      // 执行向量相似度搜索
      const relevantChunks = await VectorSearchService.searchRelevantChunks(
        knowledgeBaseId,
        queryEmbedding,
        topK
      )
      
      // 返回最相关的内容
      return relevantChunks
        .map(chunk => `${chunk.content} [Similarity: ${chunk.similarity.toFixed(4)}]`)
        .join("\n\n---\n\n")
    } catch (error) {
      if (VectorSearchService.isExpectedEmbeddingFailure(error)) {
        console.warn("Embedding unavailable, using fallback retrieval")
        return await this.fetchAllChunksFallback(knowledgeBaseId)
      } else {
        console.error("Error retrieving relevant content:", error)
      }

      // 降级到简单检索
      try {
        const usePgVector = env.VECTOR_STORE_TYPE === "pgvector"
        if (usePgVector) {
          return await this.fetchRecentChunksFallback(knowledgeBaseId, topK)
        }

        await connectToDatabase()
        const chunks = await DocumentChunk.find({ knowledgeBaseId })
          .sort({ createdAt: -1 })
          .limit(topK)
        return chunks.map(chunk => chunk.content).join("\n\n---\n\n")
      } catch (fallbackError) {
        console.error("Fallback retrieval also failed:", fallbackError)
        return ""
      }
    }
  }

  // 根据Figma数据中的suggestedComponent搜索相关文档
  static async retrieveComponentDocs(
    knowledgeBaseId: string,
    figmaData: any,
    topK: number = 3
  ): Promise<string> {
    try {
      if (!figmaData || !knowledgeBaseId) {
        return ""
      }

      // 提取suggestedComponent信息
      const suggestedComponents = this.extractSuggestedComponents(figmaData)
      if (suggestedComponents.length === 0) {
        return ""
      }

      // 为每个组件构建查询并搜索
      const componentQueries = Array.from(
        new Set(
          suggestedComponents
            .map(component => component.name?.trim())
            .filter((name): name is string => Boolean(name))
        )
      )

      const exactComponentDocs = await this.retrieveExactComponentDocsFromChunks(
        knowledgeBaseId,
        componentQueries
      )
      if (exactComponentDocs) {
        return exactComponentDocs
      }

      const ragQueries = componentQueries.map(name => `ComponentName: ${name}`)

      // embedding 被临时禁用时，retrieveRelevantContent 已经是全量降级检索。
      // 这里如果继续按组件循环，会把同一批全量文档重复拼接多次，导致结果不全/顺序混乱。
      if (VectorSearchService.isEmbeddingTemporarilyDisabled()) {
        return await this.fetchAllChunksFallback(knowledgeBaseId)
      }

      const allResults: string[] = []
      
      for (const query of ragQueries) {
        // 可能在上一轮检索中才触发 embedding 禁用，下一轮开始前直接切到全量返回，
        // 避免出现“部分topK + 全量”的混合结果。
        if (VectorSearchService.isEmbeddingTemporarilyDisabled()) {
          return await this.fetchAllChunksFallback(knowledgeBaseId)
        }

        const relevantContent = await this.retrieveRelevantContent(knowledgeBaseId, query, topK)
        if (relevantContent) {
        // console.log("relevantContent==>",relevantContent)
          allResults.push(`## Relevant documentation for component:\n${query}\n\n${relevantContent}`)
        }
      }

      return allResults.join("\n\n===\n\n")
    } catch (error) {
      console.error("Error retrieving component docs:", error)
      return ""
    }
  }

  // 从Figma数据中提取suggestedComponent信息
  private static extractSuggestedComponents(figmaData: any): Array<{ name: string; description?: string; props?: any }> {
    const components: Array<{ name: string; description?: string; props?: any }> = []
    const visited = new WeakSet<object>()
    
    const extractFromNode = (node: any) => {
      if (!node || typeof node !== "object") {
        return
      }

      if (visited.has(node)) {
        return
      }
      visited.add(node)

      if (Array.isArray(node)) {
        node.forEach(extractFromNode)
        return
      }

      // 检查suggestedComponent字段
      if (node.suggestedComponent) {
        components.push({
          name: node.suggestedComponent.name || node.suggestedComponent,
          description: node.suggestedComponent.description,
          props: node.suggestedComponent.props
        })
      }
      
      // 递归检查子节点（优先，保证树结构顺序稳定）
      if (Array.isArray(node.children)) {
        node.children.forEach(extractFromNode)
      }
      
      // 检查其他可能的字段，跳过 children，避免重复递归造成顺序打乱
      Object.entries(node).forEach(([key, value]) => {
        if (key !== "children" && typeof value === "object" && value !== null) {
          extractFromNode(value)
        }
      })
    }

    extractFromNode(figmaData)
    return components
  }
}
