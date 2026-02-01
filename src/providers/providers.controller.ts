import { Controller, Get, Logger } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { ProvidersService } from './providers.service';

@ApiTags('Simulated Providers')
@Controller('providers')
export class ProvidersController {
  private readonly logger = new Logger(ProvidersController.name);

  constructor(private readonly providersService: ProvidersService) {}

  @Get('provider-a')
  @ApiOperation({ summary: 'Simulated Provider A - E-books' })
  @ApiResponse({ status: 200, description: 'Returns e-book products' })
  getProviderAProducts() {
    this.logger.debug('Provider A endpoint called');
    return this.providersService.getProviderAProducts();
  }

  @Get('provider-b')
  @ApiOperation({ summary: 'Simulated Provider B - Software Licenses' })
  @ApiResponse({ status: 200, description: 'Returns software license products' })
  getProviderBProducts() {
    this.logger.debug('Provider B endpoint called');
    return this.providersService.getProviderBProducts();
  }

  @Get('provider-c')
  @ApiOperation({ summary: 'Simulated Provider C - Digital Courses' })
  @ApiResponse({ status: 200, description: 'Returns digital course products' })
  getProviderCProducts() {
    this.logger.debug('Provider C endpoint called');
    return this.providersService.getProviderCProducts();
  }
}
