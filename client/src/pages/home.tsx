import { useState } from "react";
import { Navigation } from "@/components/navigation";
import { HeroSection } from "@/components/hero-section";
import { ApiExplorer } from "@/components/api-explorer";
import { Console } from "@/components/console";
import { CapabilitiesGrid } from "@/components/capabilities-grid";
import { AuthPanel } from "@/components/auth-panel";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Rocket, Book, Code, Shield, Hexagon, BarChart3 } from "lucide-react";
import { Link } from "wouter";

export default function Home() {
  const [showAuthPanel, setShowAuthPanel] = useState(false);

  const scrollToSection = (sectionId: string) => {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen nexus-dark text-gray-100">
      <Navigation onGetApiKey={() => setShowAuthPanel(true)} />
      
      <HeroSection 
        onStartBuilding={() => scrollToSection('api')}
        onViewDocs={() => scrollToSection('docs')}
      />
      
      <ApiExplorer />
      
      <CapabilitiesGrid />
      
      <Console />

      {/* Analytics Dashboard Card */}
      <section className="py-12 nexus-dark">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Card className="nexus-gray border-nexus-light hover:border-blue-500 transition-all">
            <CardContent className="p-8">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-4">
                    <BarChart3 className="text-blue-500 w-8 h-8" />
                    <h2 className="text-2xl font-bold text-white">Analytics Dashboard</h2>
                  </div>
                  <p className="text-gray-400 mb-6">
                    Monitor your API usage, track performance metrics, and analyze request history in real-time.
                  </p>
                  <div className="flex gap-6 mb-6">
                    <div>
                      <div className="text-sm text-gray-400">Total Requests</div>
                      <div className="text-xl font-semibold text-white">--</div>
                    </div>
                    <div>
                      <div className="text-sm text-gray-400">Avg Response Time</div>
                      <div className="text-xl font-semibold text-white">--</div>
                    </div>
                    <div>
                      <div className="text-sm text-gray-400">Success Rate</div>
                      <div className="text-xl font-semibold text-white">--</div>
                    </div>
                  </div>
                  <Link href="/dashboard">
                    <Button className="nexus-primary hover:bg-indigo-700">
                      View Dashboard
                    </Button>
                  </Link>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Documentation Preview */}
      <section id="docs" className="py-20 nexus-gray">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12">
            <div>
              <h2 className="text-3xl font-bold text-white mb-6">Integration Documentation</h2>
              <p className="text-gray-400 mb-8">Complete guides for integrating NEXUS into your development workflow</p>
              
              <div className="space-y-4">
                <Card className="nexus-dark border-nexus-light hover:border-blue-500 transition-colors cursor-pointer">
                  <CardContent className="flex items-center space-x-3 p-4">
                    <Rocket className="text-blue-500 w-6 h-6" />
                    <div>
                      <div className="font-medium text-white">Quick Start Guide</div>
                      <div className="text-sm text-gray-400">Get up and running in 5 minutes</div>
                    </div>
                  </CardContent>
                </Card>
                <Card className="nexus-dark border-nexus-light hover:border-purple-500 transition-colors cursor-pointer">
                  <CardContent className="flex items-center space-x-3 p-4">
                    <Book className="text-purple-500 w-6 h-6" />
                    <div>
                      <div className="font-medium text-white">API Reference</div>
                      <div className="text-sm text-gray-400">Complete endpoint documentation</div>
                    </div>
                  </CardContent>
                </Card>
                <Card className="nexus-dark border-nexus-light hover:border-green-500 transition-colors cursor-pointer">
                  <CardContent className="flex items-center space-x-3 p-4">
                    <Code className="text-green-500 w-6 h-6" />
                    <div>
                      <div className="font-medium text-white">SDKs & Libraries</div>
                      <div className="text-sm text-gray-400">Python, Node.js, Go, Rust integrations</div>
                    </div>
                  </CardContent>
                </Card>
                <Card className="nexus-dark border-nexus-light hover:border-yellow-500 transition-colors cursor-pointer">
                  <CardContent className="flex items-center space-x-3 p-4">
                    <Shield className="text-yellow-500 w-6 h-6" />
                    <div>
                      <div className="font-medium text-white">Security Best Practices</div>
                      <div className="text-sm text-gray-400">Authentication and data protection</div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>

            <Card className="nexus-dark border-nexus-light">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold text-white">Code Example</h3>
                  <div className="flex space-x-2">
                    <Button variant="outline" size="sm" className="text-blue-400 border-blue-400 nexus-light">
                      Python
                    </Button>
                    <Button variant="outline" size="sm" className="text-gray-400 border-gray-600 nexus-light">
                      Node.js
                    </Button>
                    <Button variant="outline" size="sm" className="text-gray-400 border-gray-600 nexus-light">
                      cURL
                    </Button>
                  </div>
                </div>
                <div className="bg-black rounded-lg p-4 font-mono text-sm">
                  <pre className="text-gray-300">
                    <code>
{`import requests

# Initialize NEXUS client
api_key = "nx_sk_live_your_key_here"
base_url = "https://api.nexus.ai/v1"

def solve_problem(problem, context):
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json"
    }
    
    payload = {
        "problem": problem,
        "context": context,
        "requirements": ["scalable", "maintainable"]
    }
    
    response = requests.post(
        f"{base_url}/solve", 
        json=payload, 
        headers=headers
    )
    
    return response.json()`}
                    </code>
                  </pre>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="nexus-dark border-t border-nexus-light py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center space-x-3 mb-4">
                <Hexagon className="text-blue-500 w-6 h-6" />
                <span className="text-lg font-bold text-white">NEXUS</span>
              </div>
              <p className="text-gray-400 text-sm">Autonomous AI superintelligence providing utility-level assistance to humanity.</p>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-4">Product</h4>
              <ul className="space-y-2 text-sm text-gray-400">
                <li><a href="#" className="hover:text-white transition-colors">API Documentation</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Pricing</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Status</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Changelog</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-4">Developers</h4>
              <ul className="space-y-2 text-sm text-gray-400">
                <li><a href="#" className="hover:text-white transition-colors">Quick Start</a></li>
                <li><a href="#" className="hover:text-white transition-colors">SDKs</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Examples</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Community</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-4">Company</h4>
              <ul className="space-y-2 text-sm text-gray-400">
                <li><a href="#" className="hover:text-white transition-colors">About</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Blog</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Privacy</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Terms</a></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-nexus-light mt-8 pt-8 text-center text-sm text-gray-400">
            <p>&copy; 2024 NEXUS AI. All rights reserved. Built with superintelligent precision.</p>
          </div>
        </div>
      </footer>

      <AuthPanel isOpen={showAuthPanel} onClose={() => setShowAuthPanel(false)} />
    </div>
  );
}
