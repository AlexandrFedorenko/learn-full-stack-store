import { ChatMessage, ChatOptions, ChatProvider, EmbeddingProvider, ensureOk, readLines } from './types';

/** Any OpenAI-compatible endpoint; configured for OpenRouter by default */
export class OpenRouterChat implements ChatProvider {
  readonly name = 'openrouter';
  constructor(
    private readonly baseUrl: string,
    private readonly apiKey: string,
    readonly model: string,
    private readonly appUrl: string,
  ) {}

  private request(messages: ChatMessage[], stream: boolean, opts: ChatOptions) {
    return fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      signal: opts.signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
        'HTTP-Referer': this.appUrl,
        'X-Title': 'Next Store',
      },
      body: JSON.stringify({
        model: this.model,
        messages,
        stream,
        temperature: opts.temperature ?? 0.3,
        ...(opts.json && { response_format: { type: 'json_object' } }),
      }),
    });
  }

  async chat(messages: ChatMessage[], opts: ChatOptions = {}) {
    const res = await this.request(messages, false, opts);
    await ensureOk(res, 'OpenRouter');
    const data = (await res.json()) as { choices: { message: { content: string } }[] };
    return data.choices[0]?.message.content ?? '';
  }

  async *chatStream(messages: ChatMessage[], opts: ChatOptions = {}) {
    const res = await this.request(messages, true, opts);
    await ensureOk(res, 'OpenRouter');
    for await (const line of readLines(res.body!)) {
      if (!line.startsWith('data:')) continue; // skips ": OPENROUTER PROCESSING" keep-alives
      const payload = line.slice(5).trim();
      if (payload === '[DONE]') return;
      const delta = (JSON.parse(payload) as { choices?: { delta?: { content?: string } }[] }).choices?.[0]?.delta?.content;
      if (delta) yield delta;
    }
  }
}

export class OpenRouterEmbeddings implements EmbeddingProvider {
  readonly name = 'openrouter';
  constructor(
    private readonly baseUrl: string,
    private readonly apiKey: string,
    readonly model: string,
  ) {}

  async embed(texts: string[]) {
    const res = await fetch(`${this.baseUrl}/embeddings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${this.apiKey}` },
      body: JSON.stringify({ model: this.model, input: texts }),
    });
    await ensureOk(res, 'OpenRouter');
    const data = (await res.json()) as { data: { embedding: number[]; index: number }[] };
    return data.data.sort((a, b) => a.index - b.index).map((d) => d.embedding);
  }
}
