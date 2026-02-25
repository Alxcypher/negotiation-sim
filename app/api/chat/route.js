import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic();

export async function POST(request) {
  const { system, messages } = await request.json();

  if (!system || !Array.isArray(messages)) {
    return Response.json({ error: "Missing system or messages" }, { status: 400 });
  }

  const response = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 1000,
    system,
    messages,
  });

  return Response.json({ text: response.content?.[0]?.text ?? "" });
}
