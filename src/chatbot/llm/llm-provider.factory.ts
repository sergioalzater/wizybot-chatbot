import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ILLMProvider } from './llm-provider.interface';
import { ChatGPTProvider } from './chatgpt.provider';
import { GeminiProvider } from './gemini.provider';

/**
 * Factory service that auto-detects which LLM provider to use
 * based on the available API keys in the environment.
 *
 * Priority: GEMINI_API_KEY > OPENAI_API_KEY
 * If both keys are present, Gemini takes precedence.
 * Set LLM_PROVIDER=chatgpt or LLM_PROVIDER=gemini to force a specific provider.
 */
@Injectable()
export class LLMProviderFactory {
  private readonly logger = new Logger(LLMProviderFactory.name);
  private provider: ILLMProvider;

  constructor(private readonly configService: ConfigService) {
    this.provider = this.createProvider();
    this.logger.log(
      `✅ LLM Provider resolved: ${this.provider.getProviderName()}`,
    );
  }

  getProvider(): ILLMProvider {
    return this.provider;
  }

  private createProvider(): ILLMProvider {
    const forcedProvider = this.configService
      .get<string>('LLM_PROVIDER')
      ?.toLowerCase();

    const openaiKey = this.configService.get<string>('OPENAI_API_KEY');
    const geminiKey = this.configService.get<string>('GEMINI_API_KEY');
    const chatgptModel = this.configService.get<string>('CHATGPT_MODEL');
    const geminiModel = this.configService.get<string>('GEMINI_MODEL');

    // If a specific provider is forced via LLM_PROVIDER env var
    if (forcedProvider === 'chatgpt' || forcedProvider === 'openai') {
      if (!openaiKey) {
        throw new Error(
          'LLM_PROVIDER is set to "chatgpt" but OPENAI_API_KEY is missing.',
        );
      }
      return new ChatGPTProvider(openaiKey, chatgptModel);
    }

    if (forcedProvider === 'gemini') {
      if (!geminiKey) {
        throw new Error(
          'LLM_PROVIDER is set to "gemini" but GEMINI_API_KEY is missing.',
        );
      }
      return new GeminiProvider(geminiKey, geminiModel);
    }

    // Auto-detection: Gemini takes priority if both keys are present
    if (geminiKey) {
      if (openaiKey) {
        this.logger.warn(
          'Both GEMINI_API_KEY and OPENAI_API_KEY are set. Using Gemini. ' +
            'Set LLM_PROVIDER=chatgpt to use ChatGPT instead.',
        );
      }
      return new GeminiProvider(geminiKey, geminiModel);
    }

    if (openaiKey) {
      return new ChatGPTProvider(openaiKey, chatgptModel);
    }

    throw new Error(
      'No LLM API key found. Please set GEMINI_API_KEY or OPENAI_API_KEY in your .env file.',
    );
  }
}
