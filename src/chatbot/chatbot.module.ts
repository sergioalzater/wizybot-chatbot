import { Module } from '@nestjs/common';
import { ChatbotController } from './chatbot.controller';
import { ChatbotService } from './chatbot.service';
import { ProductsService } from './products.service';
import { CurrencyService } from './currency.service';
import { LLMProviderFactory } from './llm/llm-provider.factory';

@Module({
  controllers: [ChatbotController],
  providers: [ChatbotService, ProductsService, CurrencyService, LLMProviderFactory],
})
export class ChatbotModule {}
