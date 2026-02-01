import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { QueryProductsDto } from './dto/query-products.dto';
import { QueryChangesDto } from './dto/query-changes.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: QueryProductsDto) {
    const {
      name,
      provider,
      minPrice,
      maxPrice,
      availability,
      includeStale = false,
      page = 1,
      limit = 10,
    } = query;

    const where: Prisma.ProductWhereInput = {};

    // Name filter (case-insensitive partial match)
    if (name) {
      where.name = {
        contains: name,
        mode: 'insensitive',
      };
    }

    // Provider filter
    if (provider) {
      where.provider = {
        name: {
          contains: provider,
          mode: 'insensitive',
        },
      };
    }

    // Price range filter
    if (minPrice !== undefined || maxPrice !== undefined) {
      where.price = {};
      if (minPrice !== undefined) {
        where.price.gte = minPrice;
      }
      if (maxPrice !== undefined) {
        where.price.lte = maxPrice;
      }
    }

    // Availability filter
    if (availability !== undefined) {
      where.availability = availability;
    }

    // Stale filter
    if (!includeStale) {
      where.isStale = false;
    }

    const skip = (page - 1) * limit;

    const [products, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        include: {
          provider: {
            select: {
              id: true,
              name: true,
            },
          },
        },
        skip,
        take: limit,
        orderBy: { lastUpdated: 'desc' },
      }),
      this.prisma.product.count({ where }),
    ]);

    return {
      data: products.map((product) => ({
        id: product.id,
        externalId: product.externalId,
        name: product.name,
        description: product.description,
        price: product.price.toNumber(),
        currency: product.currency,
        availability: product.availability,
        provider: product.provider.name,
        lastUpdated: product.lastUpdated,
        isStale: product.isStale,
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: {
        provider: {
          select: {
            id: true,
            name: true,
          },
        },
        priceHistory: {
          orderBy: { recordedAt: 'desc' },
          take: 50,
        },
      },
    });

    if (!product) {
      throw new NotFoundException(`Product with ID ${id} not found`);
    }

    return {
      id: product.id,
      externalId: product.externalId,
      name: product.name,
      description: product.description,
      price: product.price.toNumber(),
      currency: product.currency,
      availability: product.availability,
      provider: product.provider.name,
      lastUpdated: product.lastUpdated,
      isStale: product.isStale,
      createdAt: product.createdAt,
      priceHistory: product.priceHistory.map((history) => ({
        id: history.id,
        price: history.price.toNumber(),
        currency: history.currency,
        availability: history.availability,
        recordedAt: history.recordedAt,
      })),
    };
  }

  async findChanges(query: QueryChangesDto) {
    const { minutes = 60, page = 1, limit = 10 } = query;

    const since = new Date(Date.now() - minutes * 60 * 1000);
    const skip = (page - 1) * limit;

    // Find products that have price history changes within the timeframe
    const productsWithChanges = await this.prisma.product.findMany({
      where: {
        priceHistory: {
          some: {
            recordedAt: {
              gte: since,
            },
          },
        },
      },
      include: {
        provider: {
          select: {
            id: true,
            name: true,
          },
        },
        priceHistory: {
          where: {
            recordedAt: {
              gte: since,
            },
          },
          orderBy: { recordedAt: 'desc' },
        },
      },
      skip,
      take: limit,
      orderBy: { lastUpdated: 'desc' },
    });

    const total = await this.prisma.product.count({
      where: {
        priceHistory: {
          some: {
            recordedAt: {
              gte: since,
            },
          },
        },
      },
    });

    return {
      data: productsWithChanges.map((product) => ({
        id: product.id,
        externalId: product.externalId,
        name: product.name,
        price: product.price.toNumber(),
        currency: product.currency,
        availability: product.availability,
        provider: product.provider.name,
        lastUpdated: product.lastUpdated,
        recentChanges: product.priceHistory.map((history) => ({
          price: history.price.toNumber(),
          currency: history.currency,
          availability: history.availability,
          recordedAt: history.recordedAt,
        })),
      })),
      timeframe: {
        minutes,
        since: since.toISOString(),
      },
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}
