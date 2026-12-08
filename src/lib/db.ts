/**
 * Prisma database adapter (MySQL / XAMPP)
 *
 * Replaces the in-memory adapter with real Prisma calls against MySQL.
 * All exported function signatures stay the same so API routes keep working;
 * every function is now async and must be awaited by callers.
 *
 * Setup:
 *   1. Start MySQL in XAMPP, create database `movie_app`
 *      (import database.sql via phpMyAdmin, or run `npx prisma migrate dev`).
 *   2. Set DATABASE_URL in .env  ->  mysql://root:@127.0.0.1:3306/movie_app
 *   3. npm install
 *   4. npx prisma generate
 */

import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { makeToken } from "@/lib/auth";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import type {
  User,
  RegisterInput,
  LoginInput,
  Movie,
  MovieInput,
  MovieFilters,
  Prediction,
  MoviePredictionInput,
  MLModel,
  DashboardStats,
  PredictionResultLabel,
  UserRole,
  PredictionFactor,
  AdminStats,
} from "@/types";

const SALT_ROUNDS = 10;

// ---------------------------------------------------------------------------
// Mappers: Prisma (Date / Json) -> app types (ISO strings / arrays)
// ---------------------------------------------------------------------------

function toUser(u: Prisma.UserGetPayload<{}>): User {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    passwordHash: u.passwordHash,
    role: u.role as UserRole,
    isActive: u.isActive,
    emailVerified: u.emailVerified,
    emailVerifiedAt: u.emailVerifiedAt ? u.emailVerifiedAt.toISOString() : null,
    createdAt: u.createdAt.toISOString(),
  };
}

function toMovie(m: Prisma.MovieGetPayload<{}>): Movie {
  return {
    id: m.id,
    userId: m.userId,
    title: m.title,
    description: m.description ?? null,
    genre: (m.genre as unknown as string[]) ?? [],
    budget: m.budget,
    duration: m.duration,
    releaseDate: m.releaseDate.toISOString(),
    language: m.language,
    country: m.country,
    rating: m.rating ?? null,
    cast: (m.cast as unknown as string[]) ?? [],
    director: m.director ?? null,
    productionCompany: m.productionCompany ?? null,
    actorScore: m.actorScore ?? null,
    actualRevenue: m.actualRevenue ?? null,
    createdAt: m.createdAt.toISOString(),
    updatedAt: m.updatedAt.toISOString(),
  };
}

function toPrediction(p: Prisma.PredictionGetPayload<{}>): Prediction {
  return {
    id: p.id,
    userId: p.userId,
    movieId: p.movieId,
    modelId: p.modelId,
    result: p.result as PredictionResultLabel,
    probability: p.probability ?? null,
    successScore: p.successScore ?? null,
    confidence: p.confidence ?? null,
    factors: (p.factors as PredictionFactor[] | null) ?? null,
    predictedAt: p.predictedAt.toISOString(),
    inputSnapshot: p.inputSnapshot as unknown as MoviePredictionInput,
  };
}

function toMLModel(m: Prisma.MLModelGetPayload<{}>): MLModel {
  return {
    id: m.id,
    name: m.name,
    version: m.version,
    algorithm: m.algorithm,
    evaluationScore: m.evaluationScore ?? null,
    status: m.status as "TRAINING" | "ACTIVE" | "DEPRECATED",
    createdAt: m.createdAt.toISOString(),
  };
}

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

export async function findUserByEmail(email: string): Promise<User | undefined> {
  const u = await prisma.user.findUnique({ where: { email } });
  return u ? toUser(u) : undefined;
}

export async function findUserById(id: string): Promise<User | undefined> {
  const u = await prisma.user.findUnique({ where: { id } });
  return u ? toUser(u) : undefined;
}

async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export async function createUser(input: RegisterInput): Promise<User> {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) {
    const err: any = new Error("Email already in use");
    err.status = 409;
    throw err;
  }

  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);
  // First registered user becomes ADMIN, the rest become USER
  const userCount = await prisma.user.count();
  const role: UserRole = userCount === 0 ? "ADMIN" : "USER";

  const u = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      passwordHash,
      role,
      emailVerified: false,
    },
  });
  return toUser(u);
}

/**
 * Generate a cryptographically secure verification token and store its hash.
 * Returns the plaintext token (only sent via email, never stored).
 */
export async function createVerificationToken(userId: string): Promise<string> {
  const token = crypto.randomBytes(32).toString("hex");
  const tokenHash = await bcrypt.hash(token, SALT_ROUNDS);
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

  // Invalidate any existing unused tokens for this user
  await prisma.verificationToken.updateMany({
    where: { userId, usedAt: null },
    data: { usedAt: new Date() },
  });

  await prisma.verificationToken.create({
    data: {
      userId,
      tokenHash,
      expiresAt,
    },
  });

  return token;
}

