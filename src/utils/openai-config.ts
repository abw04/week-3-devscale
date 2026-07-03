import { OpenAIClient } from "@anvia/openai";



interface ClientConfig{
  apiKey: string
}

export function getClient({ apiKey }: ClientConfig) {
  return new OpenAIClient({
    apiKey,
    baseUrl: "https://opencode.ai/zen/go/v1"
      })
}
