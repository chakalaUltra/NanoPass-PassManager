import { useState } from "react";
import {
  useGeneratePassword,
  getGeneratePasswordQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/Layout";
import { useRequireAuth } from "@/lib/auth";
import { StrengthBadge } from "@/components/StrengthBadge";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Copy, RefreshCw, Check } from "lucide-react";

export default function GeneratePage() {
  const { isLoading: authLoading } = useRequireAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [length, setLength] = useState(20);
  const [symbols, setSymbols] = useState(true);
  const [numbers, setNumbers] = useState(true);
  const [uppercase, setUppercase] = useState(true);
  const [copied, setCopied] = useState(false);

  const params = { length, symbols, numbers, uppercase };

  const { data: generated, isLoading, refetch } = useGeneratePassword(params, {
    query: { queryKey: getGeneratePasswordQueryKey(params) },
  });

  function handleRefresh() {
    queryClient.removeQueries({ queryKey: getGeneratePasswordQueryKey(params) });
    refetch();
  }

  async function handleCopy() {
    if (!generated?.password) return;
    await navigator.clipboard.writeText(generated.password);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast({ title: "Password copied" });
  }

  if (authLoading) return null;

  return (
    <Layout>
      <div className="p-6 max-w-lg mx-auto">
        <div className="mb-6">
          <h1 className="text-xl font-semibold text-foreground tracking-tight">Password Generator</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Generate cryptographically secure passwords</p>
        </div>

        <div className="bg-card border border-card-border rounded-xl p-5 mb-4">
          <div className="flex items-center gap-2 mb-2">
            <div
              data-testid="text-generated-password"
              className="flex-1 font-mono text-sm text-foreground bg-secondary rounded-lg px-4 py-3 min-h-[44px] break-all tracking-wide"
            >
              {isLoading ? "Generating..." : generated?.password ?? ""}
            </div>
          </div>
          <div className="flex items-center justify-between mt-3">
            <div className="flex items-center gap-2">
              {generated?.strength && <StrengthBadge strength={generated.strength} />}
              <span className="text-xs text-muted-foreground">{length} chars</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                data-testid="button-refresh"
                onClick={handleRefresh}
                className="p-2 rounded hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
                title="Regenerate"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
              <Button
                data-testid="button-copy"
                onClick={handleCopy}
                size="sm"
                variant={copied ? "secondary" : "default"}
              >
                {copied ? (
                  <><Check className="w-3.5 h-3.5 mr-1.5 text-green-400" />Copied</>
                ) : (
                  <><Copy className="w-3.5 h-3.5 mr-1.5" />Copy</>
                )}
              </Button>
            </div>
          </div>
        </div>

        <div className="bg-card border border-card-border rounded-xl p-5 space-y-5">
          <div>
            <div className="flex items-center justify-between mb-3">
              <Label className="text-sm font-medium text-foreground">Length</Label>
              <span className="text-sm font-mono text-primary font-semibold">{length}</span>
            </div>
            <Slider
              data-testid="slider-length"
              min={8}
              max={64}
              step={1}
              value={[length]}
              onValueChange={([v]) => setLength(v)}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-muted-foreground mt-1">
              <span>8</span>
              <span>64</span>
            </div>
          </div>

          <div className="space-y-3">
            {[
              { label: "Uppercase letters (A-Z)", value: uppercase, onChange: setUppercase, testId: "toggle-uppercase" },
              { label: "Numbers (0-9)", value: numbers, onChange: setNumbers, testId: "toggle-numbers" },
              { label: "Symbols (!@#$...)", value: symbols, onChange: setSymbols, testId: "toggle-symbols" },
            ].map(({ label, value, onChange, testId }) => (
              <div key={label} className="flex items-center justify-between">
                <Label className="text-sm text-muted-foreground cursor-pointer">{label}</Label>
                <Switch
                  data-testid={testId}
                  checked={value}
                  onCheckedChange={onChange}
                />
              </div>
            ))}
          </div>

          <Button onClick={handleRefresh} variant="secondary" className="w-full">
            <RefreshCw className="w-4 h-4 mr-2" />
            Generate new password
          </Button>
        </div>
      </div>
    </Layout>
  );
}
