/* Local photo upload admin server */

import express from 'express'
import multer from 'multer'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const app = express()
const PORT = 3001

// 配置 multer 存储
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    // 临时存储，稍后会移动到正确的位置
    const tempDir = path.join(__dirname, '../temp-uploads')
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true })
    }
    cb(null, tempDir)
  },
  filename: function (req, file, cb) {
    // 保持原始文件名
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
    .replace(/[\s\W-]+/g, '-') // 替换空格和特殊字符为连字符
    .replace(/^-+|-+$/g, '') // 移除首尾的连字符
}

// 提供管理界面
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'photo-admin.html'))
})

// 处理图片上传
app.post('/upload-photo', upload.array('images', 10), async (req, res) => {
  try {
    const { title, description, tags, category } = req.body
    const files = req.files

    if (!title) {
      return res.status(400).json({ error: '标题不能为空' })
    }

    if (!files || files.length === 0) {
      return res.status(400).json({ error: '请至少上传一张图片' })
    }

    // 生成 slug
    const slug = generateSlug(title)

    // 创建图片集合目录
    const imageDir = path.join(__dirname, '../src/content/images', slug)
    if (fs.existsSync(imageDir)) {
      return res.status(400).json({ error: `图片集合 "${slug}" 已存在` })
    }
    fs.mkdirSync(imageDir, { recursive: true })

    // 移动图片到目标目录
    const imageNames = []
    for (const file of files) {
      const ext = path.extname(file.originalname)
      const newName = `${Date.now()}-${Math.random().toString(36).substring(7)}${ext}`
      const targetPath = path.join(imageDir, newName)
      fs.renameSync(file.path, targetPath)
      imageNames.push(newName)
    }

    // 生成 Markdown 内容
    const tagsArray = tags ? tags.split(',').map(t => t.trim()).filter(t => t) : []
    const tagsString = tagsArray.length > 0 ? `["${tagsArray.join('", "')}"]` : '[]'

    // 使用第一张图片作为封面
    const coverImage = imageNames[0]

    // 生成图片 Markdown
    const imagesMarkdown = imageNames.map(name => `![](${name})`).join('\n\n')

    const content = `---
title: "${title}"
published: ${getDate()}
description: '${description || ''}'
image: '${coverImage}'
tags: ${tagsString}
category: '${category || ''}'
draft: false
lang: ''
---

${description ? `## ${title}\n\n${description}\n\n` : ''}${imagesMarkdown}
`

    // 写入 Markdown 文件
    const mdPath = path.join(imageDir, 'index.md')
    fs.writeFileSync(mdPath, content)

    // 清理临时目录
    const tempDir = path.join(__dirname, '../temp-uploads')
    if (fs.existsSync(tempDir)) {
      const tempFiles = fs.readdirSync(tempDir)
      tempFiles.forEach(file => {
        fs.unlinkSync(path.join(tempDir, file))
      })
    }

    res.json({
      success: true,
      message: '图片集合创建成功！',
      slug: slug,
      path: `src/content/images/${slug}/`,
      images: imageNames.length
    })

  } catch (error) {
    console.error('上传错误:', error)
    res.status(500).json({ error: '上传失败: ' + error.message })
  }
})

// 获取现有图片集合列表
app.get('/api/photos', (req, res) => {
  try {
    const imagesDir = path.join(__dirname, '../src/content/images')
    if (!fs.existsSync(imagesDir)) {
      return res.json({ photos: [] })
    }

    const folders = fs.readdirSync(imagesDir, { withFileTypes: true })
      .filter(dirent => dirent.isDirectory())
      .map(dirent => {
        const mdPath = path.join(imagesDir, dirent.name, 'index.md')
        const altMdPath = path.join(imagesDir, `${dirent.name}.md`)

        let title = dirent.name
        let published = ''

        // 尝试读取 Markdown 文件获取标题
        if (fs.existsSync(mdPath)) {
          const content = fs.readFileSync(mdPath, 'utf-8')
          const titleMatch = content.match(/title:\s*["'](.+?)["']/)
          const dateMatch = content.match(/published:\s*(\d{4}-\d{2}-\d{2})/)
          if (titleMatch) title = titleMatch[1]
          if (dateMatch) published = dateMatch[1]
        } else if (fs.existsSync(altMdPath)) {
          const content = fs.readFileSync(altMdPath, 'utf-8')
          const titleMatch = content.match(/title:\s*["'](.+?)["']/)
          const dateMatch = content.match(/published:\s*(\d{4}-\d{2}-\d{2})/)
          if (titleMatch) title = titleMatch[1]
          if (dateMatch) published = dateMatch[1]
        }

        return { slug: dirent.name, title, published }
      })

    res.json({ photos: folders })
  } catch (error) {
    console.error('获取图片列表错误:', error)
    res.status(500).json({ error: '获取列表失败' })
  }
})

app.listen(PORT, () => {
  console.log(`\n📸 图片管理服务器已启动！`)
  console.log(`🌐 访问地址: http://localhost:${PORT}`)
  console.log(`\n按 Ctrl+C 停止服务器\n`)
})
