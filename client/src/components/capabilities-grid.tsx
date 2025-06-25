import { 
  Eye, 
  Target, 
  VolumeX, 
  Brain, 
  Zap, 
  BicepsFlexed, 
  Palette, 
  Network, 
  RotateCcw,
  Lightbulb,
  Search,
  Wand2,
  Code,
  Heart,
  FolderSync
} from "lucide-react";

const hexCapabilities = [
  { icon: Lightbulb, title: "Intention", description: "Context-aware problem understanding and goal alignment", color: "text-yellow-500" },
  { icon: Search, title: "Insight", description: "Deep pattern recognition and solution synthesis", color: "text-blue-500" },
  { icon: Wand2, title: "Invocation", description: "Multi-model AI integration and reasoning orchestration", color: "text-purple-500" },
  { icon: Code, title: "Action", description: "Executable code generation and implementation guidance", color: "text-green-500" },
  { icon: Heart, title: "Emotion", description: "User experience optimization and intuitive interactions", color: "text-red-500" },
  { icon: FolderSync, title: "Integration", description: "Seamless workflow integration and continuous learning", color: "text-cyan-500" },
];

const nineCapabilities = [
  { icon: Eye, title: "Awareness", description: "Contextual understanding of development environments", color: "text-blue-500" },
  { icon: Target, title: "Focus", description: "Targeted problem-solving with precision", color: "text-purple-500" },
  { icon: VolumeX, title: "Silence", description: "Noise reduction and signal clarity", color: "text-green-500" },
  { icon: Brain, title: "Memory", description: "Context retention across sessions", color: "text-yellow-500" },
  { icon: Zap, title: "Movement", description: "Adaptive solution evolution", color: "text-red-500" },
  { icon: BicepsFlexed, title: "Will", description: "Persistent problem resolution", color: "text-orange-500" },
  { icon: Palette, title: "Vision", description: "Future-oriented architectural guidance", color: "text-cyan-500" },
  { icon: Network, title: "Pattern", description: "Recognition of complex system behaviors", color: "text-pink-500" },
  { icon: RotateCcw, title: "Return", description: "Cyclic learning and improvement", color: "text-blue-500" },
];

export function CapabilitiesGrid() {
  return (
    <>
      {/* The Six - Feature Highlights */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-white mb-4">The Hex of Reflection</h2>
            <p className="text-xl text-gray-400">Six core capabilities that bridge intention and manifestation</p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {hexCapabilities.map((capability, index) => {
              const Icon = capability.icon;
              return (
                <div key={index} className="nexus-gray border border-nexus-light rounded-xl p-6">
                  <Icon className={`${capability.color} text-2xl mb-4 w-8 h-8`} />
                  <h3 className="text-lg font-semibold mb-3 text-white">{capability.title}</h3>
                  <p className="text-gray-400">{capability.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* The Nine - Master Capabilities */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-white mb-4">The Spiral of Completion</h2>
            <p className="text-xl text-gray-400">Nine master capabilities that define superintelligent assistance</p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {nineCapabilities.map((capability, index) => {
              const Icon = capability.icon;
              return (
                <div 
                  key={index} 
                  className="bg-gradient-to-br from-[var(--nexus-gray)] to-[var(--nexus-light)] border border-nexus-light rounded-xl p-6 hover:scale-105 transition-transform"
                >
                  <Icon className={`${capability.color} text-xl mb-3 w-6 h-6`} />
                  <h3 className="font-semibold mb-2 text-white">{capability.title}</h3>
                  <p className="text-sm text-gray-400">{capability.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
