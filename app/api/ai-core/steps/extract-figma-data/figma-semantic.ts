import { env } from "@/lib/env"

export type SemanticNodeKind =
  | "Root"
  | "Frame"
  | "Group"
  | "ButtonLike"
  | "TextBlock"
  | "CardLike"
  | "List"
  | "ListItem"
  | "IconText"
  | "Image"
  | "RawContainer"
  | "Raw"

export interface LayoutInfo {
  x?: number
  y?: number
  width?: number
  height?: number
}

export interface StyleInfo {
  fontSize?: number
  fontWeight?: number
  textColor?: string
  bgColor?: string
  bgGradient?: string
  radius?: number
  hasShadow?: boolean
  borderColor?: string
  borderWidth?: number
  borderTopLeftRadius?: number
  borderTopRightRadius?: number
  borderBottomRightRadius?: number
  borderBottomLeftRadius?: number
}

export interface BaseSemanticNode<TKind extends SemanticNodeKind> {
  id: string
  name?: string
  kind: TKind
  suggestedComponent?: string
  layout?: LayoutInfo
  style?: StyleInfo
}

export interface SemanticNodeLayoutMeta {
  sourceType: FigmaNodeType
  layoutPositioning?: "AUTO" | "ABSOLUTE" | string
  isAbsolute?: boolean
}

export interface SemanticImageNodeMeta extends SemanticNodeLayoutMeta {
  imageRef?: string
  imageScaleMode?: string
  imageUrl?: string
  assetType?: "composed-background"
  flattenScore?: number
  flattenReasons?: FlattenReason[]
  flattenedFromNodeIds?: string[]
}

export interface RootSemanticNode extends BaseSemanticNode<"Root"> {
  children: SemanticNode[]
  meta?: SemanticNodeLayoutMeta
}

export interface FrameSemanticNode extends BaseSemanticNode<"Frame"> {
  children: SemanticNode[]
  meta?: SemanticNodeLayoutMeta
}

export interface ButtonLikeSemanticNode extends BaseSemanticNode<"ButtonLike"> {
  text?: string
  meta?: SemanticNodeLayoutMeta
  children: []
}

export interface TextBlockSemanticNode extends BaseSemanticNode<"TextBlock"> {
  text: string
}

export interface ListSemanticNode extends BaseSemanticNode<"List"> {
  children: SemanticNode[]
  meta?: SemanticNodeLayoutMeta
}

export interface ListItemSemanticNode extends BaseSemanticNode<"ListItem"> {
  children?: SemanticNode[]
  text?: string
  meta?: SemanticNodeLayoutMeta
}

export interface IconTextSemanticNode extends BaseSemanticNode<"IconText"> {
  children: SemanticNode[]
  text?: string
  meta?: SemanticNodeLayoutMeta
}

export interface ImageSemanticNode extends BaseSemanticNode<"Image"> {
  meta: SemanticImageNodeMeta
  children: []
}

export interface RawContainerSemanticNode extends BaseSemanticNode<"RawContainer"> {
  children: SemanticNode[]
  meta?: SemanticNodeLayoutMeta
}

export interface RawSemanticNode extends BaseSemanticNode<"Raw"> {
  meta?: SemanticNodeLayoutMeta
}

export interface GroupSemanticNode extends BaseSemanticNode<"Group"> {
  children: SemanticNode[]
  meta?: SemanticNodeLayoutMeta
}

export interface CardLikeSemanticNode extends BaseSemanticNode<"CardLike"> {
  children: SemanticNode[]
  meta?: SemanticNodeLayoutMeta
}

export type SemanticNode =
  | RootSemanticNode
  | FrameSemanticNode
  | GroupSemanticNode
  | ButtonLikeSemanticNode
  | TextBlockSemanticNode
  | CardLikeSemanticNode
  | ListSemanticNode
  | ListItemSemanticNode
  | IconTextSemanticNode
  | ImageSemanticNode
  | RawContainerSemanticNode
  | RawSemanticNode

export interface FigmaSemanticNode {
  root: SemanticNode
}

