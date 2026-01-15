import { users, posts, follows, likes, programmingLanguages, userBadges, quizQuestions, quizAttempts, comments, reactions, type User, type InsertUser, type Post, type InsertPost, type UpdateProfileRequest, type ProgrammingLanguage, type QuizQuestion, type Comment } from "@shared/schema";
import { db } from "./db";
import { eq, desc, sql, and, or } from "drizzle-orm";

export interface IStorage {
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: number, updates: Partial<User>): Promise<User>;
  
  createPost(post: InsertPost): Promise<Post>;
  getPosts(): Promise<(Post & { author: User, likesCount: number, isLiked: boolean })[]>;
  getPost(id: number): Promise<Post | undefined>;
  
  toggleLike(userId: number, postId: number): Promise<void>;
  followUser(followerId: number, followingId: number): Promise<void>;
  
  getLeaderboard(): Promise<(User & { followersCount: number })[]>;
  getUserStats(userId: number): Promise<{ followersCount: number, followingCount: number }>;
  
  // Languages & Badges
  getAllLanguages(): Promise<ProgrammingLanguage[]>;
  getUserBadges(userId: number): Promise<ProgrammingLanguage[]>;
  addBadge(userId: number, languageId: number): Promise<void>;
  
  // Quiz
  getQuizQuestions(languageId: number): Promise<(QuizQuestion & { options: string[] })[]>;
  submitQuiz(userId: number, languageId: number, answers: number[]): Promise<{ score: number; passed: boolean; badgeEarned: boolean }>;
  
  // Password Reset
  getUserByEmail(email: string): Promise<User | undefined>;
  
  // Comments
  getComments(postId: number): Promise<(Comment & { author: User, replies: Comment[], reactionsCount: Record<string, number> })[]>;
  createComment(postId: number, userId: number, content: string, parentId?: number): Promise<Comment>;
  updateComment(commentId: number, userId: number, content: string): Promise<Comment>;
  deleteComment(commentId: number, userId: number): Promise<void>;
  
  // Reactions
  toggleReaction(userId: number, postId?: number, commentId?: number, type: string): Promise<void>;
  getReactions(postId: number): Promise<{ like: number; love: number; sad: number; haha: number; userReaction: string | null }>;
  
  // Post Sharing
  sharePost(postId: number, userId: number): Promise<void>;
  
  sessionStore: any;
}

