import { Router } from "express";
import { db, credentialsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import crypto from "crypto";
import { assessPasswordStrength } from "../lib/crypto";

const router = Router();

function requireAuth(req: any, res: any, next: any) {
  if (!req.session.userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  next();
}

router.get("/stats", requireAuth, async (req, res) => {
  const userId = req.session.userId!;
  const all = await db.select().from(credentialsTable).where(eq(credentialsTable.userId, userId));

  const favorites = all.filter(c => c.isFavorite).length;
  const categorySet = new Set(all.map(c => c.category).filter(Boolean));
  const weakPasswords = all.filter(c => c.passwordStrength === "weak" || c.passwordStrength === "fair").length;

  const categoryBreakdown: Record<string, number> = {};
  for (const c of all) {
    const cat = c.category ?? "Uncategorized";
    categoryBreakdown[cat] = (categoryBreakdown[cat] ?? 0) + 1;
  }

  res.json({
    totalCredentials: all.length,
    favorites,
    categories: categorySet.size,
    weakPasswords,
    reusedPasswords: 0,
    categoryBreakdown: Object.entries(categoryBreakdown).map(([category, count]) => ({ category, count })),
  });
});

router.get("/generate-password", (req, res) => {
  const length = Math.min(Math.max(Number(req.query.length) || 20, 8), 64);
  const useSymbols = req.query.symbols !== "false";
  const useNumbers = req.query.numbers !== "false";
  const useUppercase = req.query.uppercase !== "false";

  let chars = "abcdefghijklmnopqrstuvwxyz";
  if (useUppercase) chars += "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  if (useNumbers) chars += "0123456789";
  if (useSymbols) chars += "!@#$%^&*()_+-=[]{}|;:,.<>?";

  let password = "";
  const array = new Uint8Array(length);
  crypto.getRandomValues(array);
  for (let i = 0; i < length; i++) {
    password += chars[array[i] % chars.length];
  }

  res.json({
    password,
    strength: assessPasswordStrength(password),
  });
});

router.get("/recent", requireAuth, async (req, res) => {
  const userId = req.session.userId!;
  const all = await db.select().from(credentialsTable).where(eq(credentialsTable.userId, userId));

  const recent = all
    .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
    .slice(0, 5)
    .map(c => ({
      id: c.id,
      siteName: c.siteName,
      siteUrl: c.siteUrl,
      username: c.username,
      category: c.category,
      notes: c.notes,
      isFavorite: c.isFavorite,
      passwordStrength: c.passwordStrength,
      createdAt: c.createdAt.toISOString(),
      updatedAt: c.updatedAt.toISOString(),
    }));

  res.json(recent);
});

export default router;
