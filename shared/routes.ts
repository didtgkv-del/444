import { z } from 'zod';
import { insertUserSchema, insertPostSchema, users, posts, programmingLanguages, quizQuestions, comments, reactions } from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  unauthorized: z.object({
    message: z.string(),
  }),
};

export const api = {
  auth: {
    register: {
      method: 'POST' as const,
      path: '/api/register',
      input: insertUserSchema.extend({
        confirmPassword: z.string(),
      }),
      responses: {
        201: z.custom<typeof users.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    login: {
      method: 'POST' as const,
      path: '/api/login',
      input: z.object({
        username: z.string(),
        password: z.string(),
      }),
      responses: {
        200: z.custom<typeof users.$inferSelect>(),
        401: errorSchemas.unauthorized,
      },
    },
    logout: {
      method: 'POST' as const,
      path: '/api/logout',
      responses: {
        200: z.void(),
      },
    },
    me: {
      method: 'GET' as const,
      path: '/api/user',
      responses: {
        200: z.custom<typeof users.$inferSelect | null>(),
      },
    },
    verify: {
      method: 'POST' as const,
      path: '/api/verify-email',
      input: z.object({ code: z.string() }),
      responses: {
        200: z.void(),
        400: errorSchemas.validation,
      },
    },
    resend: {
      method: 'POST' as const,
      path: '/api/resend-code',
      responses: {
        200: z.void(),
      },
    },
    requestPasswordReset: {
      method: 'POST' as const,
      path: '/api/request-password-reset',
      input: z.object({ email: z.string().email() }),
      responses: {
        200: z.void(),
        400: errorSchemas.validation,
      },
    },
    resetPassword: {
      method: 'POST' as const,
      path: '/api/reset-password',
      input: z.object({ code: z.string(), newPassword: z.string().min(6) }),
      responses: {
        200: z.void(),
        400: errorSchemas.validation,
      },
    },
  },
  settings: {
    updateProfile: {
      method: 'PATCH' as const,
      path: '/api/settings/profile',
      input: z.object({
        username: z.string().min(3).max(7).optional(),
        bio: z.string().optional(),
        avatar: z.string().optional(),
        theme: z.string().optional(),
        isPrivate: z.boolean().optional(),
      }),
      responses: {
        200: z.custom<typeof users.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    updatePassword: {
      method: 'PATCH' as const,
      path: '/api/settings/password',
      input: z.object({
        currentPassword: z.string(),
        newPassword: z.string().min(6),
      }),
      responses: {
        200: z.void(),
        400: errorSchemas.validation,
      },
    },
  },
  users: {
    get: {
      method: 'GET' as const,
      path: '/api/users/:username',
      responses: {
        200: z.custom<typeof users.$inferSelect & { followersCount: number, followingCount: number }>(),
        404: errorSchemas.notFound,
      },
    },
    follow: {
      method: 'POST' as const,
      path: '/api/users/:id/follow',
      responses: {
        200: z.void(),
      },
    },
    leaderboard: {
      method: 'GET' as const,
      path: '/api/leaderboard',
      responses: {
        200: z.array(z.custom<typeof users.$inferSelect & { followersCount: number }>()),
      },
    },
  },
  posts: {
    list: {
      method: 'GET' as const,
      path: '/api/posts',
      responses: {
        200: z.array(z.custom<typeof posts.$inferSelect & { author: typeof users.$inferSelect, likesCount: number, isLiked: boolean }>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/posts',
      input: insertPostSchema.omit({ userId: true }),
      responses: {
        201: z.custom<typeof posts.$inferSelect>(),
      },
    },
    like: {
      method: 'POST' as const,
      path: '/api/posts/:id/like',
      responses: {
        200: z.void(),
      },
    },
    share: {
      method: 'POST' as const,
      path: '/api/posts/:id/share',
      responses: {
        200: z.void(),
      },
    },
  },
  comments: {
    list: {
      method: 'GET' as const,
      path: '/api/posts/:id/comments',
      responses: {
        200: z.array(z.custom<typeof comments.$inferSelect & { author: typeof users.$inferSelect, replies: any[], reactionsCount: Record<string, number> }>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/posts/:id/comments',
      input: z.object({
        content: z.string().min(1),
        parentId: z.number().optional(),
      }),
      responses: {
        201: z.custom<typeof comments.$inferSelect>(),
      },
    },
    update: {
      method: 'PATCH' as const,
      path: '/api/comments/:id',
      input: z.object({
        content: z.string().min(1),
      }),
      responses: {
        200: z.custom<typeof comments.$inferSelect>(),
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/comments/:id',
      responses: {
        200: z.void(),
      },
    },
  },
  reactions: {
    toggle: {
      method: 'POST' as const,
      path: '/api/reactions',
      input: z.object({
        postId: z.number().optional(),
        commentId: z.number().optional(),
        type: z.enum(['like', 'love', 'sad', 'haha']),
      }),
      responses: {
        200: z.void(),
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/posts/:id/reactions',
      responses: {
        200: z.object({
          like: z.number(),
          love: z.number(),
          sad: z.number(),
          haha: z.number(),
          userReaction: z.string().nullable(),
        }),
      },
    },
  },
  languages: {
    list: {
      method: 'GET' as const,
      path: '/api/languages',
      responses: {
        200: z.array(z.custom<typeof programmingLanguages.$inferSelect>()),
      },
    },
    getQuestions: {
      method: 'GET' as const,
      path: '/api/languages/:id/questions',
      responses: {
        200: z.array(z.custom<typeof quizQuestions.$inferSelect & { options: string[] }>()),
      },
    },
  },
  badges: {
    getUserBadges: {
      method: 'GET' as const,
      path: '/api/badges',
      responses: {
        200: z.array(z.custom<typeof programmingLanguages.$inferSelect>()),
      },
    },
  },
  quiz: {
    submit: {
      method: 'POST' as const,
      path: '/api/quiz/submit',
      input: z.object({
        languageId: z.number(),
        answers: z.array(z.number()),
      }),
      responses: {
        200: z.object({
          score: z.number(),
          passed: z.boolean(),
          badgeEarned: z.boolean(),
        }),
      },
    },
  },
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