export class DatabaseStorage implements IStorage {
  sessionStore: any;

  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values({
      ...insertUser,
      verificationCode: Math.floor(100000 + Math.random() * 900000).toString(),
    }).returning();
    return user;
  }

  async updateUser(id: number, updates: Partial<User>): Promise<User> {
    const [user] = await db.update(users).set(updates).where(eq(users.id, id)).returning();
    return user;
  }

  async createPost(post: InsertPost): Promise<Post> {
    const [newPost] = await db.insert(posts).values(post).returning();
    return newPost;
  }

  async getPosts(): Promise<(Post & { author: User, likesCount: number, isLiked: boolean })[]> {
    const result = await db.query.posts.findMany({
      orderBy: [desc(posts.createdAt)],
      with: {
        author: true,
        likes: true,
      },
    });

    return result.map(post => ({
      ...post,
      likesCount: post.likes.length,
      isLiked: false,
    }));
  }

  async getPost(id: number): Promise<Post | undefined> {
    const [post] = await db.select().from(posts).where(eq(posts.id, id));
    return post;
  }

  async toggleLike(userId: number, postId: number): Promise<void> {
    const [existing] = await db.select().from(likes)
      .where(and(eq(likes.userId, userId), eq(likes.postId, postId)));
    
    if (existing) {
      await db.delete(likes).where(and(eq(likes.userId, userId), eq(likes.postId, postId)));
    } else {
      await db.insert(likes).values({ userId, postId });
    }
  }

  async followUser(followerId: number, followingId: number): Promise<void> {
    if (followerId === followingId) return;
    
    const [existing] = await db.select().from(follows)
      .where(and(eq(follows.followerId, followerId), eq(follows.followingId, followingId)));
      
    if (existing) {
      await db.delete(follows).where(and(eq(follows.followerId, followerId), eq(follows.followingId, followingId)));
    } else {
      await db.insert(follows).values({ followerId, followingId });
      await db.execute(sql`UPDATE users SET rank = rank + 1 WHERE id = ${followingId}`);
    }
  }

  async getLeaderboard(): Promise<(User & { followersCount: number })[]> {
    const result = await db.select().from(users).orderBy(desc(users.rank)).limit(10);
    
    // Calculate real followers count for each user
    const usersWithStats = await Promise.all(
      result.map(async (u) => {
        const followers = await db.select({ count: sql<number>`count(*)` }).from(follows).where(eq(follows.followingId, u.id));
        return { ...u, followersCount: Number(followers[0]?.count || 0) };
      })
    );
    
    // Sort by followersCount descending
    return usersWithStats.sort((a, b) => b.followersCount - a.followersCount);
  }

  async getUserStats(userId: number): Promise<{ followersCount: number, followingCount: number }> {
    const followers = await db.select({ count: sql<number>`count(*)` }).from(follows).where(eq(follows.followingId, userId));
    const following = await db.select({ count: sql<number>`count(*)` }).from(follows).where(eq(follows.followerId, userId));
    
    return {
      followersCount: Number(followers[0]?.count || 0),
      followingCount: Number(following[0]?.count || 0),
    };
  }

  async getAllLanguages(): Promise<ProgrammingLanguage[]> {
    return await db.select().from(programmingLanguages);
  }

  async getUserBadges(userId: number): Promise<ProgrammingLanguage[]> {
    const badges = await db.select({
      id: programmingLanguages.id,
      name: programmingLanguages.name,
      icon: programmingLanguages.icon,
      color: programmingLanguages.color,
      createdAt: programmingLanguages.createdAt,
    })
    .from(userBadges)
    .innerJoin(programmingLanguages, eq(userBadges.languageId, programmingLanguages.id))
    .where(eq(userBadges.userId, userId));
    
    return badges;
  }

  async addBadge(userId: number, languageId: number): Promise<void> {
    await db.insert(userBadges).values({ userId, languageId }).onConflictDoNothing();
  }

  async getQuizQuestions(languageId: number): Promise<(QuizQuestion & { options: string[] })[]> {
    const questions = await db.select().from(quizQuestions).where(eq(quizQuestions.languageId, languageId)).limit(6);
    return questions.map(q => ({
      ...q,
      options: JSON.parse(q.options) as string[],
    }));
  }

  async submitQuiz(userId: number, languageId: number, answers: number[]): Promise<{ score: number; passed: boolean; badgeEarned: boolean }> {
    const questions = await this.getQuizQuestions(languageId);
    let score = 0;
    
    questions.forEach((q, index) => {
      if (answers[index] === q.correctAnswer) {
        score++;
      }
    });

    // Save attempt
    await db.insert(quizAttempts).values({
      userId,
      languageId,
      score,
      answers: JSON.stringify(answers),
    });

    const passed = score >= 4; // Need at least 4/6 correct
    let badgeEarned = false;

    if (passed) {
      // Check if badge already exists
      const [existing] = await db.select().from(userBadges)
        .where(and(eq(userBadges.userId, userId), eq(userBadges.languageId, languageId)));
      
      if (!existing) {
        await this.addBadge(userId, languageId);
        badgeEarned = true;
      }
    }

    return { score, passed, badgeEarned };
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async getComments(postId: number): Promise<(Comment & { author: User, replies: Comment[], reactionsCount: Record<string, number> })[]> {
    const allComments = await db.select().from(comments).where(eq(comments.postId, postId));
    
    // Get authors for all comments
    const commentAuthors = await Promise.all(
      allComments.map(async (comment) => {
        const author = await this.getUser(comment.userId);
        return { comment, author: author! };
      })
    );

    // Get reactions for all comments
    const commentReactions = await Promise.all(
      allComments.map(async (comment) => {
        const reactionsList = await db.select().from(reactions).where(eq(reactions.commentId, comment.id));
        const counts: Record<string, number> = { like: 0, love: 0, sad: 0, haha: 0 };
        reactionsList.forEach(r => {
          counts[r.type] = (counts[r.type] || 0) + 1;
        });
        return { commentId: comment.id, reactionsCount: counts };
      })
    );

    // Build tree structure
    const topLevelComments = allComments.filter(c => !c.parentId);
    const repliesMap = new Map<number, Comment[]>();
    
    allComments.forEach(comment => {
      if (comment.parentId) {
        if (!repliesMap.has(comment.parentId)) {
          repliesMap.set(comment.parentId, []);
        }
        repliesMap.get(comment.parentId)!.push(comment);
      }
    });

    return topLevelComments.map(comment => {
      const author = commentAuthors.find(ca => ca.comment.id === comment.id)?.author!;
      const reactionsCount = commentReactions.find(cr => cr.commentId === comment.id)?.reactionsCount || { like: 0, love: 0, sad: 0, haha: 0 };
      return {
        ...comment,
        author,
        replies: repliesMap.get(comment.id) || [],
        reactionsCount,
      };
    });
  }

  async createComment(postId: number, userId: number, content: string, parentId?: number): Promise<Comment> {
    const [comment] = await db.insert(comments).values({
      postId,
      userId,
      content,
      parentId: parentId || null,
    }).returning();
    return comment;
  }

  async updateComment(commentId: number, userId: number, content: string): Promise<Comment> {
    const [comment] = await db.update(comments)
      .set({ content, isEdited: true, updatedAt: new Date() })
      .where(and(eq(comments.id, commentId), eq(comments.userId, userId)))
      .returning();
    return comment;
  }

  async deleteComment(commentId: number, userId: number): Promise<void> {
    // Check if user owns the comment
    const [comment] = await db.select().from(comments).where(eq(comments.id, commentId));
    if (!comment || comment.userId !== userId) {
      throw new Error("Unauthorized");
    }
    await db.delete(comments).where(eq(comments.id, commentId));
  }

  async toggleReaction(userId: number, postId?: number, commentId?: number, type: string = "like"): Promise<void> {
    if (!postId && !commentId) throw new Error("Either postId or commentId required");

    const existing = await db.select().from(reactions)
      .where(and(
        eq(reactions.userId, userId),
        postId ? eq(reactions.postId, postId) : sql`1=1`,
        commentId ? eq(reactions.commentId, commentId) : sql`1=1`,
        eq(reactions.type, type)
      ));

    if (existing.length > 0) {
      // Remove reaction
      await db.delete(reactions).where(and(
        eq(reactions.userId, userId),
        postId ? eq(reactions.postId, postId) : sql`1=1`,
        commentId ? eq(reactions.commentId, commentId) : sql`1=1`,
        eq(reactions.type, type)
      ));
    } else {
      // Add reaction
      await db.insert(reactions).values({
        userId,
        postId: postId || null,
        commentId: commentId || null,
        type,
      });
    }
  }

  async getReactions(postId: number): Promise<{ like: number; love: number; sad: number; haha: number; userReaction: string | null }> {
    const allReactions = await db.select().from(reactions).where(eq(reactions.postId, postId));
    
    const counts = { like: 0, love: 0, sad: 0, haha: 0 };
    allReactions.forEach(r => {
      counts[r.type as keyof typeof counts] = (counts[r.type as keyof typeof counts] || 0) + 1;
    });

    return {
      ...counts,
      userReaction: null, // Will be set by caller with userId
    };
  }

  async sharePost(postId: number, userId: number): Promise<void> {
    await db.update(posts)
      .set({ shareCount: sql`${posts.shareCount} + 1` })
      .where(eq(posts.id, postId));
  }
}

export const storage = new DatabaseStorage();
