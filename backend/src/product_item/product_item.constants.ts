// src/product_item/product_item.constants.ts

export const PRODUCT_ITEM_CONSTANTS = {
  ERROR_CODES: {
    DUPLICATE_ENTRY: ['23505', 'ER_DUP_ENTRY'],
  },
} as const;

export const PRODUCT_ITEM_MESSAGES = {
  ERROR: {
    PRODUCT_NOT_FOUND: 'Product not found.',
    ITEM_NOT_FOUND: 'Product item not found',
    VARIATION_NOT_FOUND: (name: string) => `Variation ${name} not found`,
    DUPLICATE_BARCODE: (barcode: string) => `Product item with barcode '${barcode}' already exists`,
    SEARCH_REQUIRED: 'Search name is required',
    INVALID_PI_ID: 'Invalid productItemId.',
    INVALID_INV_ID: 'Invalid inventoryId.',
    INVALID_DAMAGED_QTY: 'Invalid totalNumberOfDamaged.',
    NOT_IN_INVENTORY: (piId: number, invId: number) => 
      `Product item with ID ${piId} not found in inventory ${invId}.`,
    NO_INV_RECORD: (piId: number, invId: number) => 
      `No inventory record found for product item ${piId} in inventory ${invId}`,
  },
  SUCCESS: {
    EXPIRED_UPDATED: (count: number) => `${count} product inventories updated due to expiration`,
    MARKED_EXPIRED: (count: number) => `${count} items marked as expired`,
    NO_VALID_EXPIRE: 'No valid items to mark as expired',
  }
} as const;