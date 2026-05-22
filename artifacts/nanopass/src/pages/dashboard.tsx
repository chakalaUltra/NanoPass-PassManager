import { Link } from "wouter";
import {
  useGetVaultStats,
  getGetVaultStatsQueryKey,
  useGetRecentCredentials,
  getGetRecentCredentialsQueryKey,
} from "@workspace/api-client-react";
import { Layout } from "@/components/Layout";
import { useRequireAuth } from "@/lib/auth";
import { StrengthBadge } from "@/components/StrengthBadge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  KeyRound,
  Star,
  Tag,
  AlertTriangle,
  Globe,
} from "lucide-react";
import { useAuth } from "@/lib/auth";

function StatCard({ label, value, icon: Icon, accent }: {
  label: string;
  value: number | undefined;
  icon: any;
  accent?: string;
}) {
  return (
    <div className="bg-card border border-card-border rounded-xl p-4">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs text-muted-foreground uppercase tracking-wider">{label}</span>
        <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${accent ?? "bg-secondary"}`}>
          <Icon className="w-3.5 h-3.5 text-muted-foreground" />
        </div>
      </div>
      {value === undefined ? (
        <Skeleton className="h-8 w-16" />
      ) : (
        <div className="text-3xl font-semibold text-foreground tracking-tight">{value}</div>
      )}
    </div>
  );
}

export default function DashboardPage() {
  const { isLoading: authLoading } = useRequireAuth();
  const { user } = useAuth();

  const { data: stats, isLoading: statsLoading } = useGetVaultStats({
    query: { queryKey: getGetVaultStatsQueryKey() },
  });

  const { data: recent, isLoading: recentLoading } = useGetRecentCredentials({
    query: { queryKey: getGetRecentCredentialsQueryKey() },
  });

  if (authLoading) return null;

  return (
    <Layout>
      <div className="p-6 max-w-3xl mx-auto">
        <div className="mb-6">
          <h1 className="text-xl font-semibold text-foreground tracking-tight">
            Welcome back, {user?.username}
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">Here's your vault overview</p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
          <StatCard label="Total" value={stats?.totalCredentials} icon={KeyRound} />
          <StatCard label="Favorites" value={stats?.favorites} icon={Star} accent="bg-amber-900/30" />
          <StatCard label="Categories" value={stats?.categories} icon={Tag} accent="bg-blue-900/30" />
          <StatCard label="Weak Passwords" value={stats?.weakPasswords} icon={AlertTriangle} accent="bg-red-900/30" />
        </div>

        {stats?.categoryBreakdown && stats.categoryBreakdown.length > 0 && (
          <div className="bg-card border border-card-border rounded-xl p-4 mb-6">
            <h2 className="text-sm font-medium text-foreground mb-3">By category</h2>
            <div className="space-y-2">
              {stats.categoryBreakdown.map(({ category, count }) => {
                const pct = Math.round((count / (stats.totalCredentials || 1)) * 100);
                return (
                  <div key={category} className="flex items-center gap-3">
                    <div className="w-24 text-xs text-muted-foreground truncate">{category}</div>
                    <div className="flex-1 h-1.5 bg-secondary rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="w-6 text-xs text-muted-foreground text-right">{count}</div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="bg-card border border-card-border rounded-xl p-4">
          <h2 className="text-sm font-medium text-foreground mb-3">Recent</h2>
          {recentLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full rounded-lg" />
              ))}
            </div>
          ) : recent?.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">No credentials yet</p>
          ) : (
            <div className="space-y-1">
              {recent?.map(cred => (
                <Link key={cred.id} href={`/vault/${cred.id}`}>
                  <div
                    data-testid={`recent-credential-${cred.id}`}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-secondary transition-colors cursor-pointer"
                  >
                    <div className="w-7 h-7 rounded bg-secondary flex items-center justify-center flex-shrink-0">
                      <Globe className="w-3.5 h-3.5 text-muted-foreground" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-foreground truncate">{cred.siteName}</div>
                      <div className="text-xs text-muted-foreground font-mono truncate">{cred.username}</div>
                    </div>
                    <StrengthBadge strength={cred.passwordStrength} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
