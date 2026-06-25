export interface LLMTool {
  name: string;
  description: string;
  parameters: {
    type: string;
    properties: Record<string, { type: string; description: string }>;
    required: string[];
  };
}

export interface LLMMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string;
  toolCallId?: string;
}

export interface LLMToolCall {
  id: string;
  name: string;
  arguments: Record<string, any>;
}

export interface LLMResponse {
  content: string | null;
  toolCalls: LLMToolCall[] | null;
  rawAssistantMessage: any; // for appending back to conversation
}

export interface ILLMProvider {
  /**
   * Sends messages to the LLM and returns the response.
   * The provider handles its own message format internally.
   */
  chat(messages: LLMMessage[], tools: LLMTool[]): Promise<LLMResponse>;

  /**
   * Sends a follow-up request after tool calls have been resolved.
   */
  chatWithToolResults(
    messages: LLMMessage[],
    tools: LLMTool[],
    assistantMessage: any,
    toolResults: Array<{ toolCallId: string; result: any }>,
  ): Promise<string>;

  /** Returns the name of the provider for logging/debugging */
  getProviderName(): string;
}
