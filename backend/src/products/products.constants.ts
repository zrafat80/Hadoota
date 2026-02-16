// src/products/products.constants.ts

export const PRODUCT_CONSTANTS = {
  MAIN_BRANCH_ID: 1,
} as const;

export const PRODUCT_MESSAGES = {
  ERROR: {
    ALREADY_EXISTS: 'The product already exists.',
    BRANCH_NOT_FOUND: 'Branch not found',
    CATEGORY_NOT_FOUND: 'Category not found.',
    UNIT_NOT_FOUND: 'Unit not found.',
    CURRENCY_NOT_FOUND: 'Currency not found.',
    NOT_FOUND: (id: number) => `Product with ID ${id} not found`,
    NOT_FOUND_IN_BRANCH: (id: number) => `Product with ID ${id} not found in your branch`,
    BRANCH_MISMATCH_DELETE: 'You cannot delete a product from a different branch.',
    BRANCH_MISMATCH_CREATE: 'You cannot create a product for a different branch.',
  },
} as const;