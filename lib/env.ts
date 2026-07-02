import { createEnv } from "@t3-oss/env-nextjs"
import { z } from "zod"
import "dotenv/config"

export const env = createEnv({
  server: {
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
    MONGODB_URI: z.string().min(1),
    DB_MAX_LINK: z.string().default("5"),
    NEXTAUTH_SECRET: z.string().min(1),
    GITLAB_ID: z.string().min(1),
    GITLAB_SECRET: z.string().min(1),
    OPENAI_API_KEY: z.string().optional(),
    EMBEDDING_MODEL: z.string().default("text-embedding-v4"),
    VECTOR_STORE_TYPE: z.enum(["mongodb", "pgvector"]).default("mongodb"),
    PGVECTOR_CONNECTION_STRING: z.string().optional(),
    PGVECTOR_DIMENSION: z.coerce.number().optional(),
    OPENAI_BASE_URL: z.string().optional(),
    RAG_EMBED_TIMEOUT_MS: z.coerce.number().optional(),
    FIGMA_API_TOKEN: z.string().optional(),
    FIGMA_FLATTEN_MIN_IMAGE_NODES: z.coerce.number().default(1),
    FIGMA_FLATTEN_RENDER_SCALE: z.coerce.number().default(2),
    FIGMA_RENDER_BATCH_SIZE: z.coerce.number().default(20),
  },
  client: {
    // NEXT_PUBLIC_PUBLISHABLE_KEY: z.string().min(1),
  },
  // If you're using Next.js < 13.4.4, you'll need to specify the runtimeEnv manually
  // runtimeEnv: {
  //   DATABASE_URL: process.env.DATABASE_URL,
  //   NEXT_PUBLIC_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_PUBLISHABLE_KEY,
  // },
  // For Next.js >= 13.4.4, you only need to destructure client variables:
  experimental__runtimeEnv: {
    // NEXT_PUBLIC_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_PUBLISHABLE_KEY,
  },
})
