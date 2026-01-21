import { useState } from 'react';
import { Wind, Waves, Zap, BatteryCharging, Lightbulb, Network, Eye } from 'lucide-react';
import { useLocation } from 'wouter';
import Navigation from '@/components/Navigation';
import Hero from '@/components/Hero';
import TeamSection from '@/components/TeamSection';
import Footer from '@/components/Footer';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function Home() {
  const [, setLocation] = useLocation();
  const [selectedCircuit, setSelectedCircuit] = useState<typeof projects[0] | null>(null);
  const [isCircuitModalOpen, setIsCircuitModalOpen] = useState(false);

  const projects = [
    {
      id: 'noiseelectric',
      title: 'Noise Electric Generation',
      subtitle: 'Sound-to-Electricity',
      description: 'A special device mounted on top of a vehicle captures noise energy and converts it into electricity. This generated power can be used to charge the car battery and provide a mileage boost for electric vehicles.',
      icon: <Waves className="w-6 h-6" />,
      iconColor: 'text-cyan-400',
      bgColor: 'from-cyan-500/10 to-blue-500/10',
      btnHover: 'hover:bg-cyan-950 hover:border-cyan-700 hover:text-cyan-100',
      physics: [
        'Acoustic Energy Harvesting: Sound waves induce vibrations in the transducer membrane',
        'Piezoelectric/Capacitive Effect: Vibrations are converted to electrical voltage',
        'Power Management: Rectification and regulation circuits store energy in the battery',
        'Mileage Boost: Supplemental power increases EV range by offsetting auxiliary loads',
      ],
      circuitDescription: "A piezoelectric or MEMS microphone array is connected to a rectifier and a boost converter. The rectified DC is stored in a supercapacitor or directly charges the car battery. A microcontroller monitors voltage and switches charging to the battery when a threshold is reached. This setup provides a small but continuous energy input, improving overall EV efficiency."
    },
    {
      id: 'windmill',
      title: 'Windmill Dynamo Generation',
      subtitle: 'Air Flow Energy',
      description: 'Vehicles create powerful air currents as they pass. Our vertical axis windmills with integrated dynamo motors capture this kinetic energy, converting vehicle-induced wind into clean electricity.',
      icon: <Wind className="w-6 h-6" />,
      iconColor: 'text-sky-400',
      bgColor: 'from-sky-500/10 to-cyan-500/10',
      btnHover: 'hover:bg-sky-950 hover:border-sky-700 hover:text-sky-100',
      physics: [
        'Kinetic Energy Conversion: Moving air molecules transfer momentum to turbine blades',
        'Electromagnetic Induction: Rotating magnets in dynamo generate alternating current',
        'Bernoulli\'s Principle: Velocity differences create pressure gradients for optimal spin',
        'Angular Momentum: Flywheel effect maintains consistent rotation between vehicles',
      ],
      circuitDescription: "The windmill circuit utilizes a dynamo motor (3-phase or DC) connected to a bridge rectifier to convert the generated AC voltage into DC. A smoothing capacitor (e.g., 1000µF) filters the ripples, and a voltage regulator (like LM7805 or LM317) stabilizes the output to 5V or 12V for charging the battery bank."
    },
    {
      id: 'piezoelectric',
      title: 'Piezoelectric Road Sensors',
      subtitle: 'Pressure Energy',
      description: 'Embedded beneath the road surface, piezoelectric crystals generate electrical charge when compressed by passing vehicles. Each wheel creates a pulse of clean energy.',
      icon: <Waves className="w-6 h-6" />,
      iconColor: 'text-indigo-400',
      bgColor: 'from-indigo-500/10 to-blue-500/10',
      btnHover: 'hover:bg-indigo-950 hover:border-indigo-700 hover:text-indigo-100',
      physics: [
        'Piezoelectric Effect: Mechanical stress displaces ions in crystal lattice, creating voltage',
        'Direct Conversion: No moving parts—pressure directly becomes electrical potential',
        'Crystalline Structure: Asymmetric crystals (quartz, PZT) maximize charge separation',
        'Frequency Response: Rapid deformation cycles match traffic patterns for efficiency',
      ],
      circuitDescription: "Piezoelectric sensors are high-impedance AC sources. Multiple piezo elements are connected in parallel to increase the current output. The erratic AC signal is passed through a full-wave bridge rectifier (using Schottky diodes for low voltage drop) and accumulated in a capacitor before being regulated."
    },
    {
      id: 'triboelectric',
      title: 'Triboelectric Nanogenerators',
      subtitle: 'Contact Energy',
      description: 'Under road bumps, triboelectric nanogenerator (TENG) layers harvest energy through contact electrification. When vehicles compress the bump, friction between materials generates substantial electrical output.',
      icon: <Zap className="w-6 h-6" />,
      iconColor: 'text-emerald-400',
      bgColor: 'from-emerald-500/10 to-green-500/10',
      btnHover: 'hover:bg-emerald-950 hover:border-emerald-700 hover:text-emerald-100',
      physics: [
        'Triboelectric Effect: Contact between different materials transfers electrons',
        'Electrostatic Induction: Separation of charged surfaces induces current flow',
        'Nanoscale Engineering: Surface patterns maximize contact area and charge density',
        'Capacitive Mechanism: Periodic contact-separation cycles drive electron oscillation',
      ],
      circuitDescription: "TENGs generate very high voltage but low current AC spikes. A specialized power management circuit is used, often involving a transformer or a switched-capacitor circuit to step down the voltage. The rectified output charges a storage capacitor."
    },
    {
      id: 'wireless',
      title: 'Wireless Charging Lanes',
      subtitle: 'Inductive Energy',
      description: 'Insulated copper coils embedded in dedicated road lanes enable dynamic wireless charging. Electric vehicles receive power as they drive, extending range indefinitely on equipped highways.',
      icon: <BatteryCharging className="w-6 h-6" />,
      iconColor: 'text-purple-400',
      bgColor: 'from-purple-500/10 to-pink-500/10',
      btnHover: 'hover:bg-purple-950 hover:border-purple-700 hover:text-purple-100',
      physics: [
        'Electromagnetic Induction: Alternating current in primary coil induces voltage in secondary',
        'Resonant Coupling: Matched frequencies between coils maximize power transfer efficiency',
        'Magnetic Field Shaping: Ferrite cores focus magnetic flux toward vehicle receiver',
        'Lenz\'s Law: Induced current opposes flux change, enabling continuous energy flow',
      ],
      circuitDescription: "The transmitter circuit uses a high-frequency oscillator (e.g., utilizing MOSFETs in a ZVS driver configuration) to drive the primary coil. The receiver coil on the vehicle is tuned to the same resonant frequency. The received AC is rectified and regulated to charge the EV battery safely."
    },
    {
      id: 'streetlights',
      title: 'Automatic Street Lighting',
      subtitle: 'Smart Illumination',
      description: 'Photoresistor sensors detect ambient light levels, automatically switching street lights on at dusk and off at dawn. The harvested road energy powers this intelligent lighting grid.',
      icon: <Lightbulb className="w-6 h-6" />,
      iconColor: 'text-amber-400',
      bgColor: 'from-amber-500/10 to-yellow-500/10',
      btnHover: 'hover:bg-amber-950 hover:border-amber-700 hover:text-amber-100',
      physics: [
        'Photoelectric Effect: Photons release electrons in semiconductor materials',
        'Variable Resistance: Light intensity inversely affects photoresistor conductivity',
        'Threshold Switching: Comparator circuits trigger relays at calibrated lux levels',
        'Feedback Control: Continuous monitoring adjusts brightness for optimal efficiency',
      ],
      circuitDescription: "An LDR (Light Dependent Resistor) forms a voltage divider. When light levels drop, the LDR resistance increases, changing the base voltage of a transistor (e.g., BC547). This transistor acts as a switch to energize a relay or MOSFET, completing the circuit for the street lights."
    },
    {
      id: 'combined',
      title: 'Smart City Integration',
      subtitle: 'Complete System',
      description: 'All five technologies work together to create a sustainable smart city infrastructure. Energy harvested from traffic powers the city\'s needs in a complete closed-loop system, demonstrating how individual components integrate into a unified hardware project.',
      icon: <Network className="w-6 h-6" />,
      iconColor: 'text-rose-400',
      bgColor: 'from-rose-500/10 to-orange-500/10',
      btnHover: 'hover:bg-rose-950 hover:border-rose-700 hover:text-rose-100',
      physics: [
        'Energy Harvesting: Multiple sources capture kinetic and environmental energy',
        'Power Conditioning: Rectifiers and converters standardize variable inputs',
        'Battery Management: Smart charging optimizes storage and distribution',
        'Load Balancing: Priority systems ensure critical components remain powered',
        'System Integration: All components communicate via microcontroller network',
      ],
      circuitDescription: "The integrated system combines all individual harvesting outputs into a central DC bus. A microcontroller (like Arduino or ESP32) monitors the battery voltage and energy input/output, intelligently controlling the load distribution to street lights and wireless charging pads based on available power."
    }
  ];

  const ProjectCard = ({ project, index }: { project: typeof projects[0], index: number }) => (
    <div>
      <Card className={`p-8 bg-gradient-to-br ${project.bgColor} border-white/10 hover:border-white/20 transition-all duration-300 h-full flex flex-col min-h-[480px]`}>
        {/* Icon and Title */}
        <div className="flex items-start gap-4 mb-6">
          <div className={`p-4 bg-background/50 rounded-xl ${project.iconColor}`}>
            {project.icon}
          </div>
          <div className="flex-1">
            <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
              {project.subtitle}
            </div>
            <h3 className="font-display text-xl font-bold tracking-tight">
              {project.title}
            </h3>
          </div>
        </div>

        {/* Description */}
        <p className="text-sm text-muted-foreground mb-4 leading-relaxed">
          {project.description}
        </p>

        {/* Physics Principles */}
        <div className="mb-4 p-5 bg-background/30 rounded-lg flex-1">
          <h4 className="text-xs font-semibold uppercase tracking-wider mb-3 text-muted-foreground">
            Key Physics Principles
          </h4>
          <div className="space-y-2.5">
            {project.physics.map((principle, i) => (
              <div key={i} className="flex items-start gap-2">
                <div className={`w-1 h-1 rounded-full mt-1.5 flex-shrink-0 ${project.iconColor.replace('text-', 'bg-')}`} />
                <span className="text-xs text-foreground/70 leading-relaxed">{principle}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Show Simulation Button */}
        <Button
          onClick={() => setLocation(`/simulation?id=${project.id}`)}
          className={`w-full mt-auto transition-all duration-300 ${project.btnHover}`}
          variant="outline"
        >
          <Eye className="w-4 h-4 mr-2" />
          Show Simulation
        </Button>
        <Button
          onClick={() => {
            setSelectedCircuit(project);
            setIsCircuitModalOpen(true);
          }}
          className={`w-full mt-2 transition-all duration-300 ${project.btnHover}`}
          variant="outline"
        >
          <Eye className="w-4 h-4 mr-2" />
          See Minimal Circuit
        </Button>
      </Card>
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <Hero />

      {/* Projects Section with Tabs */}
      <section className="py-24 px-6" id="projects">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="font-display text-4xl md:text-5xl font-bold mb-6 tracking-tight">
              Our Hardware Projects
            </h2>
            <p className="text-lg text-muted-foreground max-w-3xl mx-auto">
              Explore each component of our integrated smart road system. Each project represents
              a physical hardware prototype that works together to create a sustainable energy ecosystem.
            </p>
          </div>

          <Tabs defaultValue="all" className="w-full">
            {/* Responsive TabsList - Vertical on mobile, Horizontal on desktop */}
            <TabsList className="flex flex-col md:grid md:grid-cols-6 w-full mb-12 h-auto gap-2 md:gap-0">
              <TabsTrigger value="all" className="py-3 w-full">All Projects</TabsTrigger>
              <TabsTrigger value="noiseelectric" className="py-3 w-full">Noise</TabsTrigger>
              <TabsTrigger value="windmill" className="py-3 w-full">Windmill</TabsTrigger>
              <TabsTrigger value="piezoelectric" className="py-3 w-full">Piezo</TabsTrigger>
              <TabsTrigger value="triboelectric" className="py-3 w-full">TENG</TabsTrigger>
              <TabsTrigger value="wireless" className="py-3 w-full">Wireless</TabsTrigger>
              <TabsTrigger value="streetlights" className="py-3 w-full">Lights</TabsTrigger>
            </TabsList>

            {/* All Projects - Balanced grid for 5 cards */}
            <TabsContent value="all" className="mt-0">
              <div className="flex flex-wrap gap-6">
                {projects.filter(p => p.id !== 'combined').map((project, index) => (
                  <div
                    key={project.id}
                    className={`
                      flex
                      w-full
                      sm:w-[calc(33.33%-1rem)]
                      lg:w-[calc(33.33%-1rem)]
                      ${index >= 3 ? 'lg:w-[calc(33%-1rem)]' : ''}
                    `}
                  >
                    <ProjectCard project={project} index={index} />
                  </div>
                ))}
              </div>
            </TabsContent>

            {/* Individual Project Tabs - Full Width */}
            {projects.filter(p => p.id !== 'combined').map((project) => (
              <TabsContent key={project.id} value={project.id} className="mt-0">
                <div className="w-full">
                  <ProjectCard project={project} index={0} />
                </div>
              </TabsContent>
            ))}
          </Tabs>

          {/* Understanding the Integration */}
          <div className="mt-20">
            <Card className="p-8 bg-gradient-to-br from-primary/10 to-purple-500/10 border-primary/20">
              <div className="flex items-start gap-6">
                <div className="p-4 bg-primary/20 rounded-xl">
                  <Network className="w-8 h-8 text-primary" />
                </div>
                <div className="flex-1">
                  <h3 className="font-display text-2xl font-bold mb-3">
                    How It All Connects
                  </h3>
                  <p className="text-muted-foreground leading-relaxed mb-4">
                    Our hackathon project demonstrates a complete hardware + simulation ecosystem.
                    The <strong>Windmill</strong>, <strong>Piezoelectric</strong>, and <strong>TENG</strong> systems
                    harvest energy from traffic and store it in a central battery system. This stored energy then
                    powers the <strong>Wireless Charging Lanes</strong> and <strong>Street Lights</strong>, creating
                    a self-sustaining infrastructure.
                  </p>
                  <p className="text-muted-foreground leading-relaxed">
                    The <strong>Smart City Integration</strong> view shows how all these individual prototypes
                    work together as one unified system, making roads energy-positive and supporting sustainable
                    transportation.
                  </p>
                </div>
              </div>
            </Card>
          </div>

          {/* Smart City Integration - Featured Section */}
          <div className="mt-12">
            <div className="text-center mb-8">
              <h3 className="font-display text-3xl font-bold mb-3">
                Complete System Integration
              </h3>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                See how all five components work together in our unified smart city simulation
              </p>
            </div>
            <div className="w-full">
              <ProjectCard
                project={projects.find(p => p.id === 'combined')!}
                index={0}
              />
            </div>
          </div>
        </div>
      </section>

      <TeamSection />
      <Footer />

      <Dialog open={isCircuitModalOpen} onOpenChange={setIsCircuitModalOpen}>
        <DialogContent className="w-[90vw] sm:w-full sm:max-w-4xl bg-slate-950 border-slate-800 text-slate-100 max-h-[85vh] overflow-y-auto p-4 sm:p-6 [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:bg-slate-900/50 [&::-webkit-scrollbar-thumb]:bg-slate-700/50 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-slate-600">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-emerald-400 bg-clip-text text-transparent">
              {selectedCircuit?.title} — Circuit Details
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              Video demonstration and technical explanation of the circuit logic.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-6 py-4">
            {/* Video Player */}
            <div className="aspect-video bg-black/50 rounded-xl overflow-hidden border border-slate-800 flex items-center justify-center relative group">
              <video
                key={selectedCircuit?.id} // Force reload on change
                src={`/circuit_videos/${selectedCircuit?.id}.mp4`}
                controls
                className="w-full h-full object-contain"
                poster="/opengraph.jpg" // Fallback poster
              >
                <div className="text-center p-4">
                  <p className="text-slate-400">Video source not found: /circuit_videos/{selectedCircuit?.id}.mp4</p>
                  <p className="text-xs text-slate-600 mt-2">Please ensure the video file exists in the public/circuit_videos folder.</p>
                </div>
              </video>
            </div>

            {/* Explanation */}
            <div className="space-y-3 p-4 rounded-xl bg-white/5 border border-white/10">
              <div className="flex items-center gap-2 text-primary">
                <Zap className="w-5 h-5" />
                <h4 className="font-semibold text-lg">Circuit Explanation</h4>
              </div>
              <p className="text-slate-300 leading-relaxed text-sm md:text-base">
                {selectedCircuit?.circuitDescription}
              </p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
