import api from './axios';

export interface AiStatusResponse {
  provider: 'ollama' | 'local-knowledge';
  model: string;
  ollamaAvailable: boolean;
}

export interface AskAiResponse {
  answer: string;
  source: 'ollama' | 'local-knowledge';
  model: string;
  matchedTopics: string[];
  latencyMs?: number;
  cached?: boolean;
}

export async function getAiStatus(): Promise<AiStatusResponse> {
  const response = await api.get<AiStatusResponse>('/ai/status');
  return response.data;
}

export async function askCompareXAi(params: {
  question: string;
  pageContext?: string;
  liveSummary?: string;
}): Promise<AskAiResponse> {
  const response = await api.post<AskAiResponse>('/ai/ask', params, {
    timeout: 30000,
  });
  return response.data;
}
