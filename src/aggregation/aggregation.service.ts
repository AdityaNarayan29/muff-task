import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SchedulerRegistry } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';
import { NormalizedProduct } from '../common/interfaces/normalized-product.interface';

interface ProviderConfig {
  name: string;
  url: string;
  normalizer: (data: any[]) => NormalizedProduct[];
}

@Injectable()
export class AggregationService implements OnModuleInit {
  private readonly logger = new Logger(AggregationService.name);
  private providers: ProviderConfig[] = [];
  private fetchIntervalMs: number;
  private staleThresholdMs: number;
  private intervalId: NodeJS.Timeout | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    private readonly schedulerRegistry: SchedulerRegistry,
  ) {
    this.fetchIntervalMs = this.configService.get<number>('FETCH_INTERVAL_MS', 10000);
    this.staleThresholdMs = this.configService.get<number>('STALE_THRESHOLD_MS', 60000);
  }

  async onModuleInit() {
    await this.initializeProviders();
    this.startPeriodicFetching();
  }

  private async initializeProviders() {
    const baseUrl = `http://localhost:${this.configService.get('PORT', 3000)}`;

    this.providers = [
      {
        name: 'Provider A',
        url: `${baseUrl}/providers/provider-a`,
        normalizer: this.normalizeProviderA.bind(this),
      },
      {
        name: 'Provider B',
        url: `${baseUrl}/providers/provider-b`,
        normalizer: this.normalizeProviderB.bind(this),
      },
      {
        name: 'Provider C',
        url: `${baseUrl}/providers/provider-c`,
        normalizer: this.normalizeProviderC.bind(this),
      },
    ];

    // Ensure providers exist in database
    for (const provider of this.providers) {
      await this.prisma.provider.upsert({
        where: { name: provider.name },
        update: { baseUrl: provider.url },
        create: { name: provider.name, baseUrl: provider.url },
      });
    }

    this.logger.log(`Initialized ${this.providers.length} providers`);
  }

  private startPeriodicFetching() {
    this.logger.log(`Starting periodic fetching every ${this.fetchIntervalMs}ms`);

    // Initial fetch
    this.aggregateAllProviders();

    // Set up interval
    this.intervalId = setInterval(() => {
      this.aggregateAllProviders();
    }, this.fetchIntervalMs);
  }

  // Normalize Provider A data (standard format)
  private normalizeProviderA(data: any[]): NormalizedProduct[] {
    return data.map((item) => ({
      externalId: item.id,
      name: item.name,
      description: item.description || '',
      price: item.price,
      currency: item.currency,
      availability: item.availability,
      lastUpdated: new Date(item.lastUpdated),
      providerName: 'Provider A',
    }));
  }

  // Normalize Provider B data (different field names)
  private normalizeProviderB(data: any[]): NormalizedProduct[] {
    return data.map((item) => ({
      externalId: item.productId,
      name: item.title,
      description: item.details || '',
      price: item.cost,
      currency: item.currencyCode,
      availability: item.inStock,
      lastUpdated: new Date(item.updatedAt),
      providerName: 'Provider B',
    }));
  }

  // Normalize Provider C data (nested structure)
  private normalizeProviderC(data: any[]): NormalizedProduct[] {
    return data.map((item) => ({
      externalId: item.sku,
      name: item.productName,
      description: item.productDescription || '',
      price: item.pricing.amount,
      currency: item.pricing.currency,
      availability: item.stock.available,
      lastUpdated: new Date(item.metadata.lastModified),
      providerName: 'Provider C',
    }));
  }

  async aggregateAllProviders() {
    this.logger.debug('Starting data aggregation from all providers');

    // Fetch from all providers concurrently
    const results = await Promise.allSettled(
      this.providers.map((provider) => this.fetchFromProvider(provider)),
    );

    let successCount = 0;
    let failCount = 0;

    results.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        successCount++;
      } else {
        failCount++;
        this.logger.error(
          `Failed to fetch from ${this.providers[index].name}: ${result.reason}`,
        );
      }
    });

    this.logger.debug(
      `Aggregation complete: ${successCount} succeeded, ${failCount} failed`,
    );

    // Mark stale products
    await this.markStaleProducts();
  }

  private async fetchFromProvider(providerConfig: ProviderConfig): Promise<void> {
    const maxRetries = 3;
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const response = await fetch(providerConfig.url);

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        const data = await response.json();
        const normalizedProducts = providerConfig.normalizer(data);

        await this.storeProducts(normalizedProducts, providerConfig.name);

        this.logger.debug(
          `Successfully fetched ${normalizedProducts.length} products from ${providerConfig.name}`,
        );
        return;
      } catch (error) {
        lastError = error as Error;
        this.logger.warn(
          `Attempt ${attempt}/${maxRetries} failed for ${providerConfig.name}: ${error.message}`,
        );

        if (attempt < maxRetries) {
          // Exponential backoff
          await new Promise((resolve) => setTimeout(resolve, Math.pow(2, attempt) * 100));
        }
      }
    }

    throw lastError;
  }

  private async storeProducts(
    products: NormalizedProduct[],
    providerName: string,
  ): Promise<void> {
    const provider = await this.prisma.provider.findUnique({
      where: { name: providerName },
    });

    if (!provider) {
      throw new Error(`Provider ${providerName} not found in database`);
    }

    for (const product of products) {
      // Check if product exists and if price/availability changed
      const existingProduct = await this.prisma.product.findUnique({
        where: {
          externalId_providerId: {
            externalId: product.externalId,
            providerId: provider.id,
          },
        },
      });

      const priceChanged =
        existingProduct &&
        existingProduct.price.toNumber() !== product.price;
      const availabilityChanged =
        existingProduct &&
        existingProduct.availability !== product.availability;

      // Upsert the product
      const upsertedProduct = await this.prisma.product.upsert({
        where: {
          externalId_providerId: {
            externalId: product.externalId,
            providerId: provider.id,
          },
        },
        update: {
          name: product.name,
          description: product.description,
          price: product.price,
          currency: product.currency,
          availability: product.availability,
          lastUpdated: product.lastUpdated,
          isStale: false,
        },
        create: {
          externalId: product.externalId,
          name: product.name,
          description: product.description,
          price: product.price,
          currency: product.currency,
          availability: product.availability,
          lastUpdated: product.lastUpdated,
          providerId: provider.id,
          isStale: false,
        },
      });

      // Record price history if price or availability changed
      if (priceChanged || availabilityChanged || !existingProduct) {
        await this.prisma.priceHistory.create({
          data: {
            productId: upsertedProduct.id,
            price: product.price,
            currency: product.currency,
            availability: product.availability,
          },
        });
      }
    }
  }

  private async markStaleProducts(): Promise<void> {
    const staleThreshold = new Date(Date.now() - this.staleThresholdMs);

    const result = await this.prisma.product.updateMany({
      where: {
        lastUpdated: {
          lt: staleThreshold,
        },
        isStale: false,
      },
      data: {
        isStale: true,
      },
    });

    if (result.count > 0) {
      this.logger.warn(`Marked ${result.count} products as stale`);
    }
  }

  // Manual trigger for aggregation
  async triggerAggregation(): Promise<{ message: string }> {
    await this.aggregateAllProviders();
    return { message: 'Aggregation triggered successfully' };
  }
}
