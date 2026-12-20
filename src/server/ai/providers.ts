import "server-only";

export type ImagePart = { mime: string; base64: string };

export type AiProvider = {
  name: string;
  /** Returns the raw text the model produced (expected to be JSON). */
  generate(prompt: string, images: ImagePart[]): Promise<string>;
};

const geminiProvider = (key: string): AiProvider => ({
  name: "gemini",
  async generate(prompt, images) {
    const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                ...images.map((i) => ({ inline_data: { mime_type: i.mime, data: i.base64 } })),
              ],
            },
          ],
          generationConfig: { responseMimeType: "application/json", temperature: 0.2 },
        }),
      },
    );
    if (!res.ok) throw new Error(`gemini ${res.status}: ${(await res.text()).slice(0, 200)}`);
    const json = await res.json();
    const text = json?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? "").join("");
    if (!text) throw new Error("gemini: empty response");
    return text;
  },
});

const openRouterProvider = (key: string): AiProvider => ({
  name: "openrouter",
  async generate(prompt, images) {
    const model = process.env.OPENROUTER_MODEL || "openrouter/free";
    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: prompt },
              ...images.map((i) => ({
                type: "image_url",
                image_url: { url: `data:${i.mime};base64,${i.base64}` },
              })),
            ],
          },
        ],
      }),
    });
    if (!res.ok) throw new Error(`openrouter ${res.status}: ${(await res.text()).slice(0, 200)}`);
    const json = await res.json();
    const text = json?.choices?.[0]?.message?.content;
    if (!text) throw new Error("openrouter: empty response");
    return text as string;
  },
});

/** Ordered by preference; the first configured provider is tried first, the rest are fallbacks. */
export function getProviders(): AiProvider[] {
  const list: AiProvider[] = [];
  if (process.env.GEMINI_API_KEY) list.push(geminiProvider(process.env.GEMINI_API_KEY));
  if (process.env.OPENROUTER_API_KEY) list.push(openRouterProvider(process.env.OPENROUTER_API_KEY));
  return list;
}
