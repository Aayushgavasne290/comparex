import {
  Injectable,
  NestMiddleware,
  Optional,
  ServiceUnavailableException,
} from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';
import { HomeService } from './home.service';
import { CompareToolKey } from './site-config.types';

function resolveToolFromPath(path: string): CompareToolKey | null {
  if (path.startsWith('/fd')) return 'FD';
  if (path.startsWith('/loans')) return 'LOANS';
  if (path.startsWith('/cards')) return 'CARDS';
  if (path.startsWith('/ai')) return 'AI_ASSISTANT';
  return null;
}

@Injectable()
export class SiteAvailabilityMiddleware implements NestMiddleware {
  constructor(@Optional() private readonly homeService?: HomeService) {}

  async use(req: Request, _res: Response, next: NextFunction): Promise<void> {
    if (!this.homeService) {
      next();
      return;
    }

    const config = await this.homeService.getSiteConfig();
    if (config.visibility.maintenanceMode) {
      throw new ServiceUnavailableException(
        config.visibility.maintenanceMessage ||
          'CompareX is undergoing scheduled maintenance.',
      );
    }

    const path = (req.originalUrl || req.url || '').split('?')[0];
    const toolKey = resolveToolFromPath(path);
    if (toolKey) {
      const toolCfg = config.visibility.tools[toolKey];
      if (toolCfg && !toolCfg.enabled) {
        throw new ServiceUnavailableException(
          toolCfg.message || `${toolKey} tool is currently unavailable.`,
        );
      }
    }

    next();
  }
}
