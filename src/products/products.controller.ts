import { Controller, Get, Param, Query, Sse } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiQuery } from '@nestjs/swagger';
import { ProductsService } from './products.service';
import { QueryProductsDto } from './dto/query-products.dto';
import { QueryChangesDto } from './dto/query-changes.dto';
import { Observable, interval, switchMap, startWith, from, map } from 'rxjs';

interface MessageEvent {
  data: string | object;
}

@ApiTags('Products')
@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  @ApiOperation({ summary: 'Get all aggregated products' })
  @ApiResponse({
    status: 200,
    description: 'Returns paginated list of products with filters',
  })
  findAll(@Query() query: QueryProductsDto) {
    return this.productsService.findAll(query);
  }

  @Get('changes')
  @ApiOperation({ summary: 'Get products with recent changes' })
  @ApiResponse({
    status: 200,
    description: 'Returns products that changed within the specified timeframe',
  })
  @ApiQuery({
    name: 'minutes',
    required: false,
    description: 'Timeframe in minutes (default: 60)',
  })
  findChanges(@Query() query: QueryChangesDto) {
    return this.productsService.findChanges(query);
  }

  @Get('stream')
  @Sse()
  @ApiOperation({ summary: 'SSE stream of product updates' })
  @ApiResponse({
    status: 200,
    description: 'Server-Sent Events stream of product data',
  })
  streamProducts(): Observable<MessageEvent> {
    // Send product updates every 5 seconds
    return interval(5000).pipe(
      startWith(0),
      switchMap(() =>
        from(
          this.productsService.findAll({
            page: 1,
            limit: 50,
          }),
        ),
      ),
      map((products) => ({ data: JSON.stringify(products) })),
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a specific product by ID' })
  @ApiResponse({
    status: 200,
    description: 'Returns product details with price history',
  })
  @ApiResponse({
    status: 404,
    description: 'Product not found',
  })
  @ApiParam({ name: 'id', description: 'Product UUID' })
  findOne(@Param('id') id: string) {
    return this.productsService.findOne(id);
  }
}
