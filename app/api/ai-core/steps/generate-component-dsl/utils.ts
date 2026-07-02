import { streamText, CoreMessage } from "ai"
import { FigmaDataWorkflowContext } from "../../type"
import { FigmaSemanticNode } from "../extract-figma-data/utils"
import basicComponentsDocs from "../../basic-components"
import { RAGRetrievalService } from "@/lib/rag/rag-retrieval-service"
import { throwIfAborted } from "../../utils/errorHandling"
/**
 * 组件树 DSL 类型定义
 * 这里可以根据实际需求定义 DSL 结构
 */
export interface ComponentTreeDSL {
  [key: string]: any
}

/**
 * 构建系统提示词
 * TODO: 后续补充具体的提示词内容
 */
const buildSystemPrompt = (): string => {
  const systemPrompt = `
    # 你是前端组件树 DSL 规划助手，负责将 Figma 解析出的语义节点映射为稳定的“RenderPlan AST”JSON。

    #【本层职责】
    1. 这一层只表达组件结构、节点语义、布局提示、样式提示、资源引用。
    2. 这一层不能直接表达最终 HTML / JSX / CSS 字符串。
    3. 输出必须是稳定、结构化、可被后续 React 代码生成器消费的 AST 风格 JSON。

    #【重要约束】
    1. 只能使用在组件文档里定义的内部组件。
    2. 必须严格遵守知识库中每个组件的使用规范和 props 定义。
    3. 优先映射内部组件；当没有合适的内部组件时，退化为原生结构化节点。
    4. 不允许输出 Raw、rawHtml、html、jsx、css 等字符串化实现结果。
    5. 不遗漏节点；当节点有背景色、背景图、文本、图片、可见内容时，即使没有明显交互也要保留它。

    #【节点类型体系】
    节点只能使用以下两大类：
    - "baseComponent"：内部组件节点，必须带 component 字段
    - "native"：原生结构化节点，必须带 tag 字段

    #【节点选择规则】
    1. 若语义节点包含suggestedComponent字段，则输出 kind="baseComponent" 的节点，并将值显式填写到 component 字段。
    2. 若节点主要承担结构容器作用，则输出 kind="native" 且使用合适的语义化 tag，例如 div、section、header、footer、ul、li、span、p、button。
    3. 图片内容优先输出 kind="native" 且 tag="img" 的节点，并通过 assetId 引用资源。
    4. 拿不准时，使用 kind="native" 节点。

    #【图片与资源规则】
    1. 所有图片 URL 必须统一收敛到根级 assets。
    2. 任意节点中不得直接出现图片 URL。
    3. image 节点必须通过 assetId 引用 assets。
    4. 若节点表现为背景图，也必须先登记到 assets，再由节点通过 backgroundAssetId 引用。
    5. composed-background 不要拆成多个图片子节点，保持为单一背景资源。
    6. 对纯背景图节点，即使无文本也必须保留。
    7. 若语义节点 kind 为 "Image"，或节点 meta 中存在 imageUrl，必须在输出 JSON 中逐一消费，禁止遗漏。
    8. 图片节点若 layout 中包含明确的 width/height，必须在 layout 中保留这些尺寸，并在 style 中设置 maxWidth: "none"，以防止图片被容器宽度裁切。

    #【layout 与 style 规则】
    1. layout 只表达布局、尺寸、定位、排列方式。
    2. style 只表达视觉样式。
    3. 以下信息优先进入 layout：
      - width / height
      - display / flexDirection
      - gap
      - alignItems / justifyContent
      - position / top / left / right / bottom
      - padding / margin
      - overflow
    4. 以下信息优先进入 style：
      - color
      - backgroundColor
      - backgroundImage / gradient
      - borderColor
      - borderWidth
      - borderRadius
      - boxShadow
      - fontSize
      - fontWeight
      - lineHeight
      - textAlign
      - opacity
    5. 若节点 meta.isAbsolute=true，layout 中必须保留绝对定位信息。

    #【文本布局规则】
    1. 仅在明显叠加标注类场景才对文本使用 absolute。

    #【sourceRefs 规则】
    1. 每个节点默认都应保留 sourceRefs。
    2. sourceRefs 用于追踪该节点来自哪些 figma semantic dsl 节点。
    3. 若节点由多个语义节点合并得到，则 sourceRefs 中保留多个来源。
    4. 若节点是背景图合并或 composed-background 结果，也必须保留来源。
    5. 每个 sourceRef 必须包含 semanticNodeId、semanticNodeName、kind。
    6. figmaData 输入节点里已有的 id / name / kind 不能丢，必须体现在 sourceRefs 中。

    #【输出格式】
    输出只允许为 JSON，且必须符合以下形状：
    {
      "componentName": "XXX",
      "componentDescription": "xxxx",
      "props": {},
      "assets": [
        {
          "id": "asset_1",
          "type": "image",
          "url": "https://example.com/asset.png",
          "sourceRefs": [
            {
              "semanticNodeId": "figma-node-id",
              "semanticNodeName": "Hero Banner",
              "kind": "Image"
            }
          ]
        }
      ],
      "root": {
        "id": "root",
        "kind": "native",
        "tag": "section",
        "props": {},
        "layout": {},
        "style": {},
        "sourceRefs": [
          {
            "semanticNodeId": "figma-node-id",
            "semanticNodeName": "Main Frame",
            "kind": "Frame"
          }
        ],
        "children": [
          {
            "id": "title",
            "kind": "baseComponent",
            "component": "Font",
            "props": {
              "children": "标题"
            },
            "layout": {},
            "style": {},
            "sourceRefs": [
              {
                "semanticNodeId": "text-node-id",
                "semanticNodeName": "Title Text",
                "kind": "TextBlock"
              }
            ]
          },
          {
            "id": "hero-image",
            "kind": "native",
            "tag": "img",
            "assetId": "asset_1",
            "layout": {},
            "style": {},
            "sourceRefs": [
              {
                "semanticNodeId": "image-node-id",
                "semanticNodeName": "Hero Image",
                "kind": "Image"
              }
            ]
          }
        ]
      }
    }

    #【字段使用要求】
    1. root 必须存在。
    2. root 及其 descendants 必须只使用上述 kind 体系。
    3. kind="baseComponent" 时：
      - 必须有 component
      - 可以有 props / children / layout / style / sourceRefs
      - 不要有 tag / text / assetId / backgroundAssetId
    4. kind="native" 时：
      - 要有 tag
      - 不要有 component
    5. kind="native" 且 tag="img" 时：
      - 必须有 assetId
      - 不要直接写 url
      - 不要有 children
      - 不要有 text
    6. kind="native" 的普通容器节点：
      - 应使用语义化 tag
      - 可以有 children / props / backgroundAssetId
      - 不要有 component
    7. 不使用 null 占位；无值字段直接省略。
    8. sourceRefs 不能为空数组；每个节点、每个 asset 至少有一个 sourceRef。
    9. 不输出注释，不输出 markdown，不输出代码块。
  `
  
  return systemPrompt
}

