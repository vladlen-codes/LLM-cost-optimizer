import type { Provider } from "@/domain/model";
import type { QualityRequirement, TaskType } from "@/domain/workload";

export const PROVIDER_LABELS: Record<Provider, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  google: "Google",
  mistral: "Mistral",
  deepseek: "DeepSeek",
  groq: "Groq (open-weight)",
};

export const TASK_LABELS: Record<TaskType, string> = {
  chat: "Chat / assistant",
  classification: "Classification / extraction",
  summarisation: "Summarisation",
  code: "Code generation",
  rag: "RAG / Q&A over documents",
  agentic: "Agentic / multi-step",
};

export const QUALITY_LABELS: Record<QualityRequirement, string> = {
  frontier: "Must stay frontier",
  "good-enough": "Good enough is fine",
  cheapest: "Cheapest that works",
};