type FigmaNodeType =
  | "DOCUMENT"
  | "CANVAS"
  | "FRAME"
  | "GROUP"
  | "RECTANGLE"
  | "TEXT"
  | "ELLIPSE"
  | "POLYGON"
  | "VECTOR"
  | "LINE"
  | "COMPONENT"
  | "INSTANCE"
  | "COMPONENT_SET"
  | string

interface FigmaPaint {
  type: "SOLID" | "IMAGE" | string
  visible?: boolean
  opacity?: number
  blendMode?: string
  color?: {
    r: number
    g: number
    b: number
    a?: number
  }
  imageRef?: string
  scaleMode?: string
  gradientHandlePositions?: Array<{
    x: number
    y: number
  }>
  gradientStops?: Array<{
    color: {
      r: number
      g: number
      b: number
      a?: number
    }
    position: number
  }>
}

interface FigmaEffect {
  type: "DROP_SHADOW" | "INNER_SHADOW" | "LAYER_BLUR" | "BACKGROUND_BLUR" | string
  visible?: boolean
  radius?: number
}

interface FigmaTextStyle {
  fontSize?: number
  fontWeight?: number
  lineHeightPx?: number
  lineHeightPercent?: number
}

interface FigmaBBox {
  x: number
  y: number
  width: number
  height: number
}

interface FigmaNode {
  id: string
  name: string
  type: FigmaNodeType
  visible?: boolean
  opacity?: number
  children?: FigmaNode[]
  absoluteBoundingBox?: FigmaBBox
  fills?: FigmaPaint[]
  strokes?: FigmaPaint[]
  strokeWeight?: number
  cornerRadius?: number
  cornerRadii?: number[]
  effects?: FigmaEffect[]
  background?: FigmaPaint[]
  characters?: string
  style?: FigmaTextStyle
  componentId?: string
  parent?: FigmaNode
  rectangleCornerRadii?: number[]
  isMask?: boolean
  clipsContent?: boolean
  blendMode?: string
  layoutPositioning?: "AUTO" | "ABSOLUTE" | string
  reactions?: Array<Record<string, any>>
}

export interface FigmaNodesResponse {
  nodes: {
    [id: string]: {
      document: FigmaNode
      components?: any
    }
  }
}

interface FigmaFileImagesResponse {
  meta?: {
    images?: Record<string, string>
  }
  images?: Record<string, string>
}

interface FigmaRenderImagesResponse {
  images?: Record<string, string>
}

interface FigmaDSLItem {
  frameId: string
  root: SemanticNode
}

const FIGMA_API_BASE = "https://api.figma.com/v1"
const FLATTEN_MIN_IMAGE_NODES = Math.max(1, Math.floor(env.FIGMA_FLATTEN_MIN_IMAGE_NODES))
const RENDER_SCALE = Math.max(1, Math.min(4, env.FIGMA_FLATTEN_RENDER_SCALE))
const RENDER_BATCH_SIZE = Math.max(1, Math.floor(env.FIGMA_RENDER_BATCH_SIZE))

type FlattenReason =
  | "sibling-simple-visual"
  | "vector-shape-only-container"

interface FlattenCandidate {
  nodeId: string
  score: number
  reasons: FlattenReason[]
  fragmentNodeIds: string[]
}

interface BuildContext {
  imageFillUrlByRef: Map<string, string>
  flattenedRenderUrlByNodeId: Map<string, string>
  flattenCandidatesByNodeId: Map<string, FlattenCandidate>
  rootOrigin: {
    x: number
    y: number
  }
}

function getFigmaHeaders() {
  const token = env.FIGMA_API_TOKEN
  if (!token) {
    throw new Error("Missing FIGMA_API_TOKEN in environment variables.")
  }
  return {
    "X-Figma-Token": token,
  }
}

export async function fetchFigmaNodes(
  fileKey: string,
  nodeIds: string[],
): Promise<FigmaNodesResponse> {
  const idsParam = encodeURIComponent(nodeIds.join(","))
  const url = `${FIGMA_API_BASE}/files/${fileKey}/nodes?ids=${idsParam}`
  const response = await fetch(url, {
    headers: getFigmaHeaders(),
  })
  if (!response.ok) {
    const detail = await response.text()
    throw new Error(`Figma API error ${response.status}: ${detail}`)
  }
  return (await response.json()) as FigmaNodesResponse
}