/**
 * Verify an email verification token.
 * Returns the user if valid, or throws an error.
 */
export async function verifyEmailToken(token: string): Promise<User> {
  const tokens = await prisma.verificationToken.findMany({
    where: { usedAt: null },
  });

  // Find matching token by comparing hashes (bcrypt compare)
  let matchedToken: typeof tokens[number] | null = null;
  for (const t of tokens) {
    const valid = await bcrypt.compare(token, t.tokenHash);
    if (valid) {
      matchedToken = t;
      break;
    }
  }

  if (!matchedToken) {
    const err: any = new Error("Invalid or already used verification token");
    err.status = 400;
    throw err;
  }

  if (new Date(matchedToken.expiresAt) < new Date()) {
    const err: any = new Error("Verification token has expired");
    err.status = 400;
    throw err;
  }

  // Mark token as used
  await prisma.verificationToken.update({
    where: { id: matchedToken.id },
    data: { usedAt: new Date() },
  });

  // Mark user email as verified
  const user = await prisma.user.update({
    where: { id: matchedToken.userId },
    data: {
      emailVerified: true,
      emailVerifiedAt: new Date(),
    },
  });

  return toUser(user);
}

/**
 * Generate a password reset token and store its hash.
 * Returns the plaintext token (only sent via email).
 */
export async function createPasswordResetToken(userId: string): Promise<string> {
  const token = crypto.randomBytes(32).toString("hex");
  const tokenHash = await bcrypt.hash(token, SALT_ROUNDS);
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

  // Invalidate any existing unused tokens for this user
  await prisma.passwordResetToken.updateMany({
    where: { userId, usedAt: null },
    data: { usedAt: new Date() },
  });

  await prisma.passwordResetToken.create({
    data: {
      userId,
      tokenHash,
      expiresAt,
    },
  });

  return token;
}

/**
 * Verify a password reset token.
 * Returns the user if valid, or throws an error.
 */
export async function verifyPasswordResetToken(token: string): Promise<User> {
  const tokens = await prisma.passwordResetToken.findMany({
    where: { usedAt: null },
  });

  let matchedToken: typeof tokens[number] | null = null;
  for (const t of tokens) {
    const valid = await bcrypt.compare(token, t.tokenHash);
    if (valid) {
      matchedToken = t;
      break;
    }
  }

  if (!matchedToken) {
    const err: any = new Error("Invalid or already used reset token");
    err.status = 400;
    throw err;
  }

  if (new Date(matchedToken.expiresAt) < new Date()) {
    const err: any = new Error("Password reset token has expired");
    err.status = 400;
    throw err;
  }

  // Mark token as used
  await prisma.passwordResetToken.update({
    where: { id: matchedToken.id },
    data: { usedAt: new Date() },
  });

  const user = await prisma.user.findUnique({
    where: { id: matchedToken.userId },
  });
  if (!user) {
    const err: any = new Error("User not found");
    err.status = 404;
    throw err;
  }

  return toUser(user);
}

/**
 * Update a user's password and invalidate all their reset tokens.
 */
export async function updateUserPassword(userId: string, newPassword: string): Promise<void> {
  const passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);

  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash },
  });

  // Invalidate all unused reset tokens for this user
  await prisma.passwordResetToken.updateMany({
    where: { userId, usedAt: null },
    data: { usedAt: new Date() },
  });
}

export async function authenticateUser(input: LoginInput): Promise<{ user: User; token: string }> {
  const u = await prisma.user.findUnique({ where: { email: input.email } });
  if (!u || !(await verifyPassword(input.password, u.passwordHash))) {
    const err: any = new Error("Invalid email or password");
    err.status = 401;
    throw err;
  }

  if (!u.emailVerified) {
    const err: any = new Error("Please verify your email address before logging in.");
    err.status = 403;
    err.code = "EMAIL_NOT_VERIFIED";
    throw err;
  }

  const user = toUser(u);
  const token = makeToken({ id: user.id, email: user.email, role: user.role });
  return { user, token };
}

export async function getAllUsers(): Promise<Omit<User, "passwordHash">[]> {
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      emailVerified: true,
      emailVerifiedAt: true,
      createdAt: true,
    },
  });
  return users.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role as UserRole,
    isActive: u.isActive,
    emailVerified: u.emailVerified,
    emailVerifiedAt: u.emailVerifiedAt ? u.emailVerifiedAt.toISOString() : null,
    createdAt: u.createdAt.toISOString(),
  }));
}

// ---------------------------------------------------------------------------
// Movies
// ---------------------------------------------------------------------------

