import { Injectable, Logger } from '@nestjs/common';
import {
  GoogleGenerativeAI,
  FunctionCallingMode,
  SchemaType,
  Content,
  Part,
} from '@google/generative-ai';
import {
  ILLMProvider,
  LLMMessage,
  LLMResponse,
  LLMTool,
} from './llm-provider.interface';

@Injectable()
export class GeminiProvider implements ILLMProvider {
  private readonly logger = new Logger(GeminiProvider.name);
  private readonly client: GoogleGenerativeAI;
  private readonly model: string;

  constructor(apiKey: string, model = 'gemini-1.5-flash-001') {
    this.client = new GoogleGenerativeAI(apiKey);
    // Ensure the model name is fully qualified for the API (e.g., 'models/gemini-1.5-flash-001')
    this.model = model.startsWith('models/') ? model : `models/${model}`;
    this.logger.log(`Gemini provider initialized with model: ${this.model}`);
  }

  getProviderName(): string {
    return 'Gemini (Google)';
  }

  private toGeminiFunctionDeclarations(tools: LLMTool[]) {
    return tools.map((tool) => ({
      name: tool.name,
      description: tool.description,
      parameters: {
        type: SchemaType.OBJECT,
        properties: Object.fromEntries(
          Object.entries(tool.parameters.properties).map(([key, val]) => [
            key,
            {
              type: val.type === 'number' ? SchemaType.NUMBER : SchemaType.STRING,
              description: val.description,
            } as any,
          ]),
        ) as any,
        required: tool.parameters.required,
      },
    }));
  }

  private getSystemInstruction(messages: LLMMessage[]): string | undefined {
    return messages.find((m) => m.role === 'system')?.content;
  }

  private getUserText(messages: LLMMessage[]): string {
    return messages.filter((m) => m.role === 'user').pop()?.content ?? '';
  }

  async chat(messages: LLMMessage[], tools: LLMTool[]): Promise<LLMResponse> {
    const systemInstruction = this.getSystemInstruction(messages);

    const generativeModel = this.client.getGenerativeModel({
      model: this.model,
      systemInstruction: systemInstruction,
      tools: [{ functionDeclarations: this.toGeminiFunctionDeclarations(tools) }],
      toolConfig: {
        functionCallingConfig: { mode: FunctionCallingMode.AUTO },
      },
    });

    const result = await generativeModel.generateContent(this.getUserText(messages));
    const response = result.response;
    const candidate = response.candidates?.[0];
    const parts: Part[] = candidate?.content?.parts ?? [];

    const functionCallParts = parts.filter((p) => 'functionCall' in p && p.functionCall);

    if (functionCallParts.length > 0) {
      return {
        content: null,
        toolCalls: functionCallParts.map((p: any) => ({
          id: p.functionCall.name, // Gemini doesn't have IDs per call, use name as ID
          name: p.functionCall.name,
          arguments: p.functionCall.args ?? {},
        })),
        rawAssistantMessage: candidate?.content, // raw Gemini Content object
      };
    }

    const text = response.text();
    return {
      content: text ?? null,
      toolCalls: null,
      rawAssistantMessage: candidate?.content,
    };
  }

  async chatWithToolResults(
    messages: LLMMessage[],
    tools: LLMTool[],
    assistantMessage: any, // Gemini Content object from the first turn
    toolResults: Array<{ toolCallId: string; result: any }>,
  ): Promise<string> {
    const systemInstruction = this.getSystemInstruction(messages);

    const generativeModel = this.client.getGenerativeModel({
      model: this.model,
      systemInstruction: systemInstruction,
      tools: [{ functionDeclarations: this.toGeminiFunctionDeclarations(tools) }],
      toolConfig: {
        functionCallingConfig: { mode: FunctionCallingMode.AUTO },
      },
    });

    // Multi-turn conversation with tool results
    const contents: Content[] = [
      {
        role: 'user',
        parts: [{ text: this.getUserText(messages) }],
      },
      // Model's response with function calls
      assistantMessage as Content,
      // Tool results as function responses
      {
        role: 'user',
        parts: toolResults.map((tr) => ({
          functionResponse: {
            name: tr.toolCallId,
            response: { result: tr.result },
          },
        })),
      },
    ];

    const result = await generativeModel.generateContent({ contents });
    return result.response.text() ?? 'I could not generate a response.';
  }
}
