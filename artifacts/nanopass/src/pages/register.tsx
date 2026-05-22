import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link, useLocation } from "wouter";
import { useRegister, getGetMeQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ShieldCheck, KeyRound } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const schema = z.object({
  username: z.string().min(3, "At least 3 characters"),
  masterPassword: z.string().min(8, "At least 8 characters"),
  confirmPassword: z.string(),
}).refine(d => d.masterPassword === d.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

type FormValues = z.infer<typeof schema>;

export default function RegisterPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const register = useRegister();

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { username: "", masterPassword: "", confirmPassword: "" },
  });

  function onSubmit(values: FormValues) {
    register.mutate(
      { data: { username: values.username, masterPassword: values.masterPassword } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
          setLocation("/vault");
        },
        onError: (err: any) => {
          const msg = err?.data?.error ?? "Could not create account";
          toast({ title: "Registration failed", description: msg, variant: "destructive" });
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
          <p className="text-sm text-muted-foreground mt-1">Create your secure vault</p>
        </div>

        <div className="bg-card border border-card-border rounded-xl p-6 shadow-md">
          <div className="flex items-center gap-2 mb-5">
            <KeyRound className="w-4 h-4 text-muted-foreground" />
            <h2 className="text-sm font-medium text-foreground">Create your account</h2>
          </div>

          <div className="bg-amber-950/30 border border-amber-800/30 rounded-lg px-3 py-2.5 mb-4 text-xs text-amber-300/80">
            Your master password encrypts your vault. If you forget it, your data cannot be recovered.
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
                        placeholder="Min. 8 characters"
                        className="bg-secondary border-input text-foreground placeholder:text-muted-foreground/50"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="confirmPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs text-muted-foreground uppercase tracking-wider">Confirm Password</FormLabel>
                    <FormControl>
                      <Input
                        data-testid="input-confirm-password"
                        type="password"
                        placeholder="Repeat master password"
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
                disabled={register.isPending}
              >
                {register.isPending ? "Creating..." : "Create Vault"}
              </Button>
            </form>
          </Form>
        </div>

        <p className="text-center text-sm text-muted-foreground mt-5">
          Already have a vault?{" "}
          <Link href="/" className="text-primary hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
