import { Injectable, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { ProductsService } from './products.service';
import { CurrencyService } from './currency.service';
import { LLMProviderFactory } from './llm/llm-provider.factory';
import { ILLMProvider, LLMMessage, LLMTool } from './llm/llm-provider.interface';

@Injectable()
export class ChatbotService {
  private readonly logger = new Logger(ChatbotService.name);
  private readonly llm: ILLMProvider;

  constructor(
    private readonly productsService: ProductsService,
    private readonly currencyService: CurrencyService,
    private readonly llmFactory: LLMProviderFactory,
  ) {
    this.llm = this.llmFactory.getProvider();
  }

  async handleEnquiry(enquiry: string): Promise<string> {
    const messages: LLMMessage[] = [
      {
        role: 'system',
        content:
          'You are a helpful customer support and sales agent. You have tools to search products and convert currencies. Always use the tools when appropriate.',
      },
      {
        role: 'user',
        content: enquiry,
      },
    ];

    const tools: LLMTool[] = [
      {
        name: 'searchProducts',
        description:
          'Search for products related to the user enquiry. Returns up to 2 items.',
        parameters: {
          type: 'object',
          properties: {
            query: {
              type: 'string',
              description:
                'The search query or keywords to look for (e.g., "phone", "watch", "shoes")',
            },
          },
          required: ['query'],
        },
      },
      {
        name: 'convertCurrencies',
        description: 'Convert a price from one currency to another.',
        parameters: {
          type: 'object',
          properties: {
            amount: {
              type: 'number',
              description: 'The amount to convert',
            },
            fromCurrency: {
              type: 'string',
              description:
                'The 3-letter currency code to convert from (e.g., USD, EUR)',
            },
            toCurrency: {
              type: 'string',
              description:
                'The 3-letter currency code to convert to (e.g., CAD, GBP)',
            },
          },
          required: ['amount', 'fromCurrency', 'toCurrency'],
        },
      },
    ];

    try {
      this.logger.log(
        `Handling enquiry via ${this.llm.getProviderName()}: "${enquiry}"`,
      );

      // 1. Initial call to LLM with tools
      const response = await this.llm.chat(messages, tools);

      // 2. If the LLM wants to call tools, execute them
      if (response.toolCalls && response.toolCalls.length > 0) {
        const toolResults: Array<{ toolCallId: string; result: any }> = [];

        for (const toolCall of response.toolCalls) {
          let result: any;

          if (toolCall.name === 'searchProducts') {
            const products = this.productsService.searchProducts(
              toolCall.arguments.query,
            );
            result = products.length ? products : 'No products found';
          } else if (toolCall.name === 'convertCurrencies') {
            const converted = await this.currencyService.convertCurrencies(
              toolCall.arguments.amount,
              toolCall.arguments.fromCurrency,
              toolCall.arguments.toCurrency,
            );
            result = { convertedAmount: converted };
          }

          toolResults.push({ toolCallId: toolCall.id, result });
        }

        // 3. Second call to LLM with tool results
        return await this.llm.chatWithToolResults(
          messages,
          tools,
          response.rawAssistantMessage,
          toolResults,
        );
      }

      // No tools called — return the direct response
      return response.content || 'I could not generate a response.';
    } catch (error) {
      this.logger.error(
        `Error in chatbot service [${this.llm.getProviderName()}]:`,
        error,
      );

      // Detect rate-limit (429) errors from the LLM provider
      if (error?.status === 429) {
        const retryInfo = error?.errorDetails?.find(
          (d: any) => d['@type'] === 'type.googleapis.com/google.rpc.RetryInfo',
        );
        const retryDelay = retryInfo?.retryDelay ?? 'a moment';
        throw new HttpException(
          {
            statusCode: HttpStatus.TOO_MANY_REQUESTS,
            error: 'Rate Limit Exceeded',
            message: `The ${this.llm.getProviderName()} API quota has been exceeded. Please retry after ${retryDelay}.`,
          },
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }

      throw new HttpException(
        `Failed to communicate with ${this.llm.getProviderName()}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