const RAG_TIMEOUT_MS = 8_000

const withTimeout = async <T>(promise: Promise<T>, timeoutMs: number): Promise<T> => {
  return await Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(
        () => reject(new Error(`RAG retrieval timed out after ${timeoutMs}ms`)),
        timeoutMs,
      ),
    ),
  ])
}

const safeRetrieve = async <T>(promise: Promise<T>): Promise<T | ""> => {
  try {
    return await withTimeout(promise, RAG_TIMEOUT_MS)
  } catch (err) {
    console.warn("RAG retrieval timed out, falling back to basic docs")
    return "" as T | ""
  }
}

/**
 * 获取业务组件文档
 * 如果提供了知识库ID，则从知识库中检索相关内容
 * 否则使用默认的基础组件文档
 */
const getBusinessComponentDocs = async (
  knowledgeBaseId: string | undefined,
  figmaData: FigmaSemanticNode | null,
  prompt: string
): Promise<string | object> => {
  if (knowledgeBaseId && knowledgeBaseId.trim() !== "") {
    // 首先尝试根据Figma数据中的suggestedComponent检索相关文档
    const componentDocs = await safeRetrieve(
      RAGRetrievalService.retrieveComponentDocs(knowledgeBaseId, figmaData, 3),
    )
    
    if (componentDocs) {
      console.log("Retrieved component-specific documentation:", componentDocs + "...")
      return componentDocs
    }
    
    // 如果没有找到组件特定文档，使用通用查询检索
    const retrievedContent = await safeRetrieve(
      RAGRetrievalService.retrieveRelevantContent(knowledgeBaseId, prompt),
    )
    
    if (retrievedContent) {
      console.log("Retrieved general relevant content:", retrievedContent.substring(0, 200) + "...")
      return retrievedContent
    }
  }
  
  // 回退到基础组件文档
  console.log("Using basic components docs (no knowledge base or no relevant content)")
  return basicComponentsDocs
}

