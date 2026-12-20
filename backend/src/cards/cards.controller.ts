import { Controller, Get, Query } from '@nestjs/common';
import { CardsService, CompareCardsResponse } from './cards.service';
import { CompareCardsDto } from './dto/compare-cards.dto';

@Controller('cards')
export class CardsController {
  constructor(private readonly cardsService: CardsService) {}

  @Get('compare')
  compareCards(@Query() query: CompareCardsDto): Promise<CompareCardsResponse> {
    return this.cardsService.compareCards(query);
  }
}
