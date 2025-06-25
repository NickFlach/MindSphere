import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Layers, CheckCircle } from "lucide-react";
import { api, type SolveRequest } from "@/lib/api";
import { useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

export function ApiExplorer() {
  const [method, setMethod] = useState("POST");
  const [endpoint, setEndpoint] = useState("/api/v1/solve");
  const [requestBody, setRequestBody] = useState(`{
  "problem": "Optimize database query performance",
  "context": {
    "language": "python",
    "framework": "django",
    "codebase": "E-commerce platform with user management"
  },
  "requirements": ["scalability", "performance"]
}`);
  const [response, setResponse] = useState<any>(null);
  const [apiKey, setApiKey] = useState("");
  const { toast } = useToast();

  const solveMutation = useMutation({
    mutationFn: async (request: SolveRequest) => {
      if (!apiKey) {
        throw new Error("API key is required");
      }
      
      // Set auth header for this request
      const originalFetch = window.fetch;
      window.fetch = async (url, options = {}) => {
        const headers = {
          ...options.headers,
          'Authorization': `Bearer ${apiKey}`,
        };
        return originalFetch(url, { ...options, headers });
      };

      try {
        const result = await api.solve(request);
        window.fetch = originalFetch;
        return result;
      } catch (error) {
        window.fetch = originalFetch;
        throw error;
      }
    },
    onSuccess: (data) => {
      setResponse(data);
      toast({
        title: "Success",
        description: "API request completed successfully",
      });
    },
    onError: (error) => {
      setResponse({ error: error.message });
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSendRequest = () => {
    try {
      const parsedRequest = JSON.parse(requestBody);
      solveMutation.mutate(parsedRequest);
    } catch (error) {
      toast({
        title: "Invalid JSON",
        description: "Please check your request body format",
        variant: "destructive",
      });
    }
  };

  return (
    <section id="api" className="py-20 nexus-gray">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-4xl font-bold text-white mb-4">API Interface</h2>
          <p className="text-xl text-gray-400">RESTful endpoints for seamless integration with your development workflow</p>
        </div>

        <div className="grid lg:grid-cols-2 gap-12">
          {/* API Explorer */}
          <Card className="nexus-dark border-nexus-light">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-xl font-semibold text-white">API Explorer</CardTitle>
                <div className="flex items-center space-x-2">
                  <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                  <span className="text-sm text-gray-400">Live</span>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">API Key</label>
                <Input
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="nx_sk_live_..."
                  className="nexus-light border-nexus-light text-white font-mono text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Endpoint</label>
                <div className="flex">
                  <Select value={method} onValueChange={setMethod}>
                    <SelectTrigger className="w-24 nexus-light border-nexus-light rounded-r-none">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="POST">POST</SelectItem>
                      <SelectItem value="GET">GET</SelectItem>
                    </SelectContent>
                  </Select>
                  <Input
                    value={endpoint}
                    onChange={(e) => setEndpoint(e.target.value)}
                    className="flex-1 nexus-light border-nexus-light text-white font-mono text-sm rounded-l-none border-l-0"
                    readOnly
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Request Body</label>
                <Textarea
                  value={requestBody}
                  onChange={(e) => setRequestBody(e.target.value)}
                  className="nexus-light border-nexus-light text-white font-mono text-sm h-40"
                  placeholder="Enter your request JSON..."
                />
              </div>

              <Button 
                onClick={handleSendRequest}
                disabled={solveMutation.isPending}
                className="w-full nexus-primary hover:bg-indigo-700 py-3 font-medium transition-colors"
              >
                <Layers className="mr-2 w-4 h-4" />
                {solveMutation.isPending ? "Processing..." : "Send Request"}
              </Button>
            </CardContent>
          </Card>

          {/* Response Preview */}
          <Card className="nexus-dark border-nexus-light">
            <CardHeader>
              <CardTitle className="text-xl font-semibold text-white">Response Preview</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="bg-black rounded-lg p-4 font-mono text-sm min-h-[400px]">
                {response ? (
                  <>
                    <div className="text-green-400 mb-2">HTTP/1.1 200 OK</div>
                    <div className="text-gray-400 mb-4">Content-Type: application/json</div>
                    <pre className="text-gray-300 whitespace-pre-wrap">
                      {JSON.stringify(response, null, 2)}
                    </pre>
                  </>
                ) : (
                  <div className="text-gray-500 italic">
                    Response will appear here after sending a request...
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
}
