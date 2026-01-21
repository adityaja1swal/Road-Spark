import { motion } from 'framer-motion';
import { ArrowDown, Zap, Wind, Waves, BatteryCharging, Lightbulb } from 'lucide-react';
import heroImage from '@assets/generated_images/futuristic_energy_highway_night.png';

export default function Hero() {
  return (
    <section
      id="home"
      className="relative min-h-screen flex items-center justify-center overflow-hidden"
      data-testid="section-hero"
    >
      <div className="absolute inset-0">
        <img
          src={heroImage}
          alt="Futuristic energy highway"
          className="w-full h-full object-cover opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-background/80 via-background/60 to-background" />
        <div className="absolute inset-0 grid-bg opacity-50" />
      </div>

      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-primary/10 rounded-full blur-3xl float" />
        <div className="absolute bottom-1/3 right-1/4 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl float" style={{ animationDelay: '-2s' }} />
      </div>

      <div className="relative z-10 max-w-6xl mx-auto px-6 text-center">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
        >
          <h1 className="font-display text-5xl md:text-7xl lg:text-8xl font-bold tracking-tight mb-6">
            <span className="text-gradient glow-text">Green Energy</span>
            <br />
            <span className="text-foreground">From Every Road</span>
          </h1>

          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-12 leading-relaxed">
            Revolutionizing sustainable energy by harvesting electricity from passing vehicles
            through advanced windmill dynamos, piezoelectric sensors, and triboelectric nanogenerators.
          </p>

          <div className="flex flex-wrap justify-center gap-3 mb-16">
            <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl glass glow-box">
              <Wind className="w-4 h-4 text-primary" />
              <span className="text-xs font-medium">Windmill Dynamos</span>
            </div>
            <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl glass glow-box">
              <Waves className="w-4 h-4 text-cyan-400" />
              <span className="text-xs font-medium">Piezoelectric</span>
            </div>
            <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl glass glow-box">
              <Zap className="w-4 h-4 text-emerald-400" />
              <span className="text-xs font-medium">Triboelectric</span>
            </div>
            <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl glass glow-box">
              <BatteryCharging className="w-4 h-4 text-purple-400" />
              <span className="text-xs font-medium">Wireless Charging</span>
            </div>
            <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl glass glow-box">
              <Lightbulb className="w-4 h-4 text-amber-400" />
              <span className="text-xs font-medium">Smart Lights</span>
            </div>
            <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl glass glow-box">
              <Zap className="w-4 h-4 text-cyan-400" />
              <span className="text-xs font-medium">Noise</span>
            </div>
          </div>

          <motion.a
            href="#projects"
            className="inline-flex items-center gap-2 text-muted-foreground hover:text-primary transition-colors"
            animate={{ y: [0, 10, 0] }}
            transition={{ duration: 2, repeat: Infinity }}
            data-testid="link-explore"
            onClick={(e) => {
              e.preventDefault();
              const projectsSection = document.getElementById('projects');
              if (projectsSection) {
                projectsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }
            }}
          >
            <span className="text-sm">Explore Our Projects</span>
            <ArrowDown className="w-4 h-4" />
          </motion.a>
        </motion.div>
      </div>

      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-background to-transparent" />
    </section>
  );
}
