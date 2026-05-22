import { Router } from "express";
import { db, credentialsTable } from "@workspace/db";
import { eq, and, or, ilike } from "drizzle-orm";
import { CreateCredentialBody, UpdateCredentialBody, ListCredentialsQueryParams, GetCredentialParams, UpdateCredentialParams, DeleteCredentialParams } from "@workspace/api-zod";
import { encryptPassword, decryptPassword, assessPasswordStrength } from "../lib/crypto";

const router = Router();

function requireAuth(req: any, res: any, next: any) {
  if (!req.session.userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  next();
}

router.use(requireAuth);

router.get("/", async (req, res) => {
  const query = ListCredentialsQueryParams.safeParse(req.query);
  const userId = req.session.userId!;

  let results = await db.select().from(credentialsTable).where(eq(credentialsTable.userId, userId));

  if (query.success && query.data.search) {
    const term = query.data.search.toLowerCase();
    results = results.filter(c =>
      c.siteName.toLowerCase().includes(term) ||
      c.username.toLowerCase().includes(term) ||
      (c.siteUrl?.toLowerCase().includes(term) ?? false)
    );
  }

  if (query.success && query.data.category) {
    results = results.filter(c => c.category === query.data.category);
  }

  res.json(results.map(c => ({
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
  })));
});

router.post("/", async (req, res) => {
  const parsed = CreateCredentialBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }
  const { siteName, siteUrl, username, password, category, notes, isFavorite } = parsed.data;
  const userId = req.session.userId!;

  const { encrypted, iv } = encryptPassword(password);
  const strength = assessPasswordStrength(password);

  const [credential] = await db.insert(credentialsTable).values({
    userId,
    siteName,
    siteUrl: siteUrl ?? null,
    username,
    encryptedPassword: encrypted,
    iv,
    category: category ?? null,
    notes: notes ?? null,
    isFavorite: isFavorite ?? false,
    passwordStrength: strength,
  }).returning();

  res.status(201).json({
    id: credential.id,
    siteName: credential.siteName,
    siteUrl: credential.siteUrl,
    username: credential.username,
    category: credential.category,
    notes: credential.notes,
    isFavorite: credential.isFavorite,
    passwordStrength: credential.passwordStrength,
    createdAt: credential.createdAt.toISOString(),
    updatedAt: credential.updatedAt.toISOString(),
  });
});

router.get("/:id", async (req, res) => {
  const params = GetCredentialParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const userId = req.session.userId!;

  const [credential] = await db.select().from(credentialsTable)
    .where(and(eq(credentialsTable.id, params.data.id), eq(credentialsTable.userId, userId)))
    .limit(1);

  if (!credential) {
    res.status(404).json({ error: "Not found" });
    return;
  }

  const password = decryptPassword(credential.encryptedPassword, credential.iv);

  res.json({
    id: credential.id,
    siteName: credential.siteName,
    siteUrl: credential.siteUrl,
    username: credential.username,
    password,
    category: credential.category,
    notes: credential.notes,
    isFavorite: credential.isFavorite,
    passwordStrength: credential.passwordStrength,
    createdAt: credential.createdAt.toISOString(),
    updatedAt: credential.updatedAt.toISOString(),
  });
});

router.patch("/:id", async (req, res) => {
  const params = UpdateCredentialParams.safeParse({ id: Number(req.params.id) });
  const body = UpdateCredentialBody.safeParse(req.body);
  if (!params.success || !body.success) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }
  const userId = req.session.userId!;

  const [existing] = await db.select().from(credentialsTable)
    .where(and(eq(credentialsTable.id, params.data.id), eq(credentialsTable.userId, userId)))
    .limit(1);

  if (!existing) {
    res.status(404).json({ error: "Not found" });
    return;
  }

  const updates: Record<string, any> = {};
  const d = body.data;
  if (d.siteName !== undefined) updates.siteName = d.siteName;
  if (d.siteUrl !== undefined) updates.siteUrl = d.siteUrl;
  if (d.username !== undefined) updates.username = d.username;
  if (d.password !== undefined) {
    const { encrypted, iv } = encryptPassword(d.password);
    updates.encryptedPassword = encrypted;
    updates.iv = iv;
    updates.passwordStrength = assessPasswordStrength(d.password);
  }
  if (d.category !== undefined) updates.category = d.category;
  if (d.notes !== undefined) updates.notes = d.notes;
  if (d.isFavorite !== undefined) updates.isFavorite = d.isFavorite;

  const [updated] = await db.update(credentialsTable)
    .set(updates)
    .where(eq(credentialsTable.id, params.data.id))
    .returning();

  res.json({
    id: updated.id,
    siteName: updated.siteName,
    siteUrl: updated.siteUrl,
    username: updated.username,
    category: updated.category,
    notes: updated.notes,
    isFavorite: updated.isFavorite,
    passwordStrength: updated.passwordStrength,
    createdAt: updated.createdAt.toISOString(),
    updatedAt: updated.updatedAt.toISOString(),
  });
});

router.delete("/:id", async (req, res) => {
  const params = DeleteCredentialParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const userId = req.session.userId!;

  const [existing] = await db.select().from(credentialsTable)
    .where(and(eq(credentialsTable.id, params.data.id), eq(credentialsTable.userId, userId)))
    .limit(1);

  if (!existing) {
    res.status(404).json({ error: "Not found" });
    return;
  }

  await db.delete(credentialsTable).where(eq(credentialsTable.id, params.data.id));
  res.json({ success: true });
});

export default router;