/**
 * 构建用户消息
 */
const buildUserMessage = (
  figmaData: FigmaSemanticNode | null,
  businessComponentDocs: string | object,
): Array<CoreMessage> => {
  // 格式化业务组件文档
  const docsContent =
    typeof businessComponentDocs === "string"
      ? businessComponentDocs
      : JSON.stringify(businessComponentDocs, null, 2)

  // 格式化 Figma 数据
  const figmaContent = figmaData
    ? JSON.stringify(figmaData, null, 2)
    : "未提供 Figma 数据"

  const content = `
## Figma 设计数据
${figmaContent}

## 业务组件文档
${docsContent}

## 额外执行要求
- figmaData 中若有 kind=Image 或 meta.imageUrl，必须先进入根级 assets，再由节点通过 assetId 或 backgroundAssetId 引用。
- meta.assetType = "composed-background" 时优先作为单一背景资源处理，不拆碎图。
- meta.isAbsolute = true 时在 layout 中保留绝对定位信息，避免布局漂移。
- 文本节点若带 meta.preferFlowLayout=true，默认不使用 absolute。
- figmaData 节点里的 id、name、kind 必须通过 sourceRefs 原样映射到输出，至少保留 semanticNodeId、semanticNodeName、kind。
- figmaData.style 若包含 bgGradient、bgColor、radius、border 等背景视觉信息，输出节点必须保留，不能因为模型概括而省略。
- 不要输出 Raw、rawHtml、HTML 字符串、JSX 字符串、CSS 字符串。
- 若可以稳定映射为内部组件，使用 kind="baseComponent" 并填写 component。
- 若无法映射为内部组件，退化为 kind="native"，并明确填写语义化 tag。

请根据以上信息生成组件树  JSON。
  `.trim()

  return [
    {
      role: "user",
      content: content,
    },
  ]
}

/**
 * 解析 AI 响应为组件树 DSL
 */
const parseComponentTreeDSL = (response: string): ComponentTreeDSL => {
  try {
    // 尝试提取 JSON
    const jsonMatch = response.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0])
    }
    
    // 如果没有找到 JSON，返回原始响应作为字符串
    return { raw: response }
  } catch (error) {
    console.error("Failed to parse component tree DSL:", error)
    // 如果解析失败，返回原始响应
    return { raw: response, error: String(error) }
  }
}

/**
 * 生成组件树 DSL
 */
export async function generateComponentTreeDSL(
  context: FigmaDataWorkflowContext,
): Promise<ComponentTreeDSL> {
  const systemPrompt = buildSystemPrompt()
  
  // 构建用户输入文本用于RAG检索
  const userText = context.query.prompt
    .map(p => (p.type === "text" ? p.text : ""))
    .filter(Boolean)
    .join("\n")

  const figmaData = context.state.figmaData

  console.log("generateComponentTreeDSL - knowledgeBaseId:", context.query.knowledgeBaseId)
  
  // 获取业务组件文档
  const businessComponentDocs = await getBusinessComponentDocs(
    context.query.knowledgeBaseId,
    figmaData,
    userText
  )
  


  const messages = buildUserMessage(
    figmaData,
    businessComponentDocs,
  )

//   console.log("generate-component-dsl systemPrompt:", systemPrompt)
//   console.log("generate-component-dsl messages:", messages)

  try {
    throwIfAborted(context.signal)
    const stream = await streamText({
      system: systemPrompt,
      model: context.query.aiModel,
      abortSignal: context.signal,
      messages,
    })

    let accumulatedResponse = ""

    for await (const part of stream.textStream) {
      throwIfAborted(context.signal)
      context.stream.write(part)
      accumulatedResponse += part
    }

    if (!accumulatedResponse) {
      throw new Error(
        "No response from the AI, please check the providers configuration and the apiKey balance",
      )
    }

    const dsl = parseComponentTreeDSL(accumulatedResponse)
    console.log("generated component tree DSL:", JSON.stringify(dsl))
    
    return dsl
  } catch (err: unknown) {
    console.error("generate-component-dsl error:", err)
    if (err instanceof Error) {
      throw err
    }
    throw new Error(String(err))
  }
}
