import { Layout } from "@/components/Layout";
import { useRequireAuth } from "@/lib/auth";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { ShieldCheck, Download, Chrome, Puzzle } from "lucide-react";

export default function SettingsPage() {
  const { isLoading: authLoading } = useRequireAuth();
  const { user } = useAuth();

  if (authLoading) return null;

  return (
    <Layout>
      <div className="p-6 max-w-2xl mx-auto">
        <div className="mb-6">
          <h1 className="text-xl font-semibold text-foreground tracking-tight">Settings</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Account and extension settings</p>
        </div>

        <div className="space-y-4">
          <div className="bg-card border border-card-border rounded-xl p-5">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-8 h-8 bg-primary/20 rounded-lg flex items-center justify-center">
                <ShieldCheck className="w-4 h-4 text-primary" />
              </div>
              <div>
                <h2 className="text-sm font-medium text-foreground">Account</h2>
                <p className="text-xs text-muted-foreground">Your NanoPass identity</p>
              </div>
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between py-2 border-t border-border">
                <span className="text-sm text-muted-foreground">Username</span>
                <span data-testid="text-username" className="text-sm font-mono text-foreground">{user?.username}</span>
              </div>
              <div className="flex items-center justify-between py-2 border-t border-border">
                <span className="text-sm text-muted-foreground">Member since</span>
                <span className="text-sm text-foreground">
                  {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : "—"}
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-t border-border">
                <span className="text-sm text-muted-foreground">Encryption</span>
                <span className="text-xs font-mono bg-green-900/30 text-green-300 border border-green-800/30 px-2 py-1 rounded">
                  AES-256-GCM
                </span>
              </div>
            </div>
          </div>

          <div className="bg-card border border-card-border rounded-xl p-5">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-8 h-8 bg-blue-900/30 rounded-lg flex items-center justify-center">
                <Puzzle className="w-4 h-4 text-blue-400" />
              </div>
              <div>
                <h2 className="text-sm font-medium text-foreground">Browser Extension</h2>
                <p className="text-xs text-muted-foreground">Autofill passwords on any website</p>
              </div>
            </div>

            <div className="space-y-3 mb-4">
              <p className="text-sm text-muted-foreground leading-relaxed">
                The NanoPass browser extension lets you autofill login forms on any website.
                It detects password fields and offers to fill your saved credentials instantly.
              </p>
              <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                <div className="flex items-center gap-2 bg-secondary rounded-lg px-3 py-2">
                  <Chrome className="w-3.5 h-3.5 text-blue-400" />
                  Chrome supported
                </div>
                <div className="flex items-center gap-2 bg-secondary rounded-lg px-3 py-2">
                  <Chrome className="w-3.5 h-3.5 text-blue-300" />
                  Edge supported
                </div>
              </div>
            </div>

            <div className="bg-secondary rounded-lg p-3 mb-4 text-xs text-muted-foreground">
              <p className="font-medium text-foreground mb-1">How to install:</p>
              <ol className="space-y-1 list-decimal list-inside">
                <li>Download the extension ZIP below</li>
                <li>Open Chrome and go to <span className="font-mono">chrome://extensions</span></li>
                <li>Enable "Developer mode" in the top right</li>
                <li>Click "Load unpacked" and select the extracted folder</li>
                <li>NanoPass will appear in your extensions bar</li>
              </ol>
            </div>

            <a href="/extension/manifest.json" download="nanopass-extension" className="block">
              <Button
                data-testid="button-download-extension"
                className="w-full"
                variant="secondary"
              >
                <Download className="w-4 h-4 mr-2" />
                Download Extension Files
              </Button>
            </a>
            <p className="text-xs text-muted-foreground text-center mt-2">
              Download individual files from <span className="font-mono">/extension/</span> folder
            </p>
          </div>
        </div>
      </div>
    </Layout>
  );
}
