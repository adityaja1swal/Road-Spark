import { Wind, Waves, Zap, BatteryCharging, Lightbulb } from 'lucide-react';
import Navigation from '@/components/Navigation';
import Hero from '@/components/Hero';
import SimulationSection from '@/components/SimulationSection';
import LazySimulation from '@/components/LazySimulation';
import WindmillSimulation from '@/components/simulations/WindmillSimulation';
import PiezoelectricSimulation from '@/components/simulations/PiezoelectricSimulation';
import TriboelectricSimulation from '@/components/simulations/TriboelectricSimulation';
import WirelessChargingSimulation from '@/components/simulations/WirelessChargingSimulation';
import StreetLightSimulation from '@/components/simulations/StreetLightSimulation';
import TeamSection from '@/components/TeamSection';
import Footer from '@/components/Footer';

export default function Home() {
  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <Hero />

      <SimulationSection
        id="windmill"
        title="Windmill Dynamo Generation"
        subtitle="Air Flow Energy"
        description="Vehicles create powerful air currents as they pass. Our vertical axis windmills with integrated dynamo motors capture this kinetic energy, converting vehicle-induced wind into clean electricity."
        physics={[
          'Kinetic Energy Conversion: Moving air molecules transfer momentum to turbine blades',
          'Electromagnetic Induction: Rotating magnets in dynamo generate alternating current',
          'Bernoulli\'s Principle: Velocity differences create pressure gradients for optimal spin',
          'Angular Momentum: Flywheel effect maintains consistent rotation between vehicles',
        ]}
        icon={<Wind className="w-4 h-4" />}
        iconColor="text-primary"
      >
        <LazySimulation>
          <WindmillSimulation />
        </LazySimulation>
      </SimulationSection>

      <SimulationSection
        id="piezoelectric"
        title="Piezoelectric Road Sensors"
        subtitle="Pressure Energy"
        description="Embedded beneath the road surface, piezoelectric crystals generate electrical charge when compressed by passing vehicles. Each wheel creates a pulse of clean energy."
        physics={[
          'Piezoelectric Effect: Mechanical stress displaces ions in crystal lattice, creating voltage',
          'Direct Conversion: No moving parts—pressure directly becomes electrical potential',
          'Crystalline Structure: Asymmetric crystals (quartz, PZT) maximize charge separation',
          'Frequency Response: Rapid deformation cycles match traffic patterns for efficiency',
        ]}
        icon={<Waves className="w-4 h-4" />}
        iconColor="text-cyan-400"
        reversed
      >
        <LazySimulation>
          <PiezoelectricSimulation />
        </LazySimulation>
      </SimulationSection>

      <SimulationSection
        id="triboelectric"
        title="Triboelectric Nanogenerators"
        subtitle="Contact Energy"
        description="Under road bumps, triboelectric nanogenerator (TENG) layers harvest energy through contact electrification. When vehicles compress the bump, friction between materials generates substantial electrical output."
        physics={[
          'Triboelectric Effect: Contact between different materials transfers electrons',
          'Electrostatic Induction: Separation of charged surfaces induces current flow',
          'Nanoscale Engineering: Surface patterns maximize contact area and charge density',
          'Capacitive Mechanism: Periodic contact-separation cycles drive electron oscillation',
        ]}
        icon={<Zap className="w-4 h-4" />}
        iconColor="text-emerald-400"
      >
        <LazySimulation>
          <TriboelectricSimulation />
        </LazySimulation>
      </SimulationSection>

      <SimulationSection
        id="wireless"
        title="Wireless Charging Lanes"
        subtitle="Inductive Energy"
        description="Insulated copper coils embedded in dedicated road lanes enable dynamic wireless charging. Electric vehicles receive power as they drive, extending range indefinitely on equipped highways."
        physics={[
          'Electromagnetic Induction: Alternating current in primary coil induces voltage in secondary',
          'Resonant Coupling: Matched frequencies between coils maximize power transfer efficiency',
          'Magnetic Field Shaping: Ferrite cores focus magnetic flux toward vehicle receiver',
          'Lenz\'s Law: Induced current opposes flux change, enabling continuous energy flow',
        ]}
        icon={<BatteryCharging className="w-4 h-4" />}
        iconColor="text-purple-400"
        reversed
      >
        <LazySimulation>
          <WirelessChargingSimulation />
        </LazySimulation>
      </SimulationSection>

      <SimulationSection
        id="streetlights"
        title="Automatic Street Lighting"
        subtitle="Smart Illumination"
        description="Photoresistor sensors detect ambient light levels, automatically switching street lights on at dusk and off at dawn. The harvested road energy powers this intelligent lighting grid."
        physics={[
          'Photoelectric Effect: Photons release electrons in semiconductor materials',
          'Variable Resistance: Light intensity inversely affects photoresistor conductivity',
          'Threshold Switching: Comparator circuits trigger relays at calibrated lux levels',
          'Feedback Control: Continuous monitoring adjusts brightness for optimal efficiency',
        ]}
        icon={<Lightbulb className="w-4 h-4" />}
        iconColor="text-amber-400"
      >
        <LazySimulation>
          <StreetLightSimulation />
        </LazySimulation>
      </SimulationSection>

      <TeamSection />
      <Footer />
    </div>
  );
}
