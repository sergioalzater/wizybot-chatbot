import { IsString, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ChatbotRequestDto {
  @ApiProperty({
    description: 'The enquiry from the user to the chatbot',
    example: 'I am looking for a phone',
  })
  @IsString()
  @IsNotEmpty()
  enquiry: string;
}