async function fetchFigmaImageFillUrls(fileKey: string): Promise<Map<string, string>> {
  const url = `${FIGMA_API_BASE}/files/${fileKey}/images`
  const response = await fetch(url, {
    headers: getFigmaHeaders(),
  })
  if (!response.ok) {
    const detail = await response.text()
    throw new Error(`Figma file images API error ${response.status}: ${detail}`)
  }
  const data = (await response.json()) as FigmaFileImagesResponse
  const images = data.meta?.images || data.images || {}
  return new Map(Object.entries(images).filter(([, value]) => typeof value === "string" && value))
}

async function fetchFigmaRenderedNodeUrls(
  fileKey: string,
  nodeIds: string[],
): Promise<Map<string, string>> {
  const results = new Map<string, string>()
  if (nodeIds.length === 0) return results

  for (let i = 0; i < nodeIds.length; i += RENDER_BATCH_SIZE) {
    const chunk = nodeIds.slice(i, i + RENDER_BATCH_SIZE)
    const idsParam = encodeURIComponent(chunk.join(","))
    const url = `${FIGMA_API_BASE}/images/${fileKey}?ids=${idsParam}&format=png&scale=${RENDER_SCALE}`
    const response = await fetch(url, {
      headers: getFigmaHeaders(),
    })
    if (!response.ok) {
      const detail = await response.text()
      throw new Error(`Figma render images API error ${response.status}: ${detail}`)
    }
    const data = (await response.json()) as FigmaRenderImagesResponse
    for (const [id, imageUrl] of Object.entries(data.images || {})) {
      if (imageUrl) {
        results.set(id, imageUrl)
      }
    }
  }
  return results
}

function getBBox(node: FigmaNode): FigmaBBox | undefined {
  return node.absoluteBoundingBox
}

function isInvisible(node: FigmaNode): boolean {
  if (node.visible === false) return true
  if (typeof node.opacity === "number" && node.opacity === 0) return true
  const box = getBBox(node)
  if (box && (box.width < 1 || box.height < 1)) return true
  return false
}

function getSolidFill(node: FigmaNode): FigmaPaint | undefined {
  return (node.fills || []).find(
    f => f.visible !== false && f.type === "SOLID" && (f.opacity ?? 1) > 0,
  )
}

function getImageFill(node: FigmaNode): FigmaPaint | undefined {
  return (node.fills || []).find(
    f => f.visible !== false && f.type === "IMAGE" && (f.opacity ?? 1) > 0 && !!f.imageRef,
  )
}

function getSolidBg(node: FigmaNode): FigmaPaint | undefined {
  return (node.background || []).find(
    f => f.visible !== false && f.type === "SOLID" && (f.opacity ?? 1) > 0,
  )
}

function getGradientFill(node: FigmaNode): FigmaPaint | undefined {
  return (node.fills || []).find(
    f =>
      f.visible !== false &&
      f.type.startsWith("GRADIENT_") &&
      (f.opacity ?? 1) > 0 &&
      !!f.gradientStops?.length,
  )
}

function getGradientBg(node: FigmaNode): FigmaPaint | undefined {
  return (node.background || []).find(
    f =>
      f.visible !== false &&
      f.type.startsWith("GRADIENT_") &&
      (f.opacity ?? 1) > 0 &&
      !!f.gradientStops?.length,
  )
}

function getSolidStroke(node: FigmaNode): FigmaPaint | undefined {
  return (node.strokes || []).find(
    f => f.visible !== false && f.type === "SOLID" && (f.opacity ?? 1) > 0,
  )
}

const to255 = (x: number) => Math.max(0, Math.min(255, Math.round(x * 255)))

