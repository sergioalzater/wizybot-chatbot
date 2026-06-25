import { Injectable, OnModuleInit } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
const csv = require('csv-parser');

export interface Product {
  displayTitle: string;
  embeddingText: string;
  url: string;
  imageUrl: string;
  productType: string;
  discount: string;
  price: string;
  variants: string;
  createDate: string;
}

@Injectable()
export class ProductsService implements OnModuleInit {
  private products: Product[] = [];

  onModuleInit() {
    this.loadProducts();
  }

  private loadProducts() {
    const csvFilePath = path.join(process.cwd(), 'products_list.csv');
    
    fs.createReadStream(csvFilePath)
      .pipe(csv())
      .on('data', (data: Product) => {
        this.products.push(data);
      })
      .on('end', () => {
        console.log(`Loaded ${this.products.length} products from CSV.`);
      })
      .on('error', (error) => {
        console.error('Error loading products from CSV:', error);
      });
  }

  /**
   * Simple search algorithm to find 2 most relevant products based on the query.
   * Uses token matching.
   */
  public searchProducts(query: string): Product[] {
    if (!query) return [];
    
    const tokens = query.toLowerCase().split(/\s+/).filter(t => t.length > 2);
    
    // Calculate a score for each product
    const scoredProducts = this.products.map(product => {
      let score = 0;
      const title = (product.displayTitle || '').toLowerCase();
      const type = (product.productType || '').toLowerCase();
      const embeddingText = (product.embeddingText || '').toLowerCase();
      
      for (const token of tokens) {
        if (title.includes(token)) score += 3;
        if (type.includes(token)) score += 2;
        if (embeddingText.includes(token)) score += 1;
      }
      
      return { product, score };
    });
    
    // Sort by score descending and return the top 2
    scoredProducts.sort((a, b) => b.score - a.score);
    
    // Return the original product objects, only top 2
    return scoredProducts.slice(0, 2).map(item => item.product);
  }
}
