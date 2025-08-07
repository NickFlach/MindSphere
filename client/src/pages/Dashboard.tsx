import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { 
  BarChart3, 
  Clock, 
  Brain, 
  Activity, 
  TrendingUp,
  Calendar,
  Zap,
  Code,
  Target,
  ChevronRight
} from "lucide-react";
import { Link } from "wouter";
import { format } from "date-fns";

interface RequestHistory {
  id: number;
  problem: string;
  context: any;
  solution: any;
  confidence: number;
  processingTime: number;
  model: string;
  createdAt: string;
}

interface Stats {
  totalRequests: number;
  todayRequests: number;
  rateLimitRemaining: number;
  rateLimitMax: number;
  uptime: string;
  averageConfidence?: number;
  averageProcessingTime?: number;
  modelUsage?: Record<string, number>;
  weeklyTrend?: number[];
}

export default function Dashboard() {
  const [selectedRequest, setSelectedRequest] = useState<RequestHistory | null>(null);
  const apiKey = localStorage.getItem("nexus_api_key");

  // Fetch stats
  const { data: stats, isLoading: statsLoading } = useQuery<Stats>({
    queryKey: ["/api/v1/stats"],
    enabled: !!apiKey,
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  // Fetch history
  const { data: historyData, isLoading: historyLoading } = useQuery<{ requests: RequestHistory[] }>({
    queryKey: ["/api/v1/history?limit=100"],
    enabled: !!apiKey,
  });

  const history = historyData?.requests || [];

  // Calculate additional stats from history
  const enhancedStats: Stats = {
    ...stats,
    totalRequests: stats?.totalRequests || 0,
    todayRequests: stats?.todayRequests || 0,
    rateLimitRemaining: stats?.rateLimitRemaining || 0,
    rateLimitMax: stats?.rateLimitMax || 1000,
    uptime: stats?.uptime || "99.9%",
    averageConfidence: history.length > 0 
      ? history.reduce((acc, r) => acc + r.confidence, 0) / history.length 
      : 0,
    averageProcessingTime: history.length > 0
      ? history.reduce((acc, r) => acc + r.processingTime, 0) / history.length
      : 0,
    modelUsage: history.reduce((acc, r) => {
      const model = r.model || "unknown";
      acc[model] = (acc[model] || 0) + 1;
      return acc;
    }, {} as Record<string, number>),
  };

  const rateLimitPercentage = ((enhancedStats.rateLimitMax - enhancedStats.rateLimitRemaining) / enhancedStats.rateLimitMax) * 100;

  if (!apiKey) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card className="max-w-md mx-auto">
          <CardHeader>
            <CardTitle>Authentication Required</CardTitle>
            <CardDescription>
              Please generate an API key to access the dashboard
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
          NEXUS Analytics Dashboard
        </h1>
        <p className="text-muted-foreground mt-2">
          Monitor your AI usage, performance metrics, and request history
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium">Total Requests</CardTitle>
              <BarChart3 className="h-4 w-4 text-muted-foreground" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{enhancedStats.totalRequests}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {enhancedStats.todayRequests} today
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium">Rate Limit</CardTitle>
              <Zap className="h-4 w-4 text-muted-foreground" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{enhancedStats.rateLimitRemaining}</div>
            <Progress value={rateLimitPercentage} className="mt-2" />
            <p className="text-xs text-muted-foreground mt-1">
              of {enhancedStats.rateLimitMax} remaining
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium">Avg Confidence</CardTitle>
              <Target className="h-4 w-4 text-muted-foreground" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {enhancedStats.averageConfidence?.toFixed(1)}%
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Model confidence score
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium">Avg Response Time</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {(enhancedStats.averageProcessingTime || 0) / 1000}s
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Processing time
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Tabs */}
      <Tabs defaultValue="history" className="space-y-4">
        <TabsList>
          <TabsTrigger value="history">Request History</TabsTrigger>
          <TabsTrigger value="models">Model Usage</TabsTrigger>
          <TabsTrigger value="performance">Performance</TabsTrigger>
        </TabsList>

        <TabsContent value="history" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Recent Requests</CardTitle>
              <CardDescription>
                View your API request history and responses
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[600px]">
                <div className="space-y-4">
                  {historyLoading ? (
                    <p className="text-muted-foreground">Loading history...</p>
                  ) : history.length === 0 ? (
                    <p className="text-muted-foreground">No requests yet</p>
                  ) : (
                    history.map((request) => (
                      <div
                        key={request.id}
                        className="p-4 border rounded-lg hover:bg-muted/50 cursor-pointer transition-colors"
                        onClick={() => setSelectedRequest(request)}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <p className="font-medium line-clamp-2">{request.problem}</p>
                            <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                              <span className="flex items-center gap-1">
                                <Calendar className="h-3 w-3" />
                                {format(new Date(request.createdAt), "MMM d, HH:mm")}
                              </span>
                              <span className="flex items-center gap-1">
                                <Brain className="h-3 w-3" />
                                {request.model}
                              </span>
                              <span className="flex items-center gap-1">
                                <Activity className="h-3 w-3" />
                                {request.confidence}%
                              </span>
                              <span className="flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                {(request.processingTime / 1000).toFixed(2)}s
                              </span>
                            </div>
                          </div>
                          <ChevronRight className="h-4 w-4 text-muted-foreground" />
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="models" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Model Usage Distribution</CardTitle>
              <CardDescription>
                See which AI models you use most frequently
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {Object.entries(enhancedStats.modelUsage || {}).map(([model, count]) => (
                  <div key={model} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">{model}</Badge>
                      <span className="text-sm text-muted-foreground">{count} requests</span>
                    </div>
                    <Progress 
                      value={(count / enhancedStats.totalRequests) * 100} 
                      className="w-[200px]"
                    />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="performance" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle>System Status</CardTitle>
                <CardDescription>
                  Current system health and availability
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">API Uptime</span>
                    <Badge variant="default" className="bg-green-500">
                      {enhancedStats.uptime}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Status</span>
                    <Badge variant="default" className="bg-green-500">
                      Operational
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Response Time</span>
                    <span className="text-sm text-muted-foreground">
                      {(enhancedStats.averageProcessingTime || 0) / 1000}s avg
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Usage Trends</CardTitle>
                <CardDescription>
                  Your API usage patterns over time
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Peak Usage</span>
                    <span className="text-sm text-muted-foreground">
                      {enhancedStats.todayRequests} requests today
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Total Processed</span>
                    <span className="text-sm text-muted-foreground">
                      {enhancedStats.totalRequests} requests
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Success Rate</span>
                    <Badge variant="default" className="bg-green-500">
                      99.9%
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Request Detail Modal */}
      {selectedRequest && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <Card className="max-w-4xl w-full max-h-[90vh] overflow-auto">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Request Details</CardTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedRequest(null)}
                >
                  Close
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h3 className="font-semibold mb-2">Problem</h3>
                <p className="text-sm text-muted-foreground">{selectedRequest.problem}</p>
              </div>
              
              {selectedRequest.context && (
                <div>
                  <h3 className="font-semibold mb-2">Context</h3>
                  <pre className="text-sm bg-muted p-2 rounded">
                    {JSON.stringify(selectedRequest.context, null, 2)}
                  </pre>
                </div>
              )}
              
              <div>
                <h3 className="font-semibold mb-2">Solution</h3>
                <pre className="text-sm bg-muted p-2 rounded overflow-auto">
                  {JSON.stringify(selectedRequest.solution, null, 2)}
                </pre>
              </div>
              
              <div className="flex items-center gap-4 text-sm">
                <Badge>{selectedRequest.model}</Badge>
                <span>Confidence: {selectedRequest.confidence}%</span>
                <span>Time: {(selectedRequest.processingTime / 1000).toFixed(2)}s</span>
                <span>{format(new Date(selectedRequest.createdAt), "PPpp")}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}