function figmaColorToHex(paint?: FigmaPaint): string | undefined {
  if (!paint || paint.type !== "SOLID" || !paint.color) return

  const { r, g, b } = paint.color
  const opacity = typeof paint.opacity === "number" ? paint.opacity : 1
  const alpha = Math.max(0, Math.min(1, opacity))
  const r255 = to255(r)
  const g255 = to255(g)
  const b255 = to255(b)
  const hex = (v: number) => v.toString(16).padStart(2, "0")

  if (alpha >= 0.999) {
    return `#${hex(r255)}${hex(g255)}${hex(b255)}`
  }

  const a255 = to255(alpha)
  return `#${hex(r255)}${hex(g255)}${hex(b255)}${hex(a255)}`
}

function figmaRgbaToHex(color?: {
  r: number
  g: number
  b: number
  a?: number
}): string | undefined {
  if (!color) return undefined

  const r255 = to255(color.r)
  const g255 = to255(color.g)
  const b255 = to255(color.b)
  const alpha = Math.max(0, Math.min(1, color.a ?? 1))
  const hex = (v: number) => v.toString(16).padStart(2, "0")

  if (alpha >= 0.999) {
    return `#${hex(r255)}${hex(g255)}${hex(b255)}`
  }

  const a255 = to255(alpha)
  return `#${hex(r255)}${hex(g255)}${hex(b255)}${hex(a255)}`
}

function gradientPaintToCss(paint?: FigmaPaint): string | undefined {
  if (
    !paint ||
    !paint.type.startsWith("GRADIENT_") ||
    !paint.gradientStops?.length
  ) {
    return undefined
  }

  const handles = paint.gradientHandlePositions || []
  const start = handles[0]
  const end = handles[1]
  let angle = 180

  if (start && end) {
    const dx = end.x - start.x
    const dy = end.y - start.y
    angle = (Math.atan2(dy, dx) * 180) / Math.PI + 90
    if (angle < 0) angle += 360
  }

  const stops = paint.gradientStops
    .map(stop => {
      const color = figmaRgbaToHex(stop.color)
      if (!color) return undefined
      const position = Math.round(stop.position * 100)
      return `${color} ${position}%`
    })
    .filter(Boolean)

  if (stops.length === 0) {
    return undefined
  }

  return `linear-gradient(${Math.round(angle)}deg, ${stops.join(", ")})`
}

function hasShadow(node: FigmaNode): boolean {
  return !!(node.effects || []).find(
    e => e.visible !== false && (e.type === "DROP_SHADOW" || e.type === "INNER_SHADOW"),
  )
}

function normalizeText(text?: string): string | undefined {
  if (!text) return
  const t = text.replace(/\s+/g, " ").trim()
  return t || undefined
}

function lower(name?: string): string {
  return (name || "").toLowerCase()
}

function isTextNode(node: FigmaNode): boolean {
  return node.type === "TEXT"
}

function hasImageFill(node: FigmaNode): boolean {
  return !!getImageFill(node)
}

function isButtonLike(node: FigmaNode): boolean {
  const name = lower(node.name)
  if (name === "\u5e38\u89c4\u6309\u94ae") return true
  return false
}

function isRawContainer(node: FigmaNode): boolean {
  return node.type === "FRAME" || node.type === "GROUP" || node.type === "COMPONENT" || node.type === "INSTANCE"
}

function detectListLike(
  children: SemanticNode[],
): { isList: boolean; asListItems: SemanticNode[] } {
  if (!children || children.length < 3) {
    return { isList: false, asListItems: children }
  }

  const boxes: LayoutInfo[] = children.map(c => c.layout || {})
  let similar = true

  for (let i = 1; i < boxes.length; i += 1) {
    const a = boxes[0]
    const b = boxes[i]
    if (!a.width || !a.height || !b.width || !b.height) {
      similar = false
      break
    }
    const widthDiff = Math.abs(a.width - b.width) / a.width
    const heightDiff = Math.abs(a.height - b.height) / a.height
    if (widthDiff > 0.1 || heightDiff > 0.3) {
      similar = false
      break
    }
  }

  if (!similar) {
    return { isList: false, asListItems: children }
  }

  const items = children.map(c => ({
    ...c,
    kind: "ListItem" as const,
  }))

  return { isList: true, asListItems: items }
}

