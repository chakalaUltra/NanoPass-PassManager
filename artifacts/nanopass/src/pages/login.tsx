import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link, useLocation } from "wouter";
import { useLogin, getGetMeQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ShieldCheck, Lock } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const schema = z.object({
  username: z.string().min(1, "Username is required"),
  masterPassword: z.string().min(1, "Master password is required"),
});

type FormValues = z.infer<typeof schema>;

export default function LoginPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const login = useLogin();

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { username: "", masterPassword: "" },
  });

  function onSubmit(values: FormValues) {
    login.mutate(
      { data: values },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
          setLocation("/vault");
        },
        onError: () => {
          toast({ title: "Invalid credentials", description: "Check your username and master password.", variant: "destructive" });
        },
      }
    );
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-8">
          <div className="w-14 h-14 bg-primary rounded-2xl flex items-center justify-center mb-4 shadow-lg shadow-primary/20">
            <ShieldCheck className="w-7 h-7 text-primary-foreground" strokeWidth={2} />
          </div>
          <h1 className="text-2xl font-semibold text-foreground tracking-tight">NanoPass</h1>
          <p className="text-sm text-muted-foreground mt-1">Your secure password vault</p>
        </div>

        <div className="bg-card border border-card-border rounded-xl p-6 shadow-md">
          <div className="flex items-center gap-2 mb-5">
            <Lock className="w-4 h-4 text-muted-foreground" />
            <h2 className="text-sm font-medium text-foreground">Sign in to your vault</h2>
          </div>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="username"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs text-muted-foreground uppercase tracking-wider">Username</FormLabel>
                    <FormControl>
                      <Input
                        data-testid="input-username"
                        placeholder="your-username"
                        autoComplete="username"
                        className="bg-secondary border-input text-foreground placeholder:text-muted-foreground/50 font-mono"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="masterPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs text-muted-foreground uppercase tracking-wider">Master Password</FormLabel>
                    <FormControl>
                      <Input
                        data-testid="input-master-password"
                        type="password"
                        placeholder="••••••••••••"
                        autoComplete="current-password"
                        className="bg-secondary border-input text-foreground placeholder:text-muted-foreground/50"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button
                data-testid="button-submit"
                type="submit"
                className="w-full mt-2"
                disabled={login.isPending}
              >
                {login.isPending ? "Unlocking..." : "Unlock Vault"}
              </Button>
            </form>
          </Form>
        </div>

        <p className="text-center text-sm text-muted-foreground mt-5">
          New to NanoPass?{" "}
          <Link href="/register" className="text-primary hover:underline">
            Create vault
          </Link>
        </p>
      </div>
    </div>
  );
}
