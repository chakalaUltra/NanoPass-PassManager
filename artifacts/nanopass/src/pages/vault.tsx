import { useState } from "react";
import { Link, useLocation } from "wouter";
import {
  useListCredentials,
  getListCredentialsQueryKey,
  useDeleteCredential,
  useUpdateCredential,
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
  Plus,
  Search,
  Copy,
  Star,
  Trash2,
  ExternalLink,
  KeyRound,
  Globe,
} from "lucide-react";
import { AddCredentialDialog } from "@/components/AddCredentialDialog";
import { cn } from "@/lib/utils";

const CATEGORIES = ["All", "Social", "Work", "Finance", "Entertainment", "Shopping", "Other"];

function getFavicon(url: string | null | undefined) {
  if (!url) return null;
  try {
    const domain = new URL(url.startsWith("http") ? url : `https://${url}`).hostname;
    return `https://www.google.com/s2/favicons?domain=${domain}&sz=32`;
  } catch {
    return null;
  }
}

export default function VaultPage() {
  const { isLoading: authLoading } = useRequireAuth();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [addOpen, setAddOpen] = useState(false);
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const params = {
    search: search || undefined,
    category: category === "All" ? undefined : category,
  };

  const { data: credentials, isLoading } = useListCredentials(params, {
    query: { queryKey: getListCredentialsQueryKey(params) },
  });

  const deleteCredential = useDeleteCredential();
  const updateCredential = useUpdateCredential();

  function handleDelete(id: number, name: string) {
    if (!confirm(`Delete "${name}"?`)) return;
    deleteCredential.mutate(
      { id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListCredentialsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetVaultStatsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetRecentCredentialsQueryKey() });
          toast({ title: "Credential deleted" });
        },
      }
    );
  }

  function handleToggleFavorite(id: number, current: boolean) {
    updateCredential.mutate(
      { id, data: { isFavorite: !current } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListCredentialsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetVaultStatsQueryKey() });
        },
      }
    );
  }

  async function handleCopyUsername(username: string) {
    await navigator.clipboard.writeText(username);
    toast({ title: "Username copied" });
  }

  if (authLoading) return null;

  return (
    <Layout>
      <div className="p-6 max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-semibold text-foreground tracking-tight">Vault</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              {credentials?.length ?? 0} credential{credentials?.length !== 1 ? "s" : ""}
            </p>
          </div>
          <Button
            data-testid="button-add-credential"
            onClick={() => setAddOpen(true)}
            size="sm"
          >
            <Plus className="w-4 h-4 mr-1.5" />
            Add
          </Button>
        </div>

        <div className="flex gap-3 mb-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              data-testid="input-search"
              placeholder="Search vaults..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-9 bg-secondary border-input"
            />
          </div>
        </div>

        <div className="flex gap-1.5 mb-5 flex-wrap">
          {CATEGORIES.map(cat => (
            <button
              key={cat}
              data-testid={`filter-${cat.toLowerCase()}`}
              onClick={() => setCategory(cat)}
              className={cn(
                "px-3 py-1 rounded-full text-xs font-medium transition-colors",
                category === cat
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary text-muted-foreground hover:text-foreground"
              )}
            >
              {cat}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-16 w-full rounded-lg" />
            ))}
          </div>
        ) : credentials?.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-12 h-12 bg-secondary rounded-xl flex items-center justify-center mb-3">
              <KeyRound className="w-5 h-5 text-muted-foreground" />
            </div>
            <p className="text-sm font-medium text-muted-foreground">No credentials yet</p>
            <p className="text-xs text-muted-foreground/60 mt-1">Add your first password to get started</p>
            <Button size="sm" className="mt-4" onClick={() => setAddOpen(true)}>
              <Plus className="w-4 h-4 mr-1.5" />
              Add credential
            </Button>
          </div>
        ) : (
          <div className="space-y-2">
            {credentials?.map(cred => {
              const favicon = getFavicon(cred.siteUrl);
              return (
                <div
                  key={cred.id}
                  data-testid={`card-credential-${cred.id}`}
                  className="group bg-card border border-card-border rounded-lg px-4 py-3 flex items-center gap-3 hover:border-border/60 transition-colors"
                >
                  <div className="w-8 h-8 rounded-md bg-secondary flex items-center justify-center flex-shrink-0 overflow-hidden">
                    {favicon ? (
                      <img src={favicon} alt="" className="w-5 h-5" onError={e => { (e.target as HTMLImageElement).style.display = "none"; }} />
                    ) : (
                      <Globe className="w-4 h-4 text-muted-foreground" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0 cursor-pointer" onClick={() => setLocation(`/vault/${cred.id}`)}>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-foreground truncate">{cred.siteName}</span>
                      {cred.category && (
                        <span className="text-xs text-muted-foreground/60 bg-secondary px-1.5 py-0.5 rounded hidden sm:inline">
                          {cred.category}
                        </span>
                      )}
                      <StrengthBadge strength={cred.passwordStrength} />
                    </div>
                    <div className="text-xs text-muted-foreground font-mono truncate mt-0.5">{cred.username}</div>
                  </div>

                  <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      data-testid={`button-copy-username-${cred.id}`}
                      onClick={() => handleCopyUsername(cred.username)}
                      className="p-1.5 rounded hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
                      title="Copy username"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    {cred.siteUrl && (
                      <a
                        href={cred.siteUrl.startsWith("http") ? cred.siteUrl : `https://${cred.siteUrl}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 rounded hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
                        title="Open site"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                    <button
                      data-testid={`button-favorite-${cred.id}`}
                      onClick={() => handleToggleFavorite(cred.id, cred.isFavorite)}
                      className={cn(
                        "p-1.5 rounded hover:bg-secondary transition-colors",
                        cred.isFavorite ? "text-amber-400" : "text-muted-foreground hover:text-foreground"
                      )}
                      title="Toggle favorite"
                    >
                      <Star className="w-3.5 h-3.5" fill={cred.isFavorite ? "currentColor" : "none"} />
                    </button>
                    <button
                      data-testid={`button-delete-${cred.id}`}
                      onClick={() => handleDelete(cred.id, cred.siteName)}
                      className="p-1.5 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                      title="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <AddCredentialDialog
        open={addOpen}
        onOpenChange={setAddOpen}
      />
    </Layout>
  );
}