function toStyleInfo(node: FigmaNode): StyleInfo | undefined {
  const style: StyleInfo = {}
  const fill = getSolidFill(node)
  const background = getSolidBg(node)
  const gradientFill = getGradientFill(node)
  const gradientBackground = getGradientBg(node)
  const stroke = getSolidStroke(node)

  if (node.style?.fontSize) style.fontSize = node.style.fontSize
  if (node.style?.fontWeight) style.fontWeight = node.style.fontWeight

  if (fill) {
    const color = figmaColorToHex(fill)
    if (node.type === "TEXT") {
      if (color) style.textColor = color
    } else {
      if (color) style.bgColor = color
    }
  }

  if (background) {
    const bg = figmaColorToHex(background)
    if (bg) style.bgColor = bg
  }

  const bgGradient = gradientPaintToCss(gradientBackground || gradientFill)
  if (bgGradient) {
    style.bgGradient = bgGradient
  }

  if (stroke && (node.strokeWeight || 0) > 0) {
    const color = figmaColorToHex(stroke)
    if (color) style.borderColor = color
    style.borderWidth = node.strokeWeight
  }

  if (typeof node.cornerRadius === "number") {
    style.radius = node.cornerRadius
  }

  if (node.rectangleCornerRadii?.length === 4) {
    const radiusArr = node.rectangleCornerRadii
    style.borderTopLeftRadius = radiusArr[0]
    style.borderTopRightRadius = radiusArr[1]
    style.borderBottomRightRadius = radiusArr[2]
    style.borderBottomLeftRadius = radiusArr[3]
  }

  if (hasShadow(node)) {
    style.hasShadow = true
  }

  if (Object.keys(style).length === 0) return undefined
  return style
}

function toRelativeLayoutInfo(node: FigmaNode, ctx: BuildContext, depth: number): LayoutInfo | undefined {
  const box = getBBox(node)
  if (!box) return undefined

  // 坐标统一相对 Figma 链接中的根节点（frame）原点
  const x = box.x - ctx.rootOrigin.x
  const y = box.y - ctx.rootOrigin.y
  return {
    x: depth === 0 ? 0 : x,
    y: depth === 0 ? 0 : y,
    width: box.width,
    height: box.height,
  }
}

function collectImageRefs(node: FigmaNode, refs: Set<string>) {
  const imageFill = getImageFill(node)
  if (imageFill?.imageRef) {
    refs.add(imageFill.imageRef)
  }
  for (const child of node.children || []) {
    collectImageRefs(child, refs)
  }
}

function isBlendNode(node: FigmaNode): boolean {
  if (!node.blendMode) return false
  return node.blendMode !== "PASS_THROUGH" && node.blendMode !== "NORMAL"
}

function isSimpleVisualLeaf(node: FigmaNode): boolean {
  if ((node.children || []).length > 0) return false
  if (node.type === "TEXT") return false

  if (hasImageFill(node)) return true
  if (isBlendNode(node) || node.isMask || node.clipsContent) return true

  // 形状/向量类节点
  if (
    node.type === "RECTANGLE" ||
    node.type === "ELLIPSE" ||
    node.type === "POLYGON" ||
    node.type === "VECTOR" ||
    node.type === "LINE" ||
    node.type === "STAR" ||
    node.type === "BOOLEAN_OPERATION"
  ) {
    return true
  }

  // 非文本且有可见填充/描边，也视作简单视觉叶子节点
  if ((node.fills && node.fills.length > 0) || (node.strokes && node.strokes.length > 0)) {
    return true
  }

  return false
}

function isShapeOrVectorType(nodeType: FigmaNodeType): boolean {
  return (
    nodeType === "RECTANGLE" ||
    nodeType === "ELLIPSE" ||
    nodeType === "POLYGON" ||
    nodeType === "VECTOR" ||
    nodeType === "LINE" ||
    nodeType === "STAR" ||
    nodeType === "BOOLEAN_OPERATION"
  )
}

function collectVisibleLeafNodes(node: FigmaNode): FigmaNode[] {
  const leaves: FigmaNode[] = []
  const walk = (current: FigmaNode) => {
    if (isInvisible(current)) return
    const children = current.children || []
    if (children.length === 0) {
      leaves.push(current)
      return
    }
    for (const child of children) {
      walk(child)
    }
  }
  for (const child of node.children || []) {
    walk(child)
  }
  return leaves
}