export async function createMovie(userId: string, input: MovieInput): Promise<Movie> {
  const m = await prisma.movie.create({
    data: {
      userId,
      title: input.title,
      description: input.description ?? null,
      genre: input.genre as unknown as Prisma.InputJsonValue,
      budget: input.budget,
      duration: input.duration,
      releaseDate: new Date(input.releaseDate),
      language: input.language,
      country: input.country,
      rating: input.rating ?? null,
      cast: input.cast as unknown as Prisma.InputJsonValue,
      director: input.director ?? null,
      productionCompany: input.productionCompany ?? null,
      actorScore: input.actorScore ?? null,
      actualRevenue: null,
    },
  });
  return toMovie(m);
}

export async function getMovies(filters: MovieFilters = {}): Promise<Movie[]> {
  const where: Prisma.MovieWhereInput = {};

  if (filters.search) {
    const q = filters.search;
    // MySQL collation (utf8mb4_unicode_ci) is case-insensitive by default.
    where.OR = [
      { title: { contains: q } },
      { director: { contains: q } },
    ];
  }

  if (filters.minBudget != null || filters.maxBudget != null) {
    where.budget = {};
    if (filters.minBudget != null) {
      (where.budget as Prisma.FloatFilter).gte = filters.minBudget;
    }
    if (filters.maxBudget != null) {
      (where.budget as Prisma.FloatFilter).lte = filters.maxBudget;
    }
  }

  const movies = await prisma.movie.findMany({
    where,
    orderBy: { createdAt: "desc" },
  });

  const result = movies.map(toMovie);

  // MySQL JSON columns can't be filtered with contains portably, so filter
  // genre in-memory after fetching.
  if (filters.genre) {
    return result.filter((m) => m.genre.includes(filters.genre!));
  }

  return result;
}

export async function getMovieById(id: string): Promise<Movie | undefined> {
  const m = await prisma.movie.findUnique({ where: { id } });
  return m ? toMovie(m) : undefined;
}

export async function updateMovie(id: string, input: Partial<MovieInput>): Promise<Movie | null> {
  const data: Prisma.MovieUpdateInput = {};
  if (input.title != null) data.title = input.title;
  if (input.description != null) data.description = input.description;
  if (input.genre != null) data.genre = input.genre as unknown as Prisma.InputJsonValue;
  if (input.budget != null) data.budget = input.budget;
  if (input.duration != null) data.duration = input.duration;
  if (input.releaseDate != null) data.releaseDate = new Date(input.releaseDate);
  if (input.language != null) data.language = input.language;
  if (input.country != null) data.country = input.country;
  if (input.rating != null) data.rating = input.rating;
  if (input.cast != null) data.cast = input.cast as unknown as Prisma.InputJsonValue;
  if (input.director != null) data.director = input.director;
  if (input.productionCompany != null) data.productionCompany = input.productionCompany;
  if (input.actorScore != null) data.actorScore = input.actorScore;

  try {
    const m = await prisma.movie.update({ where: { id }, data });
    return toMovie(m);
  } catch (err: any) {
    if (err.code === "P2025") return null; // record not found
    throw err;
  }
}

export async function deleteMovie(id: string): Promise<boolean> {
  try {
    await prisma.movie.delete({ where: { id } });
    return true; // related predictions are removed by ON DELETE CASCADE on the DB
  } catch (err: any) {
    if (err.code === "P2025") return false;
    throw err;
  }
}

export async function getMoviesByUser(userId: string): Promise<Movie[]> {
  const movies = await prisma.movie.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });
  return movies.map(toMovie);
}

// ---------------------------------------------------------------------------
// Predictions
// ---------------------------------------------------------------------------

export async function createPrediction(
  userId: string,
  movieId: string,
  modelId: string,
  data: {
    result: PredictionResultLabel;
    probability?: number | null;
    successScore?: number | null;
    confidence?: number | null;
    factors?: PredictionFactor[] | null;
    inputSnapshot: MoviePredictionInput;
  }
): Promise<Prediction> {
  const p = await prisma.prediction.create({
    data: {
      userId,
      movieId,
      modelId,
      result: data.result,
      probability: data.probability ?? null,
      successScore: data.successScore ?? null,
      confidence: data.confidence ?? null,
      factors: (data.factors as unknown as Prisma.InputJsonValue) ?? Prisma.DbNull,
      inputSnapshot: data.inputSnapshot as unknown as Prisma.InputJsonValue,
      predictedAt: new Date(),
    },
  });
  return toPrediction(p);
}

export async function getPredictions(userId?: string): Promise<Prediction[]> {
  const predictions = await prisma.prediction.findMany({
    where: userId ? { userId } : {},
    orderBy: { predictedAt: "desc" },
  });
  return predictions.map(toPrediction);
}

export async function getPredictionById(id: string): Promise<Prediction | undefined> {
  const p = await prisma.prediction.findUnique({ where: { id } });
  return p ? toPrediction(p) : undefined;
}

