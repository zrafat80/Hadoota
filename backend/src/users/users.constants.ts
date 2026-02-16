// src/users/users.constants.ts

export const USERS_CONSTANTS = {
  MAIN_BRANCH_ID: 1,
  DEFAULT_ROLE: 'customer',
  BCRYPT: {
    DEFAULT_ROUNDS: 10, // Default if env variable is missing
  },
  PAGINATION: {
    DEFAULT_PAGE: 1,
    DEFAULT_LIMIT: 10,
  }
} as const;

export const USERS_MESSAGES = {
  ERROR: {
    USER_NOT_FOUND: 'User not found',
    USER_NOT_FOUND_IN_BRANCH: 'User not found in your branch',
    USER_EXISTS: 'User already exists',
    ROLE_NOT_FOUND: 'Role not found', // Generic
    ROLE_NOT_FOUND_ID: (id: number) => `Role not found with id: ${id}`,
    BRANCH_NOT_FOUND: 'Branch not found',
    CUSTOMER_ROLE_MISSING: 'Customer role not found in system',
    CROSS_BRANCH_CREATION: 'Cannot create a user outside your branch',
  },
} as const;