function detectFlattenCandidates(root: FigmaNode): FlattenCandidate[] {
  const candidatesByParentId = new Map<string, FlattenCandidate>()
  const vectorShapeCandidatesByNodeId = new Map<string, FlattenCandidate>()
  const stack: FigmaNode[] = [root]

  while (stack.length > 0) {
    const current = stack.pop()!
    for (const child of current.children || []) stack.push(child)

    // 规则A：若容器下仅有向量/形状叶子，直接将该容器渲染为单图
    if (isRawContainer(current) && current.parent) {
      const leaves = collectVisibleLeafNodes(current)
      if (leaves.length > 0) {
        const onlySimpleVisualLeaves = leaves.every(isSimpleVisualLeaf)
        const hasShapeOrVectorLeaf = leaves.some(leaf => isShapeOrVectorType(leaf.type))
        if (onlySimpleVisualLeaves && hasShapeOrVectorLeaf) {
          vectorShapeCandidatesByNodeId.set(current.id, {
            nodeId: current.id,
            score: 1,
            reasons: ["vector-shape-only-container"],
            fragmentNodeIds: leaves.map(l => l.id),
          })
        }
      }
    }

    // 规则C：BOOLEAN_OPERATION 等形状类节点含子节点时，应整体渲染为图片
    // （子节点只是形状的组成部分，不应单独作为语义节点输出）
    if (isShapeOrVectorType(current.type) && (current.children || []).length > 0) {
      const existing = vectorShapeCandidatesByNodeId.get(current.id)
      if (!existing) {
        vectorShapeCandidatesByNodeId.set(current.id, {
          nodeId: current.id,
          score: 1,
          reasons: ["vector-shape-only-container"],
          fragmentNodeIds: [current.id],
        })
      }
    }
    
    // 规则B：图片节点与"简单视觉兄弟"拼图场景，父级 flatten
    if (!hasImageFill(current)) {
      continue
    }
    const parent = current.parent
    if (!parent || !isRawContainer(parent)) {
      continue
    }

    const siblings = (parent.children || []).filter(s => !isInvisible(s))
    const siblingNodes = siblings.filter(s => s.id !== current.id)
    if (siblingNodes.length === 0) {
      continue
    }
    const imageSiblingCount = siblings.filter(hasImageFill).length
    if (imageSiblingCount < FLATTEN_MIN_IMAGE_NODES) {
      continue
    }

    // 若图片节点兄弟中存在有子节点的复杂结构，视为独立图片，不做父级 flatten。
    const hasSiblingWithChildren = siblingNodes.some(s => (s.children || []).length > 0)
    if (hasSiblingWithChildren) {
      continue
    }

    // 兄弟只包含向量/填充/形状（且都为叶子）时，使用父节点 flatten。
    const allSimpleVisualSiblings = siblingNodes.every(isSimpleVisualLeaf)
    if (!allSimpleVisualSiblings) {
      continue
    }

    const fragmentNodeIds = siblings.map(n => n.id)
    const existing = candidatesByParentId.get(parent.id)
    if (existing) {
      const merged = new Set([...existing.fragmentNodeIds, ...fragmentNodeIds])
      existing.fragmentNodeIds = Array.from(merged)
      continue
    }

    candidatesByParentId.set(parent.id, {
      nodeId: parent.id,
      score: 1,
      reasons: ["sibling-simple-visual"],
      fragmentNodeIds,
    })
  }

  return [
    ...Array.from(candidatesByParentId.values()),
    ...Array.from(vectorShapeCandidatesByNodeId.values()),
  ]
}

