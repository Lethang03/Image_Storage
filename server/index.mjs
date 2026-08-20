import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import OpenAI from 'openai'

dotenv.config()

const app = express()
app.use(cors())
app.use(express.json({ limit: '20mb' }))

const client = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, ai: Boolean(client) })
})

app.post('/api/analyze-image', async (req, res) => {
  try {
    if (!client) {
      return res.status(503).json({ error: 'OPENAI_API_KEY chưa được cấu hình' })
    }

    const image = req.body?.image
    if (!image) return res.status(400).json({ error: 'Thiếu ảnh' })

    const model = process.env.OPENAI_MODEL || 'gpt-4.1-mini'

    const response = await client.responses.create({
      model,
      input: [{
        role: 'user',
        content: [
          {
            type: 'input_text',
            text: 'Phân tích ảnh này cho kho ảnh cá nhân. Trả về JSON thuần gồm description tiếng Việt ngắn gọn và tags là 5-10 từ khóa tiếng Việt. Không markdown.'
          },
          { type: 'input_image', image_url: image }
        ]
      }]
    })

    const text = response.output_text || '{}'
    let parsed
    try {
      parsed = JSON.parse(text)
    } catch {
      parsed = { description: text, tags: [] }
    }
    res.json(parsed)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: 'AI analysis failed' })
  }
})


app.post('/api/ocr-image', async (req, res) => {
  try {
    if (!client) return res.status(503).json({ error: 'OPENAI_API_KEY chưa được cấu hình' })
    const image = req.body?.image
    if (!image) return res.status(400).json({ error: 'Thiếu ảnh' })
    const response = await client.responses.create({
      model: process.env.OPENAI_MODEL || 'gpt-4.1-mini',
      input: [{
        role: 'user',
        content: [
          { type: 'input_text', text: 'Đọc toàn bộ chữ nhìn thấy trong ảnh. Trả về đúng phần chữ, giữ xuống dòng hợp lý, không giải thích.' },
          { type: 'input_image', image_url: image }
        ]
      }]
    })
    res.json({ text: response.output_text || '' })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: 'OCR failed' })
  }
})

app.post('/api/story', async (req, res) => {
  try {
    if (!client) return res.status(503).json({ error: 'OPENAI_API_KEY chưa được cấu hình' })
    const contexts = Array.isArray(req.body?.contexts) ? req.body.contexts.slice(0, 30) : []
    const response = await client.responses.create({
      model: process.env.OPENAI_MODEL || 'gpt-4.1-mini',
      input: [{
        role: 'user',
        content: [{
          type: 'input_text',
          text: `Viết một recap ký ức ngắn, ấm áp nhưng không bịa đặt, chỉ dựa trên metadata sau. Trả JSON thuần: {"title":"...","story":"...","highlights":["..."]}. Metadata: ${JSON.stringify(contexts)}`
        }]
      }]
    })
    let parsed
    try { parsed = JSON.parse(response.output_text || '{}') }
    catch { parsed = { title: 'Memory Story', story: response.output_text || '', highlights: [] } }
    res.json(parsed)
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: 'Story generation failed' })
  }
})

app.post('/api/embed', async (req, res) => {
  try {
    if (!client) {
      return res.status(503).json({ error: 'OPENAI_API_KEY chưa được cấu hình' })
    }
    const text = String(req.body?.text || '').trim()
    if (!text) return res.status(400).json({ error: 'Thiếu text' })

    const embedding = await client.embeddings.create({
      model: process.env.OPENAI_EMBEDDING_MODEL || 'text-embedding-3-small',
      input: text
    })

    res.json({ embedding: embedding.data[0].embedding })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: 'Embedding failed' })
  }
})


app.post('/api/chat-memories', async (req,res)=>{
  try{
    if(!client) return res.status(503).json({error:'OPENAI_API_KEY chưa được cấu hình'})
    const question=String(req.body?.question||'').trim()
    const contexts=Array.isArray(req.body?.contexts)?req.body.contexts.slice(0,40):[]
    if(!question) return res.status(400).json({error:'Thiếu câu hỏi'})
    const response=await client.responses.create({
      model:process.env.OPENAI_MODEL||'gpt-4.1-mini',
      input:[{role:'user',content:[{type:'input_text',text:`Bạn là trợ lý cho kho ký ức cá nhân. Chỉ dựa trên metadata bên dưới; nếu không đủ dữ liệu hãy nói rõ. Trả lời ngắn bằng tiếng Việt.\n\nCâu hỏi: ${question}\n\nMetadata: ${JSON.stringify(contexts)}`}]}]
    })
    res.json({answer:response.output_text||'Không tìm thấy thông tin phù hợp.'})
  }catch(e){console.error(e);res.status(500).json({error:'AI chat failed'})}
})

const port = Number(process.env.PORT || 8787)
app.listen(port, () => console.log(`MemoryVault API running on http://localhost:${port}`))
