import OpenAI from 'openai'

export default async (request) => {
  if (request.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'content-type': 'application/json' },
    })
  }

  if (!process.env.OPENAI_API_KEY) {
    return new Response(JSON.stringify({ error: 'OPENAI_API_KEY chưa được cấu hình trên Netlify' }), {
      status: 503,
      headers: { 'content-type': 'application/json' },
    })
  }

  try {
    const body = await request.json()
    const contexts = Array.isArray(body.contexts) ? body.contexts.slice(0, 30) : []

    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
    const response = await client.responses.create({
      model: process.env.OPENAI_MODEL || 'gpt-4.1-mini',
      input: [{
        role: 'user',
        content: [{
          type: 'input_text',
          text:
            'Viết một recap ký ức ngắn, tự nhiên, không bịa thêm dữ kiện. ' +
            'Chỉ dựa trên metadata được cung cấp. Trả JSON thuần dạng ' +
            '{"title":"...","story":"...","highlights":["..."]}. Metadata: ' +
            JSON.stringify(contexts),
        }],
      }],
    })

    let data
    try {
      data = JSON.parse(response.output_text || '{}')
    } catch {
      data = {
        title: 'Một chương ký ức',
        story: response.output_text || '',
        highlights: [],
      }
    }

    return new Response(JSON.stringify(data), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    })
  } catch (error) {
    return new Response(JSON.stringify({
      error: error instanceof Error ? error.message : 'Story generation failed',
    }), {
      status: 500,
      headers: { 'content-type': 'application/json' },
    })
  }
}