function createNodeMeta(
  node: FigmaNode,
  ctx: BuildContext,
  extraMeta?: Partial<SemanticImageNodeMeta>,
): SemanticNodeLayoutMeta | SemanticImageNodeMeta {
  const meta: SemanticImageNodeMeta = {
    sourceType: node.type,
  }
  if (node.layoutPositioning && node.type !== "TEXT") {
    meta.layoutPositioning = node.layoutPositioning
    meta.isAbsolute = node.layoutPositioning === "ABSOLUTE"
  }

  const imageFill = getImageFill(node)
  if (imageFill?.imageRef) {
    meta.imageRef = imageFill.imageRef
    meta.imageScaleMode = imageFill.scaleMode
    const imageUrl = ctx.imageFillUrlByRef.get(imageFill.imageRef)
    if (imageUrl) {
      meta.imageUrl = imageUrl
    }
  }

  if (extraMeta) {
    Object.assign(meta, extraMeta)
  }

  return meta
}

function postProcessChildren(children: SemanticNode[]): SemanticNode[] {
  return children
}

function toSemanticNode(node: FigmaNode, ctx: BuildContext, depth = 0): SemanticNode | null {
  if (isInvisible(node)) return null

  const layout = toRelativeLayoutInfo(node, ctx, depth)
  const style = toStyleInfo(node)
  const name = node.name

  // 图片节点不需要背景色/渐变，图片本身已包含视觉内容
  const imageStyle = (s: StyleInfo | undefined): StyleInfo | undefined => {
    if (!s) return undefined
    const { bgColor, bgGradient, ...rest } = s as any
    return Object.keys(rest).length > 0 ? rest : undefined
  }

  if (isTextNode(node)) {
    const text = normalizeText(node.characters)
    if (!text) return null
    return {
      id: node.id,
      name,
      kind: "TextBlock",
      suggestedComponent: "Font",
      text,
      layout: layout
        ? {
            width: layout.width,
          height: layout.height,
        }
        : undefined,
      style,
    }
  }

  if (isButtonLike(node)) {
    const textChild = (node.children || []).find(
      c => isTextNode(c) && normalizeText(c.characters),
    )
    const text = normalizeText(textChild?.characters) || normalizeText(node.name)

    return {
      id: node.id,
      name,
      kind: "ButtonLike",
      suggestedComponent: "Button",
      text: text || undefined,
      layout,
      style,
      meta: createNodeMeta(node, ctx),
      children: [],
    }
  }

  const imageFill = getImageFill(node)
  if (imageFill?.imageRef && !isRawContainer(node)) {
    return {
      id: node.id,
      name,
      kind: "Image",
      layout,
      style: imageStyle(style),
      meta: createNodeMeta(node, ctx),
      children: [],
    }
  }

  if (isRawContainer(node)) {
    const flattenCandidate = ctx.flattenCandidatesByNodeId.get(node.id)
    const flattenedImageUrl = flattenCandidate
      ? ctx.flattenedRenderUrlByNodeId.get(node.id)
      : undefined

    if (flattenCandidate && flattenedImageUrl) {
      return {
        id: node.id,
        name,
        kind: "Image",
        layout,
        style: imageStyle(style),
        meta: createNodeMeta(node, ctx, {
          imageUrl: flattenedImageUrl,
          assetType: "composed-background",
          flattenScore: flattenCandidate.score,
          flattenReasons: flattenCandidate.reasons,
          flattenedFromNodeIds: flattenCandidate.fragmentNodeIds,
        }),
        children: [],
      }
    }

    const children: SemanticNode[] = []
    for (const child of node.children || []) {
      const sn = toSemanticNode(child, ctx, depth + 1)
      if (sn) children.push(sn)
    }

    const processedChildren = postProcessChildren(children)
    const { isList, asListItems } = detectListLike(processedChildren)

    if (isList) {
      return {
        id: node.id,
        name,
        kind: "List",
        layout,
        style,
        meta: createNodeMeta(node, ctx),
        children: asListItems,
      }
    }

    return {
      id: node.id,
      name,
      kind: depth === 0 ? "Frame" : "RawContainer",
      layout,
      style,
      meta: createNodeMeta(node, ctx),
      children: processedChildren,
    }
  }

  // 形状类节点（BOOLEAN_OPERATION 等）含有子节点时，优先作为整体图片处理
  if (isShapeOrVectorType(node.type) && (node.children || []).length > 0) {
    const flattenCandidate = ctx.flattenCandidatesByNodeId.get(node.id)
    const flattenedImageUrl = flattenCandidate
      ? ctx.flattenedRenderUrlByNodeId.get(node.id)
      : undefined

    if (flattenCandidate && flattenedImageUrl) {
      return {
        id: node.id,
        name,
        kind: "Image",
        layout,
        style: imageStyle(style),
        meta: createNodeMeta(node, ctx, {
          imageUrl: flattenedImageUrl,
          assetType: "composed-background",
          flattenScore: flattenCandidate.score,
          flattenReasons: flattenCandidate.reasons,
          flattenedFromNodeIds: flattenCandidate.fragmentNodeIds,
        }),
        children: [],
      }
    }

    // 兜底：若渲染 URL 不可用，递归处理子节点
    const fallbackChildren: SemanticNode[] = []
    for (const child of node.children || []) {
      const sn = toSemanticNode(child, ctx, depth + 1)
      if (sn) fallbackChildren.push(sn)
    }
    if (fallbackChildren.length > 0) {
      return {
        id: node.id,
        name,
        kind: "RawContainer",
        layout,
        style,
        meta: createNodeMeta(node, ctx),
        children: fallbackChildren,
      }
    }
  }

  return {
    id: node.id,
    name,
    kind: "Raw",
    layout,
    style,
    meta: createNodeMeta(node, ctx),
  }
}

