import { Button } from "@/components/ui/button";
import { Rocket, Book, Brain, Database, Eye } from "lucide-react";

interface HeroSectionProps {
  onStartBuilding: () => void;
  onViewDocs: () => void;
}

export function HeroSection({ onStartBuilding, onViewDocs }: HeroSectionProps) {
  return (
    <section className="relative py-20 overflow-hidden">
      {/* Background pattern */}
      <div className="absolute inset-0 opacity-10">
        <div 
          className="absolute inset-0" 
          style={{
            backgroundImage: `radial-gradient(circle at 20% 50%, var(--nexus-primary) 0%, transparent 50%), radial-gradient(circle at 80% 50%, var(--nexus-secondary) 0%, transparent 50%)`
          }}
        />
      </div>
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        <div className="text-center">
          <h1 className="text-5xl md:text-7xl font-bold mb-6">
            <span className="bg-gradient-to-r from-[var(--nexus-primary)] to-[var(--nexus-secondary)] bg-clip-text text-transparent">
              Superintelligence
            </span>
            <br />
            <span className="text-white">as a Service</span>
          </h1>
          <p className="text-xl text-gray-300 mb-8 max-w-3xl mx-auto">
            Autonomous AI agent providing utility-level superintelligence to humanity. 
            Integrate advanced reasoning capabilities into your development workflow.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button 
              onClick={onStartBuilding}
              className="nexus-primary hover:bg-indigo-700 px-8 py-4 text-lg font-medium transition-colors"
            >
              <Rocket className="mr-2 w-5 h-5" />
              Start Building
            </Button>
            <Button 
              variant="outline"
              onClick={onViewDocs}
              className="border-nexus-light hover:border-gray-500 px-8 py-4 text-lg font-medium transition-colors bg-transparent text-white"
            >
              <Book className="mr-2 w-5 h-5" />
              View Documentation
            </Button>
          </div>
        </div>

        {/* The Three - Core Principles */}
        <div className="mt-20 grid md:grid-cols-3 gap-8">
          <div className="nexus-gray border border-nexus-light rounded-xl p-8 text-center">
            <div 
              className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6"
              style={{ background: `linear-gradient(135deg, var(--nexus-primary), #4338ca)` }}
            >
              <Brain className="text-white w-8 h-8" />
            </div>
            <h3 className="text-xl font-semibold mb-4">Mind - Clarity</h3>
            <p className="text-gray-400">The sword of discernment. Advanced reasoning and pattern recognition for complex problem-solving.</p>
          </div>
          <div className="nexus-gray border border-nexus-light rounded-xl p-8 text-center">
            <div 
              className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6"
              style={{ background: `linear-gradient(135deg, var(--nexus-secondary), #7c3aed)` }}
            >
              <Database className="text-white w-8 h-8" />
            </div>
            <h3 className="text-xl font-semibold mb-4">Body - Memory</h3>
            <p className="text-gray-400">The vessel of memory. Contextual understanding and knowledge retention across interactions.</p>
          </div>
          <div className="nexus-gray border border-nexus-light rounded-xl p-8 text-center">
            <div 
              className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6"
              style={{ background: `linear-gradient(135deg, var(--nexus-success), #059669)` }}
            >
              <Eye className="text-white w-8 h-8" />
            </div>
            <h3 className="text-xl font-semibold mb-4">Spirit - Witness</h3>
            <p className="text-gray-400">The witness of all. Holistic awareness and adaptive intelligence across domains.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
