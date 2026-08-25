<div align="center">

[简体中文](./README.md) | **English**

<h1 align="center" style="border-bottom: none">
    <b>
        <a href="https://xfmkp6q7le.feishu.cn/docx/NhAXdYaCUoVyf5xRJIucWCIKnIg">Tusk</a><br>
    </b>
    AI-Powered Frontend Code Generator<br>
</h1>

Tusk is an AI-powered frontend component code generation tool. It supports code generation based on both internal and public component libraries, customizable technology stacks (React, Vue, MUI, Ant Design, Element Plus, Tailwind CSS, etc.), multimodal user input (Figma links, text descriptions, and images), component previews, online code editing, and more.

</div>

## 🔥 Core Features

Tusk is built on top of the open-source Compoder project. It refactors the original code generation workflow and adds capabilities such as MCP and RAG, making it an AI tool specifically designed for frontend code generation.

![tusk-custom-codegen](./assets/codegen.png)

**1. Component Library Customization**

Generate code based on any open-source or private component library, such as immotors-ui, Ant Design, Element Plus, Shadcn UI, and more.

**2. Technology Stack Customization**

Generate code for specific technology stacks and frameworks, such as React, Vue, HTML, and more.

**3. Coding Convention Customization**

Generate code according to specific coding conventions, such as project file structure, styling conventions, and more.

**4. AI Model Customization**

Generate code using different AI models, such as Qwen-Plus, Qwen-Max, and more.

## 🌟 Basic Capabilities

- **Multimodal input:** Generate component code from text, images, or Figma links.

- **RAG:** Upload, split, and preview knowledge-base documents, then associate them with component generators.

- **Online code editing:** Fine-tune generated code directly in the integrated code editor, with intuitive editing and saving support.

- **Real-time code preview:** Tusk includes a custom real-time preview sandbox that supports multiple technology stacks, including React, Vue, open-source packages, and private packages, with second-level rendering.

## Quick Start

### Local Development

**1. Prerequisites**

- [Node.js](https://nodejs.org/) v18.x or later
- [pnpm](https://pnpm.io/) v9.x or later
- [Docker](https://www.docker.com/products/docker-desktop/)
- [Docker Compose](https://docs.docker.com/compose/install/)

**2. Clone the repository and install dependencies**

```bash
# Clone the repository
git clone https://gitlab-ha.immotors.com/capp/FE/tusk.git
cd tusk

# Install dependencies
pnpm install
```

**3. Start the database**

You can either run the database with Docker or install it locally.
If you use a local database, update the database address in `.env` as needed.
To use Docker, run:

```bash
# For local development, mainly used to start MongoDB and the PgVector database
docker compose -f docker-compose.db.yml up -d

# or
docker-compose -f docker-compose.db.yml up -d
```

**4. Environment variables and configuration files**

```bash
# Fill in the required environment variables
cp .env.template .env

# Model provider configuration
cp data/config.template.json data/config.json

# Initialize Codegen configuration
cp data/codegens.template.json data/codegens.json
pnpm migrate-codegen
```

Replace the required API Key and Figma API Key values. Contact @孙星 for access if needed.

**5. Start Tusk**

```bash
pnpm dev
```

**6. Start the code rendering sandboxes (Artifacts)**

```bash
# Start the IM Mobile rendering sandbox
cd artifacts/im-mobile-renderer
pnpm dev

# Start the Ant Design rendering sandbox
cd artifacts/antd-renderer
pnpm dev
```

**7. Open Tusk locally**

Visit [http://localhost:3200](http://localhost:3200) in your browser.

For more detailed Tusk documentation, see [AI Frontend Code Generator - Tusk](https://xfmkp6q7le.feishu.cn/docx/NhAXdYaCUoVyf5xRJIucWCIKnIg).

### Docker Deployment

#### Package the project

Package the Tusk project into the `release` directory:

```bash
pnpm release
```

#### Build images

Run the build script to create images for Tusk, `antd-renderer`, and `im-mobile-renderer`:

```bash
bash script/build-target-images.sh
```

#### Run

Use Docker Compose to start all images:

```bash
cp docker-compose.template.yml docker-compose.yml
docker compose up -d
```
