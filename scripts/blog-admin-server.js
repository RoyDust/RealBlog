/* Local blog post upload admin server */

import express from 'express'
import multer from 'multer'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const app = express()
const PORT = 3002

// 配置 multer 存储
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const tempDir = path.join(__dirname, '../temp-uploads')
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true })
    }
    cb(null, tempDir)
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + '-' + file.originalname)
  }
})

const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 } // 限制 10MB
})

// 中间件
app.use(express.json())
app.use(express.urlencoded({ extended: true }))
app.use(express.static(path.join(__dirname, '../public')))

// 生成日期字符串
function getDate() {
  const today = new Date()
  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

// 生成 slug（URL 友好的文件名）
function generateSlug(title) {
  return title
    .toLowerCase()
    .trim()
    .replace(/[\s\W-]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

// 提供管理界面
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'blog-admin.html'))
})

// 处理博客文章上传
app.post('/upload-post', upload.single('coverImage'), async (req, res) => {
  try {
    const { title, description, content, tags, category, draft, lang } = req.body
    const coverImageFile = req.file

    if (!title) {
      return res.status(400).json({ error: '标题不能为空' })
    }

    if (!content) {
      return res.status(400).json({ error: '内容不能为空' })
    }

    // 生成 slug
    const slug = generateSlug(title)

    // 检查文章是否已存在
    const postPath = path.join(__dirname, '../src/content/posts', `${slug}.md`)
    if (fs.existsSync(postPath)) {
      return res.status(400).json({ error: `文章 "${slug}" 已存在` })
    }

    // 处理封面图片
    let coverImagePath = ''
    if (coverImageFile) {
      // 创建文章图片目录
      const postImagesDir = path.join(__dirname, '../src/content/posts', slug)
      if (!fs.existsSync(postImagesDir)) {
        fs.mkdirSync(postImagesDir, { recursive: true })
      }

      // 移动图片到文章目录
      const ext = path.extname(coverImageFile.originalname)
      const imageName = `cover${ext}`
      const targetPath = path.join(postImagesDir, imageName)
      fs.renameSync(coverImageFile.path, targetPath)
      coverImagePath = imageName
    }

    // 生成 Markdown 内容
    const tagsArray = tags ? tags.split(',').map(t => t.trim()).filter(t => t) : []
    const tagsString = tagsArray.length > 0 ? `["${tagsArray.join('", "')}"]` : '[]'

    const postContent = `---
title: "${title}"
published: ${getDate()}
description: '${description || ''}'
image: '${coverImagePath}'
tags: ${tagsString}
category: '${category || ''}'
draft: ${draft === 'true' ? 'true' : 'false'}
lang: '${lang || ''}'
---

${content}
`

    // 写入 Markdown 文件
    fs.writeFileSync(postPath, postContent)

    // 清理临时目录
    const tempDir = path.join(__dirname, '../temp-uploads')
    if (fs.existsSync(tempDir)) {
      const tempFiles = fs.readdirSync(tempDir)
      tempFiles.forEach(file => {
        const filePath = path.join(tempDir, file)
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath)
        }
      })
    }

    res.json({
      success: true,
      message: '博客文章创建成功！',
      slug: slug,
      path: `src/content/posts/${slug}.md`
    })

  } catch (error) {
    console.error('上传错误:', error)
    res.status(500).json({ error: '上传失败: ' + error.message })
  }
})

// 获取现有博客文章列表
app.get('/api/posts', (req, res) => {
  try {
    const postsDir = path.join(__dirname, '../src/content/posts')
    if (!fs.existsSync(postsDir)) {
      return res.json({ posts: [] })
    }

    const files = fs.readdirSync(postsDir, { withFileTypes: true })
      .filter(dirent => dirent.isFile() && dirent.name.endsWith('.md'))
      .map(dirent => {
        const filePath = path.join(postsDir, dirent.name)
        const content = fs.readFileSync(filePath, 'utf-8')

        const titleMatch = content.match(/title:\s*["'](.+?)["']/)
        const dateMatch = content.match(/published:\s*(\d{4}-\d{2}-\d{2})/)
        const draftMatch = content.match(/draft:\s*(true|false)/)

        return {
          slug: dirent.name.replace('.md', ''),
          title: titleMatch ? titleMatch[1] : dirent.name,
          published: dateMatch ? dateMatch[1] : '',
          draft: draftMatch ? draftMatch[1] === 'true' : false
        }
      })
      .sort((a, b) => b.published.localeCompare(a.published))

    res.json({ posts: files })
  } catch (error) {
    console.error('获取文章列表错误:', error)
    res.status(500).json({ error: '获取列表失败' })
  }
})

app.listen(PORT, () => {
  console.log(`\n✍️  博客文章管理服务器已启动！`)
  console.log(`🌐 访问地址: http://localhost:${PORT}`)
  console.log(`\n按 Ctrl+C 停止服务器\n`)
})
