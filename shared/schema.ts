import { pgTable, text, serial, integer, boolean, timestamp, primaryKey } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  email: text("email").notNull().unique(),
  bio: text("bio"),
  avatar: text("avatar"),
  banner: text("banner"),
  rank: integer("rank").default(0),
  theme: text("theme").default("default"),
  isPrivate: boolean("is_private").default(false),
  emailVerified: boolean("email_verified").default(false),
  verificationCode: text("verification_code"),
  resetCode: text("reset_code"),
  resetCodeExpires: timestamp("reset_code_expires"),
  isOnline: boolean("is_online").default(false),
  lastSeen: timestamp("last_seen").defaultNow(),
  welcomeVoice: text("welcome_voice"), // Base64 or URL
  rulesAccepted: boolean("rules_accepted").default(false),
  warnings: integer("warnings").default(0),
  isBanned: boolean("is_banned").default(false),
  banExpires: timestamp("ban_expires"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const posts = pgTable("posts", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  groupId: integer("group_id"), // Nullable for group posts
  content: text("content"),
  type: text("type").notNull().default("text"), // text, image, project, link
  fileUrl: text("file_url"),
  projectTitle: text("project_title"),
  projectDescription: text("project_description"),
  githubUrl: text("github_url"), // For GitHub projects
  shareCount: integer("share_count").default(0),
  viewCount: integer("view_count").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

export const follows = pgTable("follows", {
  followerId: integer("follower_id").notNull(),
  followingId: integer("following_id").notNull(),
}, (t) => ({
  pk: primaryKey({ columns: [t.followerId, t.followingId] }),
}));

export const likes = pgTable("likes", {
  userId: integer("user_id").notNull(),
  postId: integer("post_id").notNull(),
}, (t) => ({
  pk: primaryKey({ columns: [t.userId, t.postId] }),
}));

export const reactions = pgTable("reactions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  postId: integer("post_id"), // Nullable - can react to comments
  commentId: integer("comment_id"), // Nullable - can react to posts
  type: text("type").notNull(), // like, love, sad, haha
  createdAt: timestamp("created_at").defaultNow(),
});

export const comments = pgTable("comments", {
  id: serial("id").primaryKey(),
  postId: integer("post_id").notNull(),
  userId: integer("user_id").notNull(),
  parentId: integer("parent_id"), // For nested comments
  content: text("content").notNull(),
  isEdited: boolean("is_edited").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

export const groups = pgTable("groups", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  avatar: text("avatar"),
  banner: text("banner"),
  creatorId: integer("creator_id").notNull(),
  isPublic: boolean("is_public").default(true),
  memberCount: integer("member_count").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

export const groupMembers = pgTable("group_members", {
  userId: integer("user_id").notNull(),
  groupId: integer("group_id").notNull(),
  role: text("role").default("member"), // member, moderator, admin
  joinedAt: timestamp("joined_at").defaultNow(),
}, (t) => ({
  pk: primaryKey({ columns: [t.userId, t.groupId] }),
}));

export const bookmarks = pgTable("bookmarks", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  postId: integer("post_id").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
}, (t) => ({
  uniqueBookmark: primaryKey({ columns: [t.userId, t.postId] }),
}));

export const messages = pgTable("messages", {
  id: serial("id").primaryKey(),
  senderId: integer("sender_id").notNull(),
  receiverId: integer("receiver_id").notNull(),
  content: text("content").notNull(),
  type: text("type").default("text"), // text, image, voice
  fileUrl: text("file_url"),
  isRead: boolean("is_read").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const notifications = pgTable("notifications", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  type: text("type").notNull(), // like, comment, reaction, mention, group, follow
  relatedUserId: integer("related_user_id"),
  relatedPostId: integer("related_post_id"),
  relatedGroupId: integer("related_group_id"),
  content: text("content").notNull(),
  isRead: boolean("is_read").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const blocks = pgTable("blocks", {
  blockerId: integer("blocker_id").notNull(),
  blockedId: integer("blocked_id").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
}, (t) => ({
  pk: primaryKey({ columns: [t.blockerId, t.blockedId] }),
}));

export const mutes = pgTable("mutes", {
  muterId: integer("muter_id").notNull(),
  mutedId: integer("muted_id").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
}, (t) => ({
  pk: primaryKey({ columns: [t.muterId, t.mutedId] }),
}));

export const reports = pgTable("reports", {
  id: serial("id").primaryKey(),
  reporterId: integer("reporter_id").notNull(),
  reportedUserId: integer("reported_user_id"),
  reportedPostId: integer("reported_post_id"),
  reportedCommentId: integer("reported_comment_id"),
  reason: text("reason").notNull(),
  status: text("status").default("pending"), // pending, reviewed, resolved, dismissed
  adminNotes: text("admin_notes"),
  reviewedBy: integer("reviewed_by"),
  reviewedAt: timestamp("reviewed_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const projects = pgTable("projects", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  githubUrl: text("github_url").notNull().unique(),
  name: text("name").notNull(),
  description: text("description"),
  readme: text("readme"), // Cached README content
  stars: integer("stars").default(0),
  language: text("language"),
  isVerified: boolean("is_verified").default(false),
  verifiedAt: timestamp("verified_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at"),
});

export const projectRatings = pgTable("project_ratings", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull(),
  userId: integer("user_id").notNull(),
  rating: integer("rating").notNull(), // 1-5
  comment: text("comment"),
  createdAt: timestamp("created_at").defaultNow(),
}, (t) => ({
  uniqueRating: primaryKey({ columns: [t.projectId, t.userId] }),
}));

export const userSessions = pgTable("user_sessions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  sessionId: text("session_id").notNull().unique(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  lastActivity: timestamp("last_activity").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const programmingLanguages = pgTable("programming_languages", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  icon: text("icon").notNull(), // URL or emoji/icon identifier
  color: text("color").notNull(), // Hex color
  createdAt: timestamp("created_at").defaultNow(),
});

export const userBadges = pgTable("user_badges", {
  userId: integer("user_id").notNull(),
  languageId: integer("language_id").notNull(),
  earnedAt: timestamp("earned_at").defaultNow(),
}, (t) => ({
  pk: primaryKey({ columns: [t.userId, t.languageId] }),
}));

export const quizQuestions = pgTable("quiz_questions", {
  id: serial("id").primaryKey(),
  languageId: integer("language_id").notNull(),
  question: text("question").notNull(),
  options: text("options").notNull(), // JSON array of options
  correctAnswer: integer("correct_answer").notNull(), // Index of correct answer
  createdAt: timestamp("created_at").defaultNow(),
});

export const quizAttempts = pgTable("quiz_attempts", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  languageId: integer("language_id").notNull(),
  score: integer("score").notNull(), // Number of correct answers (0-6)
  answers: text("answers").notNull(), // JSON array of user answers
  completedAt: timestamp("completed_at").defaultNow(),
});

export const usersRelations = relations(users, ({ many }) => ({
  posts: many(posts),
  followers: many(follows, { relationName: "followers" }),
  following: many(follows, { relationName: "following" }),
  badges: many(userBadges),
  comments: many(comments),
  reactions: many(reactions),
  bookmarks: many(bookmarks),
  sentMessages: many(messages, { relationName: "sentMessages" }),
  receivedMessages: many(messages, { relationName: "receivedMessages" }),
  notifications: many(notifications),
  createdGroups: many(groups),
  groupMemberships: many(groupMembers),
  blockedUsers: many(blocks, { relationName: "blocker" }),
  blockedByUsers: many(blocks, { relationName: "blocked" }),
  mutedUsers: many(mutes, { relationName: "muter" }),
  mutedByUsers: many(mutes, { relationName: "muted" }),
  reports: many(reports, { relationName: "reporter" }),
  projects: many(projects),
  sessions: many(userSessions),
}));

export const postsRelations = relations(posts, ({ one, many }) => ({
  author: one(users, {
    fields: [posts.userId],
    references: [users.id],
  }),
  group: one(groups, {
    fields: [posts.groupId],
    references: [groups.id],
  }),
  likes: many(likes),
  reactions: many(reactions),
  comments: many(comments),
  bookmarks: many(bookmarks),
}));

export const commentsRelations = relations(comments, ({ one, many }) => ({
  post: one(posts, {
    fields: [comments.postId],
    references: [posts.id],
  }),
  author: one(users, {
    fields: [comments.userId],
    references: [users.id],
  }),
  parent: one(comments, {
    fields: [comments.parentId],
    references: [comments.id],
    relationName: "replies",
  }),
  replies: many(comments, { relationName: "replies" }),
  reactions: many(reactions),
}));

export const reactionsRelations = relations(reactions, ({ one }) => ({
  user: one(users, {
    fields: [reactions.userId],
    references: [users.id],
  }),
  post: one(posts, {
    fields: [reactions.postId],
    references: [posts.id],
  }),
  comment: one(comments, {
    fields: [reactions.commentId],
    references: [comments.id],
  }),
}));

export const groupsRelations = relations(groups, ({ one, many }) => ({
  creator: one(users, {
    fields: [groups.creatorId],
    references: [users.id],
  }),
  members: many(groupMembers),
  posts: many(posts),
}));

export const groupMembersRelations = relations(groupMembers, ({ one }) => ({
  user: one(users, {
    fields: [groupMembers.userId],
    references: [users.id],
  }),
  group: one(groups, {
    fields: [groupMembers.groupId],
    references: [groups.id],
  }),
}));

export const messagesRelations = relations(messages, ({ one }) => ({
  sender: one(users, {
    fields: [messages.senderId],
    references: [users.id],
    relationName: "sentMessages",
  }),
  receiver: one(users, {
    fields: [messages.receiverId],
    references: [users.id],
    relationName: "receivedMessages",
  }),
}));

export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(users, {
    fields: [notifications.userId],
    references: [users.id],
  }),
  relatedUser: one(users, {
    fields: [notifications.relatedUserId],
    references: [users.id],
  }),
  relatedPost: one(posts, {
    fields: [notifications.relatedPostId],
    references: [posts.id],
  }),
  relatedGroup: one(groups, {
    fields: [notifications.relatedGroupId],
    references: [groups.id],
  }),
}));

export const projectsRelations = relations(projects, ({ one, many }) => ({
  user: one(users, {
    fields: [projects.userId],
    references: [users.id],
  }),
  ratings: many(projectRatings),
}));

export const projectRatingsRelations = relations(projectRatings, ({ one }) => ({
  project: one(projects, {
    fields: [projectRatings.projectId],
    references: [projects.id],
  }),
  user: one(users, {
    fields: [projectRatings.userId],
    references: [users.id],
  }),
}));

export const programmingLanguagesRelations = relations(programmingLanguages, ({ many }) => ({
  badges: many(userBadges),
  questions: many(quizQuestions),
  attempts: many(quizAttempts),
}));

export const userBadgesRelations = relations(userBadges, ({ one }) => ({
  user: one(users, {
    fields: [userBadges.userId],
    references: [users.id],
  }),
  language: one(programmingLanguages, {
    fields: [userBadges.languageId],
    references: [programmingLanguages.id],
  }),
}));

export const quizQuestionsRelations = relations(quizQuestions, ({ one }) => ({
  language: one(programmingLanguages, {
    fields: [quizQuestions.languageId],
    references: [programmingLanguages.id],
  }),
}));

export const quizAttemptsRelations = relations(quizAttempts, ({ one }) => ({
  user: one(users, {
    fields: [quizAttempts.userId],
    references: [users.id],
  }),
  language: one(programmingLanguages, {
    fields: [quizAttempts.languageId],
    references: [programmingLanguages.id],
  }),
}));

export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true, rank: true, emailVerified: true, verificationCode: true });
export const insertPostSchema = createInsertSchema(posts).omit({ id: true, createdAt: true });

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type Post = typeof posts.$inferSelect;
export type InsertPost = z.infer<typeof insertPostSchema>;
export type ProgrammingLanguage = typeof programmingLanguages.$inferSelect;
export type UserBadge = typeof userBadges.$inferSelect;
export type QuizQuestion = typeof quizQuestions.$inferSelect;
export type QuizAttempt = typeof quizAttempts.$inferSelect;
export type Comment = typeof comments.$inferSelect;
export type Reaction = typeof reactions.$inferSelect;
export type Group = typeof groups.$inferSelect;
export type GroupMember = typeof groupMembers.$inferSelect;
export type Bookmark = typeof bookmarks.$inferSelect;
export type Message = typeof messages.$inferSelect;
export type Notification = typeof notifications.$inferSelect;
export type Report = typeof reports.$inferSelect;
export type Project = typeof projects.$inferSelect;
export type ProjectRating = typeof projectRatings.$inferSelect;

export type UpdateProfileRequest = Partial<Pick<User, 'username' | 'bio' | 'avatar' | 'banner' | 'theme' | 'isPrivate' | 'welcomeVoice'>>;
export type UpdatePasswordRequest = { currentPassword: string; newPassword: string };
export type VerifyEmailRequest = { code: string };
export type ResetPasswordRequest = { email: string };
export type ResetPasswordWithCodeRequest = { code: string; newPassword: string };