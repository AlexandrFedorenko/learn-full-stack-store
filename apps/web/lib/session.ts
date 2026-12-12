import 'server-only';
import { cache } from 'react';
import type { UserDto } from '@store/shared';
import { apiOrNull } from './api/server';

/** Current user for this request (deduped across components with React.cache) */
export const getCurrentUser = cache(async () => apiOrNull<UserDto>('/auth/me'));
