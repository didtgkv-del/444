import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { setupAuth } from "./auth";
import { z } from "zod";
import nodemailer from "nodemailer";
import { db } from "./db";
import { programmingLanguages, quizQuestions, users } from "@shared/schema";
import { eq } from "drizzle-orm";

const EMAIL = "beloralcgo@gmail.com";
const APP_PASSWORD = "fkgodymkybrqzmhw";

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: EMAIL,
    pass: APP_PASSWORD,
  },
});

async function sendVerificationEmail(to: string, code: string) {
  await transporter.sendMail({
    from: `"ONMS Support" <${EMAIL}>`,
    to,
    subject: "Your ONMS Verification Code",
    text: `Your verification code is: ${code}`,
    html: `<b>Your verification code is: ${code}</b>`,
  });
}

async function sendPasswordResetEmail(to: string, code: string) {
  await transporter.sendMail({
    from: `"ONMS Support" <${EMAIL}>`,
    to,
    subject: "Password Reset Code - ONMS",
    text: `Your password reset code is: ${code}`,
    html: `<h2>Password Reset Request</h2><p>Your password reset code is: <b>${code}</b></p><p>This code will expire in 1 hour.</p>`,
  });
}

// Initialize programming languages and quiz questions
async function initializeLanguagesAndQuizzes() {
  const existingLanguages = await storage.getAllLanguages();
  if (existingLanguages.length > 0) return; // Already initialized

  const languages = [
    { name: "JavaScript", icon: "🟨", color: "#F7DF1E" },
    { name: "Python", icon: "🐍", color: "#3776AB" },
    { name: "Java", icon: "☕", color: "#ED8B00" },
    { name: "C++", icon: "⚙️", color: "#00599C" },
    { name: "C#", icon: "🔷", color: "#239120" },
    { name: "TypeScript", icon: "📘", color: "#3178C6" },
    { name: "Go", icon: "🐹", color: "#00ADD8" },
    { name: "Rust", icon: "🦀", color: "#000000" },
    { name: "PHP", icon: "🐘", color: "#777BB4" },
    { name: "Ruby", icon: "💎", color: "#CC342D" },
    { name: "Swift", icon: "🐦", color: "#FA7343" },
    { name: "Kotlin", icon: "🔷", color: "#7F52FF" },
    { name: "Dart", icon: "🎯", color: "#0175C2" },
    { name: "Scala", icon: "⚡", color: "#DC322F" },
    { name: "R", icon: "📊", color: "#276DC3" },
  ];

  const languageQuestions: Record<string, Array<{ question: string; options: string[]; correctAnswer: number }>> = {
    JavaScript: [
      { question: "What is the output of: console.log(typeof null)?", options: ["object", "null", "undefined", "boolean"], correctAnswer: 0 },
      { question: "Which method adds elements to the end of an array?", options: ["push()", "pop()", "shift()", "unshift()"], correctAnswer: 0 },
      { question: "What does '===' mean in JavaScript?", options: ["Equal value", "Equal value and type", "Not equal", "Assignment"], correctAnswer: 1 },
      { question: "What is a closure?", options: ["A function inside another function", "A variable scope", "A data type", "A loop"], correctAnswer: 0 },
      { question: "What is the purpose of 'use strict'?", options: ["Enable strict mode", "Disable errors", "Import module", "Export function"], correctAnswer: 0 },
      { question: "Which is NOT a JavaScript framework?", options: ["React", "Vue", "Angular", "Django"], correctAnswer: 3 },
    ],
    Python: [
      { question: "What is the correct way to create a list?", options: ["list = []", "list = {}", "list = ()", "list = <>"], correctAnswer: 0 },
      { question: "What does 'len()' do?", options: ["Get length", "Get last element", "Get first element", "Sort list"], correctAnswer: 0 },
      { question: "What is a dictionary?", options: ["Key-value pairs", "List of numbers", "String type", "Function"], correctAnswer: 0 },
      { question: "What does 'import' do?", options: ["Import module", "Export function", "Delete variable", "Create class"], correctAnswer: 0 },
      { question: "What is PEP 8?", options: ["Style guide", "Package manager", "Framework", "Library"], correctAnswer: 0 },
      { question: "Which is used for virtual environments?", options: ["venv", "npm", "pip", "conda"], correctAnswer: 0 },
    ],
    Java: [
      { question: "What is the main method signature?", options: ["public static void main(String[] args)", "public void main()", "static main()", "void main()"], correctAnswer: 0 },
      { question: "What is an interface?", options: ["Contract for classes", "Data type", "Variable", "Loop"], correctAnswer: 0 },
      { question: "What does 'extends' do?", options: ["Inheritance", "Import", "Export", "Override"], correctAnswer: 0 },
      { question: "What is a package?", options: ["Namespace", "Variable", "Method", "Class"], correctAnswer: 0 },
      { question: "What is JVM?", options: ["Java Virtual Machine", "Java Variable Manager", "Java Version Manager", "Java View Model"], correctAnswer: 0 },
      { question: "What is the default value of int?", options: ["0", "1", "null", "undefined"], correctAnswer: 0 },
    ],
  };

  // Insert languages
  for (const lang of languages) {
    const [inserted] = await db.insert(programmingLanguages).values(lang).returning();
    
    // Insert questions for this language
    const questions = languageQuestions[lang.name] || [];
    for (const q of questions) {
      await db.insert(quizQuestions).values({
        languageId: inserted.id,
        question: q.question,
        options: JSON.stringify(q.options),
        correctAnswer: q.correctAnswer,
      });
    }
  }
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  const { hashPassword, comparePasswords } = setupAuth(app) as any;
  
  // Initialize languages and quizzes
  await initializeLanguagesAndQuizzes();

  // Auth Routes
  app.post(api.auth.register.path, async (req, res, next) => {
    try {
      const input = api.auth.register.input.parse(req.body);

      if (!input.email.endsWith("@gmail.com")) {
        return res.status(400).json({ message: "Email must end with @gmail.com" });
      }
      if (input.password !== input.confirmPassword) {
        return res.status(400).json({ message: "Passwords do not match" });
      }
      if (input.username.length < 3 || input.username.length > 7) {
         return res.status(400).json({ message: "Username must be 3-7 characters" });
      }
      if (!/^[a-zA-Z0-9]+$/.test(input.username)) {
        return res.status(400).json({ message: "Username must contain only English letters and numbers" });
      }

      const existingUser = await storage.getUserByUsername(input.username);
      if (existingUser) {
        return res.status(400).json({ message: "Username already exists" });
      }

      const hashedPassword = await hashPassword(input.password);
      const user = await storage.createUser({
        ...input,
        password: hashedPassword,
        rank: 0,
      });

      await sendVerificationEmail(user.email, user.verificationCode!);

      req.login(user, (err) => {
        if (err) return next(err);
        res.status(201).json(user);
      });
    } catch (err) {
      if (err instanceof z.ZodError) {
        res.status(400).json({ message: err.errors[0].message });
      } else {
        next(err);
      }
    }
  });

  app.post(api.auth.login.path, (req, res, next) => {
    const result = api.auth.login.input.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({ message: "Invalid input" });
    }
    next();
  }, (req, res, next) => {
    import("passport").then((passport) => {
      passport.default.authenticate("local", (err: any, user: any, info: any) => {
        if (err) return next(err);
        if (!user) return res.status(401).json({ message: "Invalid credentials" });
        req.login(user, (err) => {
          if (err) return next(err);
          res.status(200).json(user);
        });
      })(req, res, next);
    });
  });

  app.post(api.auth.verify.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    const user = req.user as any;
    if (user.verificationCode === req.body.code) {
      await storage.updateUser(user.id, { emailVerified: true });
      res.sendStatus(200);
    } else {
      res.status(400).json({ message: "Invalid code" });
    }
  });

  app.post(api.auth.resend.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    const user = req.user as any;
    const newCode = Math.floor(100000 + Math.random() * 900000).toString();
    await storage.updateUser(user.id, { verificationCode: newCode });
    await sendVerificationEmail(user.email, newCode);
    res.sendStatus(200);
  });

  app.post(api.auth.requestPasswordReset.path, async (req, res) => {
    try {
      const { email } = api.auth.requestPasswordReset.input.parse(req.body);
      const user = await storage.getUserByEmail(email);
      if (!user) {
        // Don't reveal if email exists
        return res.sendStatus(200);
      }
      
      const resetCode = Math.floor(100000 + Math.random() * 900000).toString();
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + 1);
      
      await storage.updateUser(user.id, {
        resetCode,
        resetCodeExpires: expiresAt,
      });
      
      await sendPasswordResetEmail(user.email, resetCode);
      res.sendStatus(200);
    } catch (err) {
      if (err instanceof z.ZodError) {
        res.status(400).json({ message: err.errors[0].message });
      } else {
        res.status(500).json({ message: "Failed to send reset email" });
      }
    }
  });

  app.post(api.auth.resetPassword.path, async (req, res) => {
    try {
      const { code, newPassword } = api.auth.resetPassword.input.parse(req.body);
      const foundUsers = await db.select().from(users)
        .where(eq(users.resetCode, code));
      
      const user = foundUsers[0];
      if (!user || !user.resetCodeExpires || new Date(user.resetCodeExpires) < new Date()) {
        return res.status(400).json({ message: "Invalid or expired reset code" });
      }
      
      const hashedPassword = await hashPassword(newPassword);
      await storage.updateUser(user.id, {
        password: hashedPassword,
        resetCode: null,
        resetCodeExpires: null,
      });
      
      res.sendStatus(200);
    } catch (err) {
      if (err instanceof z.ZodError) {
        res.status(400).json({ message: err.errors[0].message });
      } else {
        res.status(500).json({ message: "Failed to reset password" });
      }
    }
  });

  app.post(api.auth.logout.path, (req, res, next) => {
    req.logout((err) => {
      if (err) return next(err);
      res.sendStatus(200);
    });
  });

  app.get(api.auth.me.path, (req, res) => {
    if (req.isAuthenticated()) {
      res.json(req.user);
    } else {
      res.status(200).json(null);
    }
  });

  // Settings Routes
  app.patch(api.settings.updateProfile.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    try {
      const updates = api.settings.updateProfile.input.parse(req.body);
      const updatedUser = await storage.updateUser((req.user as any).id, updates);
      res.json(updatedUser);
    } catch (err) {
       res.status(400).json({ message: "Invalid updates" });
    }
  });

  app.patch(api.settings.updatePassword.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    const { currentPassword, newPassword } = api.settings.updatePassword.input.parse(req.body);
    const user = req.user as any;
    
    if (!(await comparePasswords(currentPassword, user.password))) {
      return res.status(400).json({ message: "Incorrect current password" });
    }
    
    const hashedPassword = await hashPassword(newPassword);
    await storage.updateUser(user.id, { password: hashedPassword });
    res.sendStatus(200);
  });

  // User Routes
  app.get(api.users.get.path, async (req, res) => {
    const user = await storage.getUserByUsername(req.params.username);
    if (!user) return res.status(404).json({ message: "User not found" });
    
    const stats = await storage.getUserStats(user.id);
    res.json({ ...user, ...stats });
  });

  app.post(api.users.follow.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    const user = await storage.getUser(Number(req.params.id));
    if (!user) return res.status(404).json({ message: "User not found" });
    
    await storage.followUser((req.user as any).id, user.id);
    res.sendStatus(200);
  });

  app.get(api.users.leaderboard.path, async (req, res) => {
    const users = await storage.getLeaderboard();
    res.json(users);
  });

  // Post Routes
  app.get(api.posts.list.path, async (req, res) => {
    const posts = await storage.getPosts();
    res.json(posts);
  });

  app.post(api.posts.create.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    try {
      const input = api.posts.create.input.parse(req.body);
      const post = await storage.createPost({
        ...input,
        userId: (req.user as any).id,
      });
      res.status(201).json(post);
    } catch (err) {
      if (err instanceof z.ZodError) {
        res.status(400).json({ message: err.errors[0].message });
      } else {
        throw err;
      }
    }
  });

  app.post(api.posts.like.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    await storage.toggleLike((req.user as any).id, Number(req.params.id));
    res.sendStatus(200);
  });

  app.post(api.posts.share.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    await storage.sharePost(Number(req.params.id), (req.user as any).id);
    res.sendStatus(200);
  });

  // Comments Routes
  app.get(api.comments.list.path, async (req, res) => {
    const postId = Number(req.params.id);
    const comments = await storage.getComments(postId);
    res.json(comments);
  });

  app.post(api.comments.create.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    try {
      const { content, parentId } = api.comments.create.input.parse(req.body);
      const comment = await storage.createComment(Number(req.params.id), (req.user as any).id, content, parentId);
      res.status(201).json(comment);
    } catch (err) {
      if (err instanceof z.ZodError) {
        res.status(400).json({ message: err.errors[0].message });
      } else {
        res.status(500).json({ message: "Failed to create comment" });
      }
    }
  });

  app.patch(api.comments.update.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    try {
      const { content } = api.comments.update.input.parse(req.body);
      const comment = await storage.updateComment(Number(req.params.id), (req.user as any).id, content);
      res.json(comment);
    } catch (err) {
      if (err instanceof z.ZodError) {
        res.status(400).json({ message: err.errors[0].message });
      } else {
        res.status(500).json({ message: "Failed to update comment" });
      }
    }
  });

  app.delete(api.comments.delete.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    try {
      await storage.deleteComment(Number(req.params.id), (req.user as any).id);
      res.sendStatus(200);
    } catch (err) {
      res.status(500).json({ message: "Failed to delete comment" });
    }
  });

  // Reactions Routes
  app.post(api.reactions.toggle.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    try {
      const { postId, commentId, type } = api.reactions.toggle.input.parse(req.body);
      await storage.toggleReaction((req.user as any).id, postId, commentId, type);
      res.sendStatus(200);
    } catch (err) {
      if (err instanceof z.ZodError) {
        res.status(400).json({ message: err.errors[0].message });
      } else {
        res.status(500).json({ message: "Failed to toggle reaction" });
      }
    }
  });

  app.get(api.reactions.get.path, async (req, res) => {
    const postId = Number(req.params.id);
    const reactions = await storage.getReactions(postId);
    // TODO: Add userReaction based on authenticated user
    res.json(reactions);
  });

  // Languages Routes
  app.get(api.languages.list.path, async (req, res) => {
    const languages = await storage.getAllLanguages();
    res.json(languages);
  });

  app.get(api.languages.getQuestions.path, async (req, res) => {
    const languageId = Number(req.params.id);
    const questions = await storage.getQuizQuestions(languageId);
    res.json(questions);
  });

  // Badges Routes
  app.get(api.badges.getUserBadges.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    const badges = await storage.getUserBadges((req.user as any).id);
    res.json(badges);
  });

  // Quiz Routes
  app.post(api.quiz.submit.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Unauthorized" });
    try {
      const { languageId, answers } = api.quiz.submit.input.parse(req.body);
      const result = await storage.submitQuiz((req.user as any).id, languageId, answers);
      res.json(result);
    } catch (err) {
      if (err instanceof z.ZodError) {
        res.status(400).json({ message: err.errors[0].message });
      } else {
        res.status(500).json({ message: "Failed to submit quiz" });
      }
    }
  });

  return httpServer;
}
