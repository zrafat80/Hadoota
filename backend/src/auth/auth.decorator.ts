// auth.decorator.ts
import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

export const IS_ADMIN_KEY = 'isAdmin';  // Change from 'adminOnly' to 'isAdmin'
export const AdminOnly = () => SetMetadata(IS_ADMIN_KEY, true);

export const IS_NORMAL_USER_KEY = 'normalUser';
export const NormalUser = () => SetMetadata(IS_NORMAL_USER_KEY, true);