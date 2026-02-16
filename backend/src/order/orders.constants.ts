// src/orders/orders.constants.ts

export const ORDER_CONSTANTS = {
  ADMIN_ROLE_ID: 1,
  STATUS: {
    PENDING: 'order_pending',
    CANCELLED: 'order_cancelled',
    COMPLETED: 'order_completed',
  },
  FINANCE: {
    MIN_PRICE: 0,
    PERCENTAGE_DIVISOR: 100,
  }
} as const;

export const ORDER_MESSAGES = {
  ERROR: {
    ORDER_NOT_FOUND: 'Order not found',
    USER_NOT_FOUND: 'User not found',
    BRANCH_NOT_FOUND: 'Branch not found',
    CURRENCY_NOT_FOUND: 'Currency not found',
    ADDRESS_ERROR: 'Address error', // Fixed
    COUPON_ERROR: 'Coupon error',   // Fixed
    ORDER_CLOSED: 'Order closed',   // Fixed
    PRODUCTS_MISSING: 'Some products were not found',
    STOCK_ERROR: (name: string) => `Stock error for ${name}`,
    CANNOT_CANCEL: 'Cannot cancel',
    DELETE_CLOSED_ONLY: 'Order must be closed to delete',
  },
} as const;