function buildDSLForFrame(frameId: string, frameNode: FigmaNode, ctx: BuildContext): FigmaDSLItem {
  const rootSemantic = toSemanticNode(frameNode, ctx, 0)
  const root: SemanticNode =
    rootSemantic ||
    ({
      id: frameNode.id,
      name: frameNode.name,
      kind: "Root",
      layout: toRelativeLayoutInfo(frameNode, ctx, 0),
      style: toStyleInfo(frameNode),
      children: [],
      meta: createNodeMeta(frameNode, ctx),
    } as SemanticNode)

  return {
    frameId,
    root,
  }
}

function attachParentRecursive(node: FigmaNode, parent: FigmaNode | null): FigmaNode {
  node.parent = parent || undefined
  if (node.children) {
    node.children = node.children.map(child => attachParentRecursive(child, node))
  }
  return node
}

export async function buildSemanticNodesFromFigma(
  fileKey: string,
  frameId: string,
): Promise<FigmaSemanticNode | null> {
  const ids = [frameId.replace("-", ":")]
  const data = await fetchFigmaNodes(fileKey, ids)
  const entry = data.nodes[ids[0]]
  if (!entry || !entry.document) {
    return null
  }
  const frameNode = attachParentRecursive(entry.document, null)
  const imageRefs = new Set<string>()
  collectImageRefs(frameNode, imageRefs)

  const flattenCandidates = detectFlattenCandidates(frameNode)
  const flattenCandidateIds = flattenCandidates.map(candidate => candidate.nodeId)

  let imageFillUrlByRef = new Map<string, string>()
  if (imageRefs.size > 0) {
    try {
      imageFillUrlByRef = await fetchFigmaImageFillUrls(fileKey)
    } catch (error) {
      console.warn("Failed to fetch Figma image fill URLs:", error)
    }
  }

  let flattenedRenderUrlByNodeId = new Map<string, string>()
  if (flattenCandidateIds.length > 0) {
    try {
      flattenedRenderUrlByNodeId = await fetchFigmaRenderedNodeUrls(fileKey, flattenCandidateIds)
    } catch (error) {
      console.warn("Failed to fetch flattened rendered image URLs:", error)
    }
  }

  const flattenCandidatesByNodeId = new Map<string, FlattenCandidate>(
    flattenCandidates.map(candidate => [candidate.nodeId, candidate]),
  )

  const dsl = buildDSLForFrame(ids[0], frameNode, {
    imageFillUrlByRef,
    flattenedRenderUrlByNodeId,
    flattenCandidatesByNodeId,
    rootOrigin: {
      x: frameNode.absoluteBoundingBox?.x || 0,
      y: frameNode.absoluteBoundingBox?.y || 0,
    },
  })
  return { root: dsl.root }
}
