export type MessageRole = 'user' | 'assistant';
export type MessageStatus = 'streaming' | 'complete' | 'error';
export type StreamScenario = 'success' | 'error';

export interface ChatMessage {
  readonly id: string;
  readonly role: MessageRole;
  readonly text: string;
  readonly status: MessageStatus;
  readonly createdAt: number;
}

export interface TextChunk {
  readonly index: number;
  readonly text: string;
}

export interface AgentSkill {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly instructions: string;
  readonly active: boolean;
  readonly builtIn: boolean;
  readonly createdAt: number;
}

export const INITIAL_SKILLS: readonly AgentSkill[] = [
  {
    id: 'report-summary',
    name: 'Report summarization',
    description: 'Summarize findings, highlight risks, and list next steps.',
    instructions: 'Summarize the main findings, call out risks, and list clear next steps.',
    active: true,
    builtIn: true,
    createdAt: 0,
  },
  {
    id: 'data-analysis',
    name: 'Data analysis',
    description: 'Explain trends and flag gaps in the available data.',
    instructions: 'Explain trends, show relevant comparisons, and flag gaps in the data.',
    active: true,
    builtIn: true,
    createdAt: 0,
  },
];