import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { Mail, Lock, ArrowLeft } from "lucide-react";
import { Link } from "wouter";

export default function PasswordReset() {
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [step, setStep] = useState<"request" | "reset">("request");
  const { toast } = useToast();

  // Get token from URL if present
  useState(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const urlToken = urlParams.get("token");
    if (urlToken) {
      setToken(urlToken);
      setStep("reset");
    }
  });

  const resetRequest = useMutation({
    mutationFn: async (email: string) => {
      const response = await apiRequest("POST", "/api/auth/reset-password-request", { email });
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Reset Email Sent",
        description: data.message,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to send reset email",
        variant: "destructive",
      });
    },
  });

  const resetPassword = useMutation({
    mutationFn: async ({ token, password }: { token: string; password: string }) => {
      const response = await apiRequest("POST", "/api/auth/reset-password", { token, password });
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Password Reset Successful",
        description: "Your password has been updated successfully",
      });
      // Redirect to home or login
      window.location.href = "/";
    },
    onError: (error: any) => {
      toast({
        title: "Reset Failed",
        description: error.message || "Failed to reset password",
        variant: "destructive",
      });
    },
  });

  const handleRequestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      toast({
        title: "Email Required",
        description: "Please enter your email address",
        variant: "destructive",
      });
      return;
    }
    resetRequest.mutate(email);
  };

  const handleResetSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!password || !confirmPassword) {
      toast({
        title: "All Fields Required",
        description: "Please fill in all password fields",
        variant: "destructive",
      });
      return;
    }

    if (password !== confirmPassword) {
      toast({
        title: "Passwords Don't Match",
        description: "Please ensure both password fields match",
        variant: "destructive",
      });
      return;
    }

    if (password.length < 6) {
      toast({
        title: "Password Too Short",
        description: "Password must be at least 6 characters long",
        variant: "destructive",
      });
      return;
    }

    resetPassword.mutate({ token, password });
  };

  return (
    <div className="min-h-screen nexus-dark flex items-center justify-center px-4">
      <Card className="w-full max-w-md nexus-gray border-nexus-light">
        <CardHeader className="text-center">
          <div className="flex items-center justify-center mb-4">
            {step === "request" ? (
              <Mail className="w-8 h-8 text-blue-500" />
            ) : (
              <Lock className="w-8 h-8 text-blue-500" />
            )}
          </div>
          <CardTitle className="text-2xl text-white">
            {step === "request" ? "Reset Password" : "Set New Password"}
          </CardTitle>
          <CardDescription className="text-gray-400">
            {step === "request" 
              ? "Enter your email to receive a password reset link"
              : "Enter your new password below"
            }
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {step === "request" ? (
            <form onSubmit={handleRequestSubmit} className="space-y-4">
              <div>
                <Label htmlFor="email" className="text-white">Email Address</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="mt-2 nexus-light border-nexus-light text-white"
                  required
                />
              </div>

              <Button 
                type="submit" 
                className="w-full nexus-primary hover:bg-indigo-700"
                disabled={resetRequest.isPending}
              >
                {resetRequest.isPending ? "Sending..." : "Send Reset Link"}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleResetSubmit} className="space-y-4">
              <div>
                <Label htmlFor="password" className="text-white">New Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter new password"
                  className="mt-2 nexus-light border-nexus-light text-white"
                  required
                />
              </div>

              <div>
                <Label htmlFor="confirmPassword" className="text-white">Confirm Password</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm new password"
                  className="mt-2 nexus-light border-nexus-light text-white"
                  required
                />
              </div>

              <Button 
                type="submit" 
                className="w-full nexus-primary hover:bg-indigo-700"
                disabled={resetPassword.isPending}
              >
                {resetPassword.isPending ? "Updating..." : "Update Password"}
              </Button>
            </form>
          )}

          <div className="pt-4 border-t border-nexus-light">
            <Link href="/">
              <Button variant="ghost" className="w-full text-gray-400 hover:text-white">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Home
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}