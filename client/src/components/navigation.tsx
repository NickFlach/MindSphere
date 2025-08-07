import { Button } from "@/components/ui/button";
import { Hexagon, User, BarChart3 } from "lucide-react";
import { Link } from "wouter";

interface NavigationProps {
  onGetApiKey: () => void;
}

export function Navigation({ onGetApiKey }: NavigationProps) {
  return (
    <nav className="nexus-gray border-b border-nexus-light sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center space-x-8">
            <div className="flex items-center space-x-3">
              <Hexagon className="text-nexus-primary text-2xl w-8 h-8" />
              <span className="text-xl font-bold text-white">NEXUS</span>
              <span className="text-xs nexus-primary px-2 py-1 rounded-full text-white">
                AI Superintelligence
              </span>
            </div>
            <div className="hidden md:flex space-x-6">
              <a href="#api" className="text-gray-300 hover:text-white transition-colors">
                API
              </a>
              <a href="#docs" className="text-gray-300 hover:text-white transition-colors">
                Documentation
              </a>
              <a href="#console" className="text-gray-300 hover:text-white transition-colors">
                Console
              </a>
              <Link href="/dashboard" className="text-gray-300 hover:text-white transition-colors flex items-center gap-1">
                <BarChart3 className="w-4 h-4" />
                Dashboard
              </Link>
              <a href="#pricing" className="text-gray-300 hover:text-white transition-colors">
                Pricing
              </a>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <Button 
              onClick={onGetApiKey}
              className="nexus-primary hover:bg-indigo-700 px-4 py-2 rounded-lg transition-colors"
            >
              Get API Key
            </Button>
            <Link href="/profile" className="text-gray-300 hover:text-white">
              <User className="w-5 h-5" />
            </Link>
          </div>
        </div>
      </div>
    </nav>
  );
}
