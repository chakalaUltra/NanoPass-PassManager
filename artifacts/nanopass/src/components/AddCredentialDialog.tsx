import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  useCreateCredential,
  useGeneratePassword,
  getListCredentialsQueryKey,
  getGetVaultStatsQueryKey,
  getGetRecentCredentialsQueryKey,
  getGeneratePasswordQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Wand2, Eye, EyeOff } from "lucide-react";
import { useState } from "react";

const schema = z.object({
  siteName: z.string().min(1, "Site name is required"),
  siteUrl: z.string().optional(),
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
  category: z.string().optional(),
  notes: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const CATEGORIES = ["Social", "Work", "Finance", "Entertainment", "Shopping", "Other"];

export function AddCredentialDialog({ open, onOpenChange }: Props) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const createCredential = useCreateCredential();
  const [showPassword, setShowPassword] = useState(false);

  const { data: generatedPwd } = useGeneratePassword(
    { length: 20, symbols: true, numbers: true, uppercase: true },
    { query: { queryKey: getGeneratePasswordQueryKey({ length: 20, symbols: true, numbers: true, uppercase: true }) } }
  );

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { siteName: "", siteUrl: "", username: "", password: "", category: "", notes: "" },
  });

  function handleGeneratePassword() {
    if (generatedPwd?.password) {
      form.setValue("password", generatedPwd.password);
      queryClient.invalidateQueries({ queryKey: getGeneratePasswordQueryKey() });
    }
  }

  function onSubmit(values: FormValues) {
    createCredential.mutate(
      {
        data: {
          siteName: values.siteName,
          siteUrl: values.siteUrl || undefined,
          username: values.username,
          password: values.password,
          category: values.category || undefined,
          notes: values.notes || undefined,
        },
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListCredentialsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetVaultStatsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetRecentCredentialsQueryKey() });
          toast({ title: "Credential saved" });
          form.reset();
          onOpenChange(false);
        },
        onError: () => {
          toast({ title: "Failed to save", variant: "destructive" });
        },
      }
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-card border-card-border max-w-md">
        <DialogHeader>
          <DialogTitle className="text-foreground">Add credential</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="siteName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs text-muted-foreground">Site name</FormLabel>
                    <FormControl>
                      <Input data-testid="input-site-name" placeholder="GitHub" className="bg-secondary border-input" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="category"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs text-muted-foreground">Category</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-category" className="bg-secondary border-input">
                          <SelectValue placeholder="Select" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className="bg-card border-card-border">
                        {CATEGORIES.map(c => (
                          <SelectItem key={c} value={c}>{c}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="siteUrl"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs text-muted-foreground">Website URL</FormLabel>
                  <FormControl>
                    <Input data-testid="input-site-url" placeholder="https://github.com" className="bg-secondary border-input font-mono text-sm" {...field} />
                  </FormControl>
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="username"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs text-muted-foreground">Username / Email</FormLabel>
                  <FormControl>
                    <Input data-testid="input-username" placeholder="you@example.com" className="bg-secondary border-input font-mono text-sm" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <div className="flex items-center justify-between">
                    <FormLabel className="text-xs text-muted-foreground">Password</FormLabel>
                    <button
                      type="button"
                      onClick={handleGeneratePassword}
                      className="flex items-center gap-1 text-xs text-primary hover:text-primary/80 transition-colors"
                    >
                      <Wand2 className="w-3 h-3" />
                      Generate
                    </button>
                  </div>
                  <FormControl>
                    <div className="relative">
                      <Input
                        data-testid="input-password"
                        type={showPassword ? "text" : "password"}
                        placeholder="••••••••••"
                        className="bg-secondary border-input font-mono text-sm pr-9"
                        {...field}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(s => !s)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs text-muted-foreground">Notes (optional)</FormLabel>
                  <FormControl>
                    <Textarea data-testid="input-notes" placeholder="Any additional info..." className="bg-secondary border-input text-sm resize-none h-16" {...field} />
                  </FormControl>
                </FormItem>
              )}
            />
            <div className="flex gap-2 pt-1">
              <Button type="button" variant="secondary" className="flex-1" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button data-testid="button-save" type="submit" className="flex-1" disabled={createCredential.isPending}>
                {createCredential.isPending ? "Saving..." : "Save credential"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
