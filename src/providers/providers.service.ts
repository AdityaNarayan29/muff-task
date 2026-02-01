import { Injectable, Logger } from '@nestjs/common';

// Provider A format - E-books (standard format)
export interface ProviderAProduct {
  id: string;
  name: string;
  description: string;
  price: number;
  currency: string;
  availability: boolean;
  lastUpdated: string;
}

// Provider B format - Software Licenses (different field names)
export interface ProviderBProduct {
  productId: string;
  title: string;
  details: string;
  cost: number;
  currencyCode: string;
  inStock: boolean;
  updatedAt: string;
}

// Provider C format - Digital Courses (nested structure)
export interface ProviderCProduct {
  sku: string;
  productName: string;
  productDescription: string;
  pricing: {
    amount: number;
    currency: string;
  };
  stock: {
    available: boolean;
  };
  metadata: {
    lastModified: string;
  };
}

@Injectable()
export class ProvidersService {
  private readonly logger = new Logger(ProvidersService.name);

  // Base products for Provider A (E-books)
  private readonly baseProductsA = [
    { id: 'ebook-001', name: 'TypeScript Mastery', description: 'Complete guide to TypeScript', basePrice: 29.99 },
    { id: 'ebook-002', name: 'NestJS in Action', description: 'Building scalable Node.js apps', basePrice: 34.99 },
    { id: 'ebook-003', name: 'Prisma Essentials', description: 'Database toolkit for TypeScript', basePrice: 24.99 },
    { id: 'ebook-004', name: 'Docker Deep Dive', description: 'Container orchestration guide', basePrice: 39.99 },
    { id: 'ebook-005', name: 'Clean Architecture', description: 'Software design principles', basePrice: 44.99 },
  ];

  // Base products for Provider B (Software Licenses)
  private readonly baseProductsB = [
    { productId: 'soft-001', title: 'IDE Pro License', details: 'Professional IDE annual license', baseCost: 199.99 },
    { productId: 'soft-002', title: 'Cloud Storage 1TB', details: 'Cloud storage subscription', baseCost: 99.99 },
    { productId: 'soft-003', title: 'VPN Premium', details: 'Premium VPN service yearly', baseCost: 79.99 },
    { productId: 'soft-004', title: 'Password Manager', details: 'Secure password manager license', baseCost: 49.99 },
    { productId: 'soft-005', title: 'Antivirus Suite', details: 'Complete security suite', baseCost: 89.99 },
  ];

  // Base products for Provider C (Digital Courses)
  private readonly baseProductsC = [
    { sku: 'course-001', productName: 'Full Stack Development', productDescription: 'Complete web dev bootcamp', baseAmount: 149.99 },
    { sku: 'course-002', productName: 'Machine Learning Basics', productDescription: 'Intro to ML algorithms', baseAmount: 129.99 },
    { sku: 'course-003', productName: 'DevOps Fundamentals', productDescription: 'CI/CD and infrastructure', baseAmount: 119.99 },
    { sku: 'course-004', productName: 'Microservices Architecture', productDescription: 'Building distributed systems', baseAmount: 159.99 },
    { sku: 'course-005', productName: 'React Advanced Patterns', productDescription: 'Advanced React techniques', baseAmount: 99.99 },
  ];

  private getRandomPriceVariation(basePrice: number): number {
    // Vary price by -10% to +10%
    const variation = (Math.random() - 0.5) * 0.2;
    return Math.round((basePrice * (1 + variation)) * 100) / 100;
  }

  private getRandomAvailability(): boolean {
    // 80% chance of being available
    return Math.random() > 0.2;
  }

  getProviderAProducts(): ProviderAProduct[] {
    this.logger.debug('Generating Provider A products');
    return this.baseProductsA.map((product) => ({
      id: product.id,
      name: product.name,
      description: product.description,
      price: this.getRandomPriceVariation(product.basePrice),
      currency: 'USD',
      availability: this.getRandomAvailability(),
      lastUpdated: new Date().toISOString(),
    }));
  }

  getProviderBProducts(): ProviderBProduct[] {
    this.logger.debug('Generating Provider B products');
    return this.baseProductsB.map((product) => ({
      productId: product.productId,
      title: product.title,
      details: product.details,
      cost: this.getRandomPriceVariation(product.baseCost),
      currencyCode: 'USD',
      inStock: this.getRandomAvailability(),
      updatedAt: new Date().toISOString(),
    }));
  }

  getProviderCProducts(): ProviderCProduct[] {
    this.logger.debug('Generating Provider C products');
    return this.baseProductsC.map((product) => ({
      sku: product.sku,
      productName: product.productName,
      productDescription: product.productDescription,
      pricing: {
        amount: this.getRandomPriceVariation(product.baseAmount),
        currency: 'EUR',
      },
      stock: {
        available: this.getRandomAvailability(),
      },
      metadata: {
        lastModified: new Date().toISOString(),
      },
    }));
  }
}
