import { Controller, Get } from '@nestjs/common';
import { HomeHighlightsResponse, HomeService } from './home.service';

@Controller('home')
export class HomeController {
  constructor(private readonly homeService: HomeService) {}

  @Get('highlights')
  getHighlights(): Promise<HomeHighlightsResponse> {
    return this.homeService.getHighlights();
  }
}
