import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Copy, Eye, EyeOff } from "lucide-react";
import { api } from "@/lib/api";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

interface AuthPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AuthPanel({ isOpen, onClose }: AuthPanelProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [showApiKey, setShowApiKey] = useState(false);
  const { toast } = useToast();

  const generateKeyMutation = useMutation({
    mutationFn: () => api.generateApiKey(username, password),
    onSuccess: (data) => {
      setApiKey(data.apiKey);
      localStorage.setItem('nexus_api_key', data.apiKey);
      toast({
        title: "Success",
        description: data.message,
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const copyApiKey = () => {
    navigator.clipboard.writeText(apiKey);
    toast({
      title: "Copied",
      description: "API key copied to clipboard",
    });
  };

  const handleGenerateKey = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      toast({
        title: "Error",
        description: "Please enter username and password",
        variant: "destructive",
      });
      return;
    }
    generateKeyMutation.mutate();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="nexus-gray border-nexus-light max-w-md">
        <DialogHeader>
          <DialogTitle className="text-white">Get API Key</DialogTitle>
          <DialogDescription className="text-gray-400">
            Enter your credentials to generate or retrieve your API key
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleGenerateKey} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Username</label>
            <Input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="nexus-light border-nexus-light text-white"
              placeholder="Enter username"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Password</label>
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="nexus-light border-nexus-light text-white"
              placeholder="Enter password (min 6 chars)"
            />
          </div>

          {apiKey && (
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Your API Key</label>
              <div className="flex">
                <Input
                  type={showApiKey ? "text" : "password"}
                  value={apiKey}
                  className="flex-1 nexus-light border-nexus-light text-white font-mono text-sm rounded-r-none"
                  readOnly
                />
                <Button
                  type="button"
                  onClick={() => setShowApiKey(!showApiKey)}
                  className="nexus-light border-nexus-light border-l-0 rounded-l-none rounded-r-none px-3"
                  variant="outline"
                >
                  {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </Button>
                <Button
                  type="button"
                  onClick={copyApiKey}
                  className="nexus-light border-nexus-light border-l-0 rounded-l-none px-3"
                  variant="outline"
                >
                  <Copy className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}
          
          <Button 
            type="submit"
            disabled={generateKeyMutation.isPending}
            className="w-full nexus-primary hover:bg-indigo-700 py-3 font-medium transition-colors"
          >
            {generateKeyMutation.isPending ? "Generating..." : "Generate API Key"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
