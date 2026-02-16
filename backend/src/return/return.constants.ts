// src/return/return.constants.ts

export const RETURN_CONSTANTS = {
  STATUS: {
    ORDER_COMPLETED: 'order_completed', // Reference for validation
    REQUESTED: 'return_requested',
    APPROVED: 'return_approved',
    REJECTED: 'return_rejected',
    COMPLETED: 'return_completed',
  },
} as const;

export const RETURN_MESSAGES = {
  ERROR: {
    ORDER_NOT_FOUND: 'Order not found',
    RETURN_NOT_FOUND: 'Return not found',
    ONLY_COMPLETED_ORDER: 'Only completed orders can be returned',
    NOT_BELONG_TO_ORDER: 'Order item does not belong to this order',
    ACTIVE_REQUEST_EXISTS: 'Order item already has an active return request',
    QTY_EXCEEDS: 'Return quantity exceeds remaining items',
    UNAUTHORIZED: 'Unauthorized return access',
    INVALID_TRANSITION: (from: string, to: string) => `Invalid transition from ${from} to ${to}`,
  },
} as const;