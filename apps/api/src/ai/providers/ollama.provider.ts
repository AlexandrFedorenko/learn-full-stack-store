import { ChatMessage, ChatOptions, ChatProvider, EmbeddingProvider, ensureOk, readLines } from './types';

/** Local models through Ollama's native API (http://localhost:11434) */
export class OllamaChat implements ChatProvider {
  readonly name = 'ollama';
  constructor(
    private readonly baseUrl: string,
    readonly model: string,
  ) {}

  private request(messages: ChatMessage[], stream: boolean, opts: ChatOptions) {
    return fetch(`${this.baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: opts.signal,
      body: JSON.stringify({
        model: this.model,
        messages,
        stream,
        think: false,
        ...(opts.json && { format: 'json' }),
        options: { temperature: opts.temperature ?? 0.3 },
      }),
    });
  }

  async chat(messages: ChatMessage[], opts: ChatOptions = {}) {
    const res = await this.request(messages, false, opts);
    await ensureOk(res, 'Ollama');
    const data = (await res.json()) as { message?: { content?: string } };
    return data.message?.content ?? '';
  }

  async *chatStream(messages: ChatMessage[], opts: ChatOptions = {}) {
    const res = await this.request(messages, true, opts);
    await ensureOk(res, 'Ollama');
    for await (const line of readLines(res.body!)) {
      const chunk = JSON.parse(line) as { message?: { content?: string }; done?: boolean };
      if (chunk.message?.content) yield chunk.message.content;
      if (chunk.done) return;
    }
  }
}

export class OllamaEmbeddings implements EmbeddingProvider {
  readonly name = 'ollama';
  constructor(
    private readonly baseUrl: string,
    readonly model: string,
  ) {}

  async embed(texts: string[], kind: 'document' | 'query') {
    // nomic-embed-text is trained with task prefixes
    const input = this.model.includes('nomic') ? texts.map((t) => `${kind === 'query' ? 'search_query' : 'search_document'}: ${t}`) : texts;
    const res = await fetch(`${this.baseUrl}/api/embed`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: this.model, input }),
    });
    await ensureOk(res, 'Ollama');
    return ((await res.json()) as { embeddings: number[][] }).embeddings;
  }
}
