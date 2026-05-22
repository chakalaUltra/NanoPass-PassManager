import { useState } from "react";
import { useRoute, useLocation } from "wouter";
import {
  useGetCredential,
  getGetCredentialQueryKey,
  useUpdateCredential,
  useDeleteCredential,
  getListCredentialsQueryKey,
  getGetVaultStatsQueryKey,
  getGetRecentCredentialsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/Layout";
import { useRequireAuth } from "@/lib/auth";
import { StrengthBadge } from "@/components/StrengthBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import {
  ArrowLeft,
  Copy,
  Eye,
  EyeOff,
  Star,
  Trash2,
  ExternalLink,
  Check,
  Pencil,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormField, FormItem, FormLabel, FormControl } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

const schema = z.object({
  siteName: z.string().min(1),
  siteUrl: z.string().optional(),
  username: z.string().min(1),
  password: z.string().min(1),
  category: z.string().optional(),
  notes: z.string().optional(),
});
type FormValues = z.infer<typeof schema>;

const CATEGORIES = ["Social", "Work", "Finance", "Entertainment", "Shopping", "Other"];

export default function CredentialDetailPage() {
  useRequireAuth();
  const [, params] = useRoute("/vault/:id");
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const id = Number(params?.id);

  const [showPassword, setShowPassword] = useState(false);
  const [editing, setEditing] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const { data: cred, isLoading } = useGetCredential(id, {
    query: { enabled: !!id, queryKey: getGetCredentialQueryKey(id) },
  });

  const updateCredential = useUpdateCredential();
  const deleteCredential = useDeleteCredential();

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      siteName: cred?.siteName ?? "",
      siteUrl: cred?.siteUrl ?? "",
      username: cred?.username ?? "",
      password: cred?.password ?? "",
      category: cred?.category ?? "",
      notes: cred?.notes ?? "",
    },
    values: {
      siteName: cred?.siteName ?? "",
      siteUrl: cred?.siteUrl ?? "",
      username: cred?.username ?? "",
      password: cred?.password ?? "",
      category: cred?.category ?? "",
      notes: cred?.notes ?? "",
    },
  });

  async function copyField(text: string, field: string) {
    await navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
    toast({ title: `${field} copied` });
  }

  function handleToggleFavorite() {
    if (!cred) return;
    updateCredential.mutate(
      { id, data: { isFavorite: !cred.isFavorite } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetCredentialQueryKey(id) });
          queryClient.invalidateQueries({ queryKey: getListCredentialsQueryKey() });
        },
      }
    );
  }

  function handleDelete() {
    if (!confirm(`Delete "${cred?.siteName}"?`)) return;
    deleteCredential.mutate(
      { id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListCredentialsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetVaultStatsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetRecentCredentialsQueryKey() });
          setLocation("/vault");
        },
      }
    );
  }

  function onSubmit(values: FormValues) {
    updateCredential.mutate(
      { id, data: { ...values, category: values.category || undefined, notes: values.notes || undefined, siteUrl: values.siteUrl || undefined } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetCredentialQueryKey(id) });
          queryClient.invalidateQueries({ queryKey: getListCredentialsQueryKey() });
          setEditing(false);
          toast({ title: "Credential updated" });
        },
      }
    );
  }

  if (isLoading) {
    return (
      <Layout>
        <div className="p-6 max-w-2xl mx-auto space-y-4">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-40 w-full rounded-xl" />
        </div>
      </Layout>
    );
  }

  if (!cred) {
    return (
      <Layout>
        <div className="p-6 text-center text-muted-foreground">Credential not found.</div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="p-6 max-w-2xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <button
            onClick={() => setLocation("/vault")}
            className="p-1.5 rounded hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="flex-1">
            <h1 className="text-lg font-semibold text-foreground tracking-tight">{cred.siteName}</h1>
            <div className="flex items-center gap-2 mt-0.5">
              {cred.category && (
                <span className="text-xs text-muted-foreground bg-secondary px-2 py-0.5 rounded">{cred.category}</span>
              )}
              <StrengthBadge strength={cred.passwordStrength} />
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={handleToggleFavorite}
              className={cn("p-2 rounded hover:bg-secondary transition-colors", cred.isFavorite ? "text-amber-400" : "text-muted-foreground")}
            >
              <Star className="w-4 h-4" fill={cred.isFavorite ? "currentColor" : "none"} />
            </button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setEditing(e => !e)}
            >
              <Pencil className="w-3.5 h-3.5 mr-1.5" />
              {editing ? "Cancel" : "Edit"}
            </Button>
            <Button variant="destructive" size="sm" onClick={handleDelete}>
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>

        {editing ? (
          <div className="bg-card border border-card-border rounded-xl p-5">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <FormField control={form.control} name="siteName" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs text-muted-foreground">Site name</FormLabel>
                      <FormControl><Input className="bg-secondary border-input" {...field} /></FormControl>
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="category" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs text-muted-foreground">Category</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger className="bg-secondary border-input">
                            <SelectValue placeholder="Select" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent className="bg-card border-card-border">
                          {CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </FormItem>
                  )} />
                </div>
                <FormField control={form.control} name="siteUrl" render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs text-muted-foreground">URL</FormLabel>
                    <FormControl><Input className="bg-secondary border-input font-mono text-sm" {...field} /></FormControl>
                  </FormItem>
                )} />
                <FormField control={form.control} name="username" render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs text-muted-foreground">Username</FormLabel>
                    <FormControl><Input className="bg-secondary border-input font-mono text-sm" {...field} /></FormControl>
                  </FormItem>
                )} />
                <FormField control={form.control} name="password" render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs text-muted-foreground">Password</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Input type={showPassword ? "text" : "password"} className="bg-secondary border-input font-mono text-sm pr-9" {...field} />
                        <button type="button" onClick={() => setShowPassword(s => !s)} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground">
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </FormControl>
                  </FormItem>
                )} />
                <FormField control={form.control} name="notes" render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs text-muted-foreground">Notes</FormLabel>
                    <FormControl><Textarea className="bg-secondary border-input text-sm resize-none h-20" {...field} /></FormControl>
                  </FormItem>
                )} />
                <Button type="submit" className="w-full" disabled={updateCredential.isPending}>
                  {updateCredential.isPending ? "Saving..." : "Save changes"}
                </Button>
              </form>
            </Form>
          </div>
        ) : (
          <div className="space-y-3">
            {cred.siteUrl && (
              <div className="bg-card border border-card-border rounded-xl px-4 py-3 flex items-center justify-between">
                <div>
                  <div className="text-xs text-muted-foreground mb-1">Website</div>
                  <div className="text-sm font-mono text-foreground">{cred.siteUrl}</div>
                </div>
                <a href={cred.siteUrl.startsWith("http") ? cred.siteUrl : `https://${cred.siteUrl}`} target="_blank" rel="noopener noreferrer"
                  className="p-2 rounded hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors">
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            )}

            <div className="bg-card border border-card-border rounded-xl px-4 py-3 flex items-center justify-between">
              <div>
                <div className="text-xs text-muted-foreground mb-1">Username</div>
                <div className="text-sm font-mono text-foreground">{cred.username}</div>
              </div>
              <button
                data-testid="button-copy-username"
                onClick={() => copyField(cred.username, "Username")}
                className="p-2 rounded hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
              >
                {copiedField === "Username" ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>

            <div className="bg-card border border-card-border rounded-xl px-4 py-3 flex items-center justify-between">
              <div className="flex-1 min-w-0">
                <div className="text-xs text-muted-foreground mb-1">Password</div>
                <div className="text-sm font-mono text-foreground tracking-wider truncate">
                  {showPassword ? cred.password : "•".repeat(Math.min(cred.password.length, 20))}
                </div>
              </div>
              <div className="flex items-center gap-1 ml-2">
                <button
                  data-testid="button-toggle-password"
                  onClick={() => setShowPassword(s => !s)}
                  className="p-2 rounded hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
                <button
                  data-testid="button-copy-password"
                  onClick={() => copyField(cred.password, "Password")}
                  className="p-2 rounded hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
                >
                  {copiedField === "Password" ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {cred.notes && (
              <div className="bg-card border border-card-border rounded-xl px-4 py-3">
                <div className="text-xs text-muted-foreground mb-1">Notes</div>
                <div className="text-sm text-foreground whitespace-pre-wrap">{cred.notes}</div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-card border border-card-border rounded-xl px-4 py-3">
                <div className="text-xs text-muted-foreground mb-1">Added</div>
                <div className="text-sm text-foreground">{new Date(cred.createdAt).toLocaleDateString()}</div>
              </div>
              <div className="bg-card border border-card-border rounded-xl px-4 py-3">
                <div className="text-xs text-muted-foreground mb-1">Updated</div>
                <div className="text-sm text-foreground">{new Date(cred.updatedAt).toLocaleDateString()}</div>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
