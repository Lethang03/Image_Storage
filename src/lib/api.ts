export async function analyzeImage(dataUrl: string) {
  const response = await fetch('/api/analyze-image', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ image: dataUrl }),
  })
  if (!response.ok) throw new Error('Không thể phân tích ảnh')
  return response.json() as Promise<{ description: string; tags: string[] }>
}

export async function extractTextFromImage(dataUrl: string) {
  const response = await fetch('/api/ocr-image', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ image: dataUrl }),
  })
  if (!response.ok) throw new Error('Không thể đọc chữ trong ảnh')
  return response.json() as Promise<{ text: string }>
}

export async function createMemoryStory(contexts: unknown[]) {
  const response = await fetch('/api/story', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ contexts }),
  })
  if (!response.ok) throw new Error('Không thể tạo câu chuyện')
  return response.json() as Promise<{ title: string; story: string; highlights: string[] }>
}

export async function embedText(text: string) {
  const response = await fetch('/api/embed', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  })
  if (!response.ok) throw new Error('Không thể tạo embedding')
  return response.json() as Promise<{ embedding: number[] }>
}

export async function askMemories(question: string, contexts: unknown[]) {
  const response = await fetch('/api/chat-memories', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question, contexts }),
  })
  if (!response.ok) throw new Error('Không thể hỏi Memory AI')
  return response.json() as Promise<{ answer: string }>
}