export async function deletePrediction(id: string): Promise<boolean> {
  try {
    await prisma.prediction.delete({ where: { id } });
    return true;
  } catch (err: any) {
    if (err.code === "P2025") return false;
    throw err;
  }
}

// ---------------------------------------------------------------------------
// Dashboard stats
// ---------------------------------------------------------------------------

export async function getDashboardStats(userId?: string): Promise<DashboardStats> {
  const [userPredictions, userMovies] = await Promise.all([
    prisma.prediction.findMany({ where: userId ? { userId } : {} }),
    prisma.movie.findMany({ where: userId ? { userId } : {} }),
  ]);

  const successCount = userPredictions.filter((p) => p.result === "SUCCESS").length;
  const failureCount = userPredictions.filter((p) => p.result === "FAILURE").length;

  const distribution: { label: PredictionResultLabel; count: number }[] = [
    { label: "SUCCESS", count: successCount },
    { label: "FAILURE", count: failureCount },
  ];

  const recent = userPredictions
    .slice()
    .sort((a, b) => new Date(b.predictedAt).getTime() - new Date(a.predictedAt).getTime())
    .slice(0, 5)
    .map((p) => toPrediction(p));

  return {
    totalMovies: userMovies.length,
    totalPredictions: userPredictions.length,
    successCount,
    failureCount,
    recentPredictions: recent,
    resultsDistribution: distribution,
  };
}

// ---------------------------------------------------------------------------
// ML Models
// ---------------------------------------------------------------------------

export async function getMLModels(): Promise<MLModel[]> {
  const models = await prisma.mLModel.findMany({ orderBy: { createdAt: "desc" } });
  return models.map(toMLModel);
}

export async function getActiveMLModel(): Promise<MLModel | undefined> {
  const m = await prisma.mLModel.findFirst({ where: { status: "ACTIVE" } });
  return m ? toMLModel(m) : undefined;
}

// ---------------------------------------------------------------------------
// User management (Admin)
// ---------------------------------------------------------------------------

export async function updateUser(
  id: string,
  data: {
    name?: string;
    email?: string;
    role?: UserRole;
    isActive?: boolean;
    password?: string;
  }
): Promise<User | null> {
  const updateData: Prisma.UserUpdateInput = {};
  if (data.name != null) updateData.name = data.name;
  if (data.email != null) updateData.email = data.email;
  if (data.role != null) updateData.role = data.role;
  if (data.isActive != null) updateData.isActive = data.isActive;
  if (data.password != null) {
    updateData.passwordHash = await bcrypt.hash(data.password, SALT_ROUNDS);
  }

  try {
    const u = await prisma.user.update({ where: { id }, data: updateData });
    return toUser(u);
  } catch (err: any) {
    if (err.code === "P2025") return null;
    throw err;
  }
}

export async function deleteUser(id: string): Promise<boolean> {
  try {
    await prisma.user.delete({ where: { id } });
    return true; // movies and predictions are removed by ON DELETE CASCADE
  } catch (err: any) {
    if (err.code === "P2025") return false;
    throw err;
  }
}

export async function getUserWithStats(id: string): Promise<{
  user: User;
  stats: DashboardStats;
} | null> {
  const [user, stats] = await Promise.all([
    prisma.user.findUnique({ where: { id } }),
    getDashboardStats(id),
  ]);
  if (!user) return null;
  return { user: toUser(user), stats };
}

// ---------------------------------------------------------------------------
// Admin global statistics
// ---------------------------------------------------------------------------

export async function getAdminStats(): Promise<AdminStats> {
  const [users, movies, predictions] = await Promise.all([
    prisma.user.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.movie.findMany(),
    prisma.prediction.findMany(),
  ]);

  const totalUsers = users.length;
  const activeUsers = users.filter((u) => u.isActive).length;
  const inactiveUsers = totalUsers - activeUsers;

  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const recentUsers = users.filter(
    (u) => new Date(u.createdAt) >= thirtyDaysAgo
  ).length;

  const totalSuccess = predictions.filter((p) => p.result === "SUCCESS").length;
  const totalFailure = predictions.filter((p) => p.result === "FAILURE").length;

  // User growth by month (last 6 months)
  const userGrowth: { month: string; count: number }[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    d.setDate(1);
    d.setHours(0, 0, 0, 0);
    const nextMonth = new Date(d);
    nextMonth.setMonth(nextMonth.getMonth() + 1);

    const count = users.filter(
      (u) => new Date(u.createdAt) >= d && new Date(u.createdAt) < nextMonth
    ).length;
    userGrowth.push({ month: d.toLocaleDateString("en-US", { month: "short" }), count });
  }

  return {
    totalUsers,
    activeUsers,
    inactiveUsers,
    recentUsers,
    totalMovies: movies.length,
    totalPredictions: predictions.length,
    totalSuccess,
    totalFailure,
    userGrowth,
  };
}
