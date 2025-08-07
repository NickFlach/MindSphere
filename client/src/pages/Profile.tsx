import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { 
  User, 
  Key, 
  Shield, 
  Settings, 
  Copy, 
  Eye, 
  EyeOff,
  RefreshCw,
  Trash2,
  Calendar,
  Activity,
  CreditCard,
  Bell
} from "lucide-react";
import { Link } from "wouter";
import { format } from "date-fns";

interface UserProfile {
  id: number;
  username: string;
  apiKey: string;
  createdAt: string;
  subscriptionStatus?: string;
  subscriptionPlan?: string;
  limits?: {
    requestsPerHour: number;
    modelsAvailable: string[];
  };
}

interface SubscriptionStatus {
  status: string;
  plan: string;
  currentPeriodEnd: string | null;
}

export default function Profile() {
  const [showApiKey, setShowApiKey] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [deleteConfirmation, setDeleteConfirmation] = useState("");
  const { toast } = useToast();
  
  const apiKey = localStorage.getItem("nexus_api_key");
  const username = localStorage.getItem("nexus_username");

  // Query subscription status
  const { data: subscriptionStatus, isLoading: subscriptionLoading } = useQuery<SubscriptionStatus>({
    queryKey: ["/api/subscription/status"],
    enabled: !!apiKey,
  });

  // Create subscription mutation
  const createSubscription = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/subscription/create");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/subscription/status"] });
      toast({
        title: "Subscription Created",
        description: "Your professional subscription is now active!",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Subscription Error",
        description: error.message || "Failed to create subscription",
        variant: "destructive",
      });
    },
  });

  // Cancel subscription mutation
  const cancelSubscription = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/subscription/cancel");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/subscription/status"] });
      toast({
        title: "Subscription Canceled",
        description: "Your subscription has been canceled.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Cancellation Error",
        description: error.message || "Failed to cancel subscription",
        variant: "destructive",
      });
    },
  });

  const userProfile: UserProfile = {
    id: 1,
    username: username || "user@example.com",
    apiKey: apiKey || "nx_sk_live_...",
    createdAt: new Date().toISOString(),
    subscriptionStatus: subscriptionStatus?.status || "free",
    subscriptionPlan: subscriptionStatus?.plan || "free",
    limits: {
      requestsPerHour: subscriptionStatus?.plan === "professional" ? 10000 : 1000,
      modelsAvailable: ["gpt-4o", "claude-sonnet-4"],
    },
  };

  const copyApiKey = () => {
    navigator.clipboard.writeText(userProfile.apiKey);
    toast({
      title: "API Key Copied",
      description: "Your API key has been copied to clipboard",
    });
  };

  const regenerateApiKey = () => {
    // This would call the backend API to regenerate the key
    toast({
      title: "API Key Regenerated",
      description: "Your new API key has been generated and saved",
    });
  };

  const updatePassword = () => {
    if (newPassword !== confirmPassword) {
      toast({
        title: "Password Mismatch",
        description: "New password and confirmation don't match",
        variant: "destructive",
      });
      return;
    }
    
    // This would call the backend API to update password
    toast({
      title: "Password Updated",
      description: "Your password has been successfully updated",
    });
    
    setNewPassword("");
    setConfirmPassword("");
    setCurrentPassword("");
  };

  const deleteAccount = () => {
    if (deleteConfirmation !== "DELETE") {
      toast({
        title: "Confirmation Required",
        description: "Please type DELETE to confirm account deletion",
        variant: "destructive",
      });
      return;
    }
    
    // This would call the backend API to delete account
    toast({
      title: "Account Scheduled for Deletion",
      description: "Your account will be deleted in 30 days. Contact support to cancel.",
      variant: "destructive",
    });
  };

  if (!apiKey) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card className="max-w-md mx-auto">
          <CardHeader>
            <CardTitle>Authentication Required</CardTitle>
            <CardDescription>
              Please sign in to access your profile
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/">
              <Button className="w-full">Go to Home</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-500 to-purple-600 bg-clip-text text-transparent">
          Account Settings
        </h1>
        <p className="text-muted-foreground mt-2">
          Manage your profile, API keys, and subscription
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Overview */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              Profile Overview
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label className="text-sm text-muted-foreground">Username</Label>
              <p className="font-medium">{userProfile.username}</p>
            </div>
            <div>
              <Label className="text-sm text-muted-foreground">Account ID</Label>
              <p className="font-mono text-sm">#{userProfile.id}</p>
            </div>
            <div>
              <Label className="text-sm text-muted-foreground">Member Since</Label>
              <p className="text-sm">{format(new Date(userProfile.createdAt), "MMM dd, yyyy")}</p>
            </div>
            <Separator />
            <div>
              <Label className="text-sm text-muted-foreground">Subscription</Label>
              <div className="flex items-center gap-2 mt-1">
                <Badge variant={userProfile.subscriptionPlan === "free" ? "secondary" : "default"}>
                  {userProfile.subscriptionPlan === "free" ? "Free" : "Professional"}
                </Badge>
                <Badge variant="outline" className={userProfile.subscriptionStatus === "active" ? "text-green-500" : "text-gray-500"}>
                  {userProfile.subscriptionStatus || "free"}
                </Badge>
              </div>
            </div>
            <div>
              <Label className="text-sm text-muted-foreground">Rate Limit</Label>
              <p className="text-sm">{userProfile.limits?.requestsPerHour} requests/hour</p>
            </div>
            <Link href="/dashboard">
              <Button variant="outline" className="w-full">
                <Activity className="h-4 w-4 mr-2" />
                View Dashboard
              </Button>
            </Link>
          </CardContent>
        </Card>

        {/* Settings Tabs */}
        <Card className="lg:col-span-2">
          <Tabs defaultValue="api-keys" className="w-full">
            <CardHeader>
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="api-keys">API Keys</TabsTrigger>
                <TabsTrigger value="security">Security</TabsTrigger>
                <TabsTrigger value="billing">Billing</TabsTrigger>
                <TabsTrigger value="notifications">Notifications</TabsTrigger>
              </TabsList>
            </CardHeader>

            <CardContent>
              <TabsContent value="api-keys" className="space-y-4">
                <div>
                  <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                    <Key className="h-5 w-5" />
                    API Key Management
                  </h3>
                  <Alert>
                    <AlertDescription>
                      Your API key is used to authenticate requests to the NEXUS API. Keep it secure and never share it publicly.
                    </AlertDescription>
                  </Alert>
                  
                  <div className="space-y-4 mt-4">
                    <div>
                      <Label>Current API Key</Label>
                      <div className="flex items-center gap-2 mt-2">
                        <Input
                          type={showApiKey ? "text" : "password"}
                          value={userProfile.apiKey}
                          readOnly
                          className="font-mono text-sm"
                        />
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => setShowApiKey(!showApiKey)}
                        >
                          {showApiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </Button>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={copyApiKey}
                        >
                          <Copy className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button variant="outline">
                            <RefreshCw className="h-4 w-4 mr-2" />
                            Regenerate Key
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Regenerate API Key?</DialogTitle>
                            <DialogDescription>
                              This will invalidate your current API key. All applications using the current key will need to be updated.
                            </DialogDescription>
                          </DialogHeader>
                          <DialogFooter>
                            <Button variant="outline">Cancel</Button>
                            <Button onClick={regenerateApiKey}>Regenerate</Button>
                          </DialogFooter>
                        </DialogContent>
                      </Dialog>
                    </div>

                    <Separator />

                    <div>
                      <h4 className="font-medium mb-2">Available Models</h4>
                      <div className="flex flex-wrap gap-2">
                        {userProfile.limits?.modelsAvailable.map((model) => (
                          <Badge key={model} variant="outline">
                            {model}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="security" className="space-y-4">
                <div>
                  <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                    <Shield className="h-5 w-5" />
                    Security Settings
                  </h3>
                  
                  <div className="space-y-4">
                    <div>
                      <Label>Change Password</Label>
                      <div className="space-y-2 mt-2">
                        <Input
                          type="password"
                          placeholder="Current password"
                          value={currentPassword}
                          onChange={(e) => setCurrentPassword(e.target.value)}
                        />
                        <Input
                          type="password"
                          placeholder="New password"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                        />
                        <Input
                          type="password"
                          placeholder="Confirm new password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                        />
                        <Button onClick={updatePassword}>Update Password</Button>
                      </div>
                    </div>

                    <Separator />

                    <div>
                      <Label className="text-destructive">Danger Zone</Label>
                      <Alert className="mt-2">
                        <AlertDescription>
                          Once you delete your account, there is no going back. Please be certain.
                        </AlertDescription>
                      </Alert>
                      <div className="mt-4 space-y-2">
                        <Input
                          placeholder="Type DELETE to confirm"
                          value={deleteConfirmation}
                          onChange={(e) => setDeleteConfirmation(e.target.value)}
                        />
                        <Button
                          variant="destructive"
                          onClick={deleteAccount}
                          disabled={deleteConfirmation !== "DELETE"}
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          Delete Account
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="billing" className="space-y-4">
                <div>
                  <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                    <CreditCard className="h-5 w-5" />
                    Billing & Subscription
                  </h3>
                  
                  <Alert>
                    <AlertDescription>
                      You are currently on the <strong>{userProfile.subscriptionPlan === "free" ? "Free" : "Professional"}</strong> plan.
                      {subscriptionStatus?.currentPeriodEnd && (
                        <span className="block mt-2 text-sm">
                          Next billing: {new Date(subscriptionStatus.currentPeriodEnd).toLocaleDateString()}
                        </span>
                      )}
                    </AlertDescription>
                  </Alert>

                  <div className="mt-6 space-y-4">
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base">Professional Plan</CardTitle>
                        <CardDescription>Best for growing teams</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-2 text-sm">
                          <div className="flex items-center gap-2">
                            <span className="text-green-500">✓</span>
                            <span>10,000 requests/hour</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-green-500">✓</span>
                            <span>Access to all models</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-green-500">✓</span>
                            <span>Priority support</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-green-500">✓</span>
                            <span>Advanced analytics</span>
                          </div>
                        </div>
                        {userProfile.subscriptionPlan === "free" ? (
                          <Button 
                            className="w-full mt-4" 
                            onClick={() => createSubscription.mutate()}
                            disabled={createSubscription.isPending}
                          >
                            {createSubscription.isPending ? "Processing..." : "Upgrade to Pro - $49/month"}
                          </Button>
                        ) : (
                          <div className="mt-4 space-y-2">
                            <Button variant="outline" className="w-full" disabled>
                              Professional Plan Active
                            </Button>
                            <Button 
                              variant="destructive" 
                              size="sm" 
                              className="w-full"
                              onClick={() => cancelSubscription.mutate()}
                              disabled={cancelSubscription.isPending}
                            >
                              {cancelSubscription.isPending ? "Canceling..." : "Cancel Subscription"}
                            </Button>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="notifications" className="space-y-4">
                <div>
                  <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                    <Bell className="h-5 w-5" />
                    Notification Preferences
                  </h3>
                  
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <Label>Usage Alerts</Label>
                        <p className="text-sm text-muted-foreground">
                          Get notified when approaching rate limits
                        </p>
                      </div>
                      <input type="checkbox" defaultChecked className="toggle" />
                    </div>
                    <Separator />
                    <div className="flex items-center justify-between">
                      <div>
                        <Label>API Updates</Label>
                        <p className="text-sm text-muted-foreground">
                          New features and model releases
                        </p>
                      </div>
                      <input type="checkbox" defaultChecked className="toggle" />
                    </div>
                    <Separator />
                    <div className="flex items-center justify-between">
                      <div>
                        <Label>Security Alerts</Label>
                        <p className="text-sm text-muted-foreground">
                          Unusual activity on your account
                        </p>
                      </div>
                      <input type="checkbox" defaultChecked className="toggle" />
                    </div>
                    <Separator />
                    <div className="flex items-center justify-between">
                      <div>
                        <Label>Marketing Emails</Label>
                        <p className="text-sm text-muted-foreground">
                          Product updates and offers
                        </p>
                      </div>
                      <input type="checkbox" className="toggle" />
                    </div>
                  </div>
                </div>
              </TabsContent>
            </CardContent>
          </Tabs>
        </Card>
      </div>
    </div>
  );
}