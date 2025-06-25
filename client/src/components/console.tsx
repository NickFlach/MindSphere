import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/api";
import { useEffect, useState } from "react";
import { Copy } from "lucide-react";

export function Console() {
  const [logs, setLogs] = useState([
    { time: "12:45:23", type: "INFO", message: "Request processed successfully" },
    { time: "12:45:18", type: "PROC", message: "Analyzing codebase context..." },
    { time: "12:45:15", type: "AUTH", message: "API key validated" },
    { time: "12:45:10", type: "CONN", message: "Connection established" },
  ]);

  const { data: stats } = useQuery({
    queryKey: ['/api/v1/stats'],
    refetchInterval: 30000, // Refresh every 30 seconds
    retry: false,
  });

  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date();
      const timestamp = now.toLocaleTimeString("en-US", {
        hour12: false,
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
      
      const messages = [
        "Processing AI request...",
        "Context analysis complete",
        "Generating solution recommendations",
        "Response optimization in progress",
        "Client connection established",
      ];
      
      const types = ["INFO", "PROC", "AUTH", "CONN"];
      const randomMessage = messages[Math.floor(Math.random() * messages.length)];
      const randomType = types[Math.floor(Math.random() * types.length)];
      
      setLogs(prev => [
        { time: timestamp, type: randomType, message: randomMessage },
        ...prev.slice(0, 6)
      ]);
    }, 8000);

    return () => clearInterval(interval);
  }, []);

  const getTypeColor = (type: string) => {
    switch (type) {
      case "INFO": return "text-green-400";
      case "PROC": return "text-blue-400";
      case "AUTH": return "text-yellow-400";
      case "CONN": return "text-green-400";
      default: return "text-gray-400";
    }
  };

  return (
    <section id="console" className="py-20 nexus-gray">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-12">
          {/* Authentication Panel */}
          <Card className="nexus-dark border-nexus-light">
            <CardHeader>
              <CardTitle className="text-2xl font-semibold text-white">Secure Authentication</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">API Secret</label>
                <div className="flex">
                  <input
                    type="password"
                    value="nx_sk_live_abc123xyz789..."
                    className="flex-1 nexus-light border border-nexus-light rounded-l-lg px-3 py-2 text-white font-mono text-sm"
                    readOnly
                  />
                  <button className="nexus-light border border-nexus-light border-l-0 rounded-r-lg px-3 py-2 hover:bg-gray-700 transition-colors">
                    <Copy className="w-4 h-4 text-gray-400" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="nexus-light rounded-lg p-4">
                  <div className="text-2xl font-bold text-green-400">
                    {stats?.uptime || "99.9%"}
                  </div>
                  <div className="text-sm text-gray-400">Uptime</div>
                </div>
                <div className="nexus-light rounded-lg p-4">
                  <div className="text-2xl font-bold text-blue-400">
                    {stats?.todayRequests || "847"}
                  </div>
                  <div className="text-sm text-gray-400">API Calls Today</div>
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm text-gray-300">Rate Limit</span>
                  <span className="text-sm text-gray-400">
                    {stats ? `${stats.rateLimitMax - stats.rateLimitRemaining}/${stats.rateLimitMax}` : "156/1000"}
                  </span>
                </div>
                <div className="w-full nexus-light rounded-full h-2">
                  <div 
                    className="bg-blue-500 h-2 rounded-full" 
                    style={{ 
                      width: stats ? `${((stats.rateLimitMax - stats.rateLimitRemaining) / stats.rateLimitMax) * 100}%` : "15.6%" 
                    }}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Real-time Console */}
          <Card className="nexus-dark border-nexus-light">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-2xl font-semibold text-white">Live Console</CardTitle>
                <div className="flex items-center space-x-2">
                  <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></span>
                  <span className="text-sm text-gray-400">Active</span>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="bg-black rounded-lg p-4 h-64 overflow-y-auto font-mono text-sm">
                <div className="space-y-2">
                  {logs.map((log, index) => (
                    <div key={index} className="flex items-start space-x-2">
                      <span className="text-gray-500 text-xs">{log.time}</span>
                      <span className={`${getTypeColor(log.type)} font-medium`}>[{log.type}]</span>
                      <span className="text-gray-300">{log.message}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex items-center">
                  <span className="text-blue-400">nexus@ai:~$</span>
                  <span className="ml-2 animate-pulse">█</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
}
