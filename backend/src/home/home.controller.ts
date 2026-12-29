import { Controller, Get } from '@nestjs/common';
import { HomeHighlightsResponse, HomeService } from './home.service';
import { PublicSiteConfig } from './site-config.types';

@Controller('home')
export class HomeController {
  constructor(private readonly homeService: HomeService) {}

  @Get('highlights')
  getHighlights(): Promise<HomeHighlightsResponse> {
    return this.homeService.getHighlights();
  }

  @Get('site-config')
  getSiteConfig(): Promise<PublicSiteConfig> {
    return this.homeService.getSiteConfig();
  }
}
