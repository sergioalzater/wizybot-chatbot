import { Injectable, Logger } from '@nestjs/common';
import OpenAI from 'openai';
import {
  ILLMProvider,
  LLMMessage,
  LLMResponse,
  LLMTool,
} from './llm-provider.interface';

@Injectable()
export class ChatGPTProvider implements ILLMProvider {
  private readonly logger = new Logger(ChatGPTProvider.name);
  private readonly openai: OpenAI;
  private readonly model: string;

  constructor(apiKey: string, model = 'gpt-3.5-turbo') {
    this.openai = new OpenAI({ apiKey });
    this.model = model;
    this.logger.log(`ChatGPT provider initialized with model: ${model}`);
  }

  getProviderName(): string {
    return 'ChatGPT (OpenAI)';
  }

  private toOpenAIMessages(
    messages: LLMMessage[],
  ): OpenAI.Chat.ChatCompletionMessageParam[] {
    return messages.map((msg) => {
      if (msg.role === 'tool') {
        return {
          role: 'tool',
          tool_call_id: msg.toolCallId!,
          content: msg.content,
        } as OpenAI.Chat.ChatCompletionToolMessageParam;
      }
      return {
        role: msg.role as 'system' | 'user' | 'assistant',
        content: msg.content,
      };
    });
  }

  private toOpenAITools(tools: LLMTool[]): OpenAI.Chat.ChatCompletionTool[] {
    return tools.map((tool) => ({
      type: 'function',
      function: {
        name: tool.name,
        description: tool.description,
        parameters: tool.parameters,
      },
    }));
  }

  async chat(messages: LLMMessage[], tools: LLMTool[]): Promise<LLMResponse> {
    const response = await this.openai.chat.completions.create({
      model: this.model,
      messages: this.toOpenAIMessages(messages),
      tools: this.toOpenAITools(tools),
      tool_choice: 'auto',
    });

    const responseMessage = response.choices[0].message;

    if (responseMessage.tool_calls && responseMessage.tool_calls.length > 0) {
      const functionCalls = responseMessage.tool_calls.filter(
        (tc): tc is OpenAI.Chat.ChatCompletionMessageToolCall & { type: 'function' } =>
          tc.type === 'function',
      );
      return {
        content: null,
        toolCalls: functionCalls.map((tc) => ({
          id: tc.id,
          name: (tc as any).function.name,
          arguments: JSON.parse((tc as any).function.arguments),
        })),
        rawAssistantMessage: responseMessage,
      };
    }

    return {
      content: responseMessage.content,
      toolCalls: null,
      rawAssistantMessage: responseMessage,
    };
  }

  async chatWithToolResults(
    messages: LLMMessage[],
    tools: LLMTool[],
    assistantMessage: any,
    toolResults: Array<{ toolCallId: string; result: any }>,
  ): Promise<string> {
    const openAIMessages = this.toOpenAIMessages(messages);

    // Append original assistant message with tool_calls
    openAIMessages.push(assistantMessage);

    // Append tool results
    for (const tr of toolResults) {
      openAIMessages.push({
        role: 'tool',
        tool_call_id: tr.toolCallId,
        content: JSON.stringify(tr.result),
      } as OpenAI.Chat.ChatCompletionToolMessageParam);
    }

    const finalResponse = await this.openai.chat.completions.create({
      model: this.model,
      messages: openAIMessages,
      tools: this.toOpenAITools(tools),
    });

    return (
      finalResponse.choices[0].message.content ||
      'I could not generate a response.'
    );
  }
}
