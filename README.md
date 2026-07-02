<div align="center">

<h1 align="center" style="border-bottom: none">
    <b>
        <a href="https://xfmkp6q7le.feishu.cn/docx/NhAXdYaCUoVyf5xRJIucWCIKnIg">Tusk</a><br>
    </b>
    AI前端代码生成器<br>
</h1>
Tusk是 AI 驱动的前端组件代码生成工具，它支持基于内部组件库和公用组件库的代码生成，可定制技术栈（React、Vue、Mui、Antd、Element-Plus、Tailwind CSS...），支持用户多模态的输入（Figma链接、描述文本、图片），支持组件的预览，代码在线编辑等。


</div>

## 🔥 核心特性：

Tusk基于开源项目Compoder二次开发，重构了代码生成工作流，增加了MCP、RAG等功能，是专为前端代码生成打造的AI工具。

![tusk-custom-codegen](./assets/codegen.png)
**1. 组件库定制**

定制基于任意开源 & 私有基础组件库（如：immotors-ui、Antd、Element-Plus、Shadcn UI...）的 代码生成

**2. 技术栈定制**

定制基于特定技术栈框架（如：React、Vue、HTML ...）的 代码生成

**4. 代码规范定制**

定制基于特定代码规范（如：代码文件结构、样式风格...）的 代码生成

**5. AI 模型定制**

定制基于多种 AI 模型（Qwen-plus、Qwen-max...）的 代码生成

## 🌟 基础功能

- 多模态：输入文字、图片、figma链接，即可生成组件代码

- RAG：知识库文档上传、切分、预览，与组件生成器关联

- 代码在线微调：支持代码在线微调，集成了代码编辑器，可以直观对代码进行微调和保存

- 代码实时预览：自建了一套代码实时预览沙箱环境，支持多种技术栈（如：React、Vue、开源包、私有包）的秒级渲染


## 快速开始

### 本地开发

**1. 环境准备**

- [Node.js](https://nodejs.org/) v18.x 或更高版本
- [pnpm](https://pnpm.io/) v9.x 或更高版本
- [Docker](https://www.docker.com/products/docker-desktop/)
- [Docker Compose](https://docs.docker.com/compose/install/)

**2. 克隆仓库初始化依赖包**

```bash
# 克隆仓库
git clone https://gitlab-ha.immotors.com/capp/FE/tusk.git
cd tusk

# 安装依赖
pnpm install
```

**3. 启动数据库**
可以选择使用docker启动数据库或本地安装数据库
使用本地数据库时，按需修改.env内数据库地址
使用docker方法如下
```bash

# 本地开发下，主要用来启动 MongoDB PgVector数据库
docker compose -f docker-compose.db.yml up -d

# or
docker-compose -f docker-compose.db.yml up -d
```

**4. 环境变量 & 配置文件**

```bash
# 填写对应的环境变量
cp .env.template .env

# Model provider 配置
cp data/config.template.json data/config.json

# Codegen 配置初始化
cp data/codegens.template.json data/codegens.json
pnpm migrate-codegen
```
需要更换其中的 API Key、Figma Api Key，联系@孙星获取。

**6. 启动 Tusk**

```bash
pnpm dev
```

**7. 启动代码渲染沙箱（Artifacts）**

```bash
# 启动 IM Mobile 渲染沙箱
cd artifacts/im-mobile-renderer
pnpm dev

# 启动 AntD  渲染沙箱
cd artifacts/antd-renderer
pnpm dev

```

**8. 本地访问**
请求 [http://localhost:3200](http://localhost:3200) 可以访问应用

更多关于 Tusk 的详细使用文档，请参考 [AI前端代码生成器-Tusk](https://xfmkp6q7le.feishu.cn/docx/NhAXdYaCUoVyf5xRJIucWCIKnIg)。

### 使用 Docker 部署

#### 打包
将Tusk项目打包至release文件夹
```bash
    pnpm release
```
#### 构建镜像
执行脚本，将tusk, antd-renderer, im-mobile-renderer打包镜像
```bash
    bash script/build-target-images.sh
```
#### 运行
使用docker compose运行各个镜像

```bash
cp docker-compose.template.yml docker-compose.yml
docker compose up -d

```
