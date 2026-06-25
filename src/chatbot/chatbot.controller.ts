import { Controller, Post, Body } from '@nestjs/common';
import { ChatbotService } from './chatbot.service';
import { ChatbotRequestDto } from './dto/chatbot.dto';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';

@ApiTags('chatbot')
@Controller('chatbot')
export class ChatbotController {
  constructor(private readonly chatbotService: ChatbotService) {}

  @Post('ask')
  @ApiOperation({ summary: 'Ask the chatbot a question' })
  @ApiResponse({ status: 200, description: 'The response from the chatbot' })
  async askChatbot(@Body() body: ChatbotRequestDto): Promise<{ response: string }> {
    const llmResponse = await this.chatbotService.handleEnquiry(body.enquiry);
    return { response: llmResponse };
  }
}
