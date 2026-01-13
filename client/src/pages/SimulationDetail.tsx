import React, { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { ArrowLeft, Play, Pause } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { motion } from 'framer-motion';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';
import LazySimulation from '@/components/LazySimulation';
import WindmillSimulation from '@/components/simulations/WindmillSimulation';
import PiezoelectricSimulation from '@/components/simulations/PiezoelectricSimulation';
import TriboelectricSimulation from '@/components/simulations/TriboelectricSimulation';
import WirelessChargingSimulation from '@/components/simulations/WirelessChargingSimulation';
import StreetLightSimulation from '@/components/simulations/StreetLightSimulation';

interface SimulationDetailProps {
    params?: string;
}

export default function SimulationDetail({ params }: SimulationDetailProps) {
    const [, setLocation] = useLocation();
    const [isPaused, setIsPaused] = useState(false);
    const [simulationId, setSimulationId] = useState<string>('');

    useEffect(() => {
        // Get simulation ID from URL
        const urlParams = new URLSearchParams(window.location.search);
        const id = urlParams.get('id') || '';
        setSimulationId(id);

        // Scroll to top when page loads
        window.scrollTo(0, 0);
    }, []);

    // Simulation configuration data
    const simulations: Record<string, {
        title: string;
        subtitle: string;
        description: string;
        about: string;
        hardwareComponent: string;
        component: React.ReactNode;
        physics: string[];
    }> = {
        windmill: {
            title: 'Windmill Dynamo Generation',
            subtitle: 'Air Flow Energy',
            description: 'Vehicles create powerful air currents as they pass. Our vertical axis windmills with integrated dynamo motors capture this kinetic energy, converting vehicle-induced wind into clean electricity.',
            about: 'This simulation represents the wind turbine system in our hardware project. The physical prototype consists of vertical-axis wind turbines (VAWTs) positioned along road dividers. Each turbine is connected to a dynamo motor that converts rotational energy into electrical power. The generated electricity is stored in a central battery system.',
            hardwareComponent: 'Vertical-Axis Wind Turbines with Dynamo Motors',
            component: <></>,
            physics: [
                'Kinetic Energy Conversion: Moving air molecules transfer momentum to turbine blades',
                'Electromagnetic Induction: Rotating magnets in dynamo generate alternating current',
                'Bernoulli\'s Principle: Velocity differences create pressure gradients for optimal spin',
                'Angular Momentum: Flywheel effect maintains consistent rotation between vehicles',
            ]
        },
        piezoelectric: {
            title: 'Piezoelectric Road Sensors',
            subtitle: 'Pressure Energy',
            description: 'Embedded beneath the road surface, piezoelectric crystals generate electrical charge when compressed by passing vehicles. Each wheel creates a pulse of clean energy.',
            about: 'This simulation represents the piezoelectric sensor array in our hardware project. The physical prototype uses PZT (Lead Zirconate Titanate) crystals embedded beneath a test road surface. When vehicles pass over, the mechanical stress generates electrical charges that are harvested and stored.',
            hardwareComponent: 'Piezoelectric Crystal Array (PZT Sensors)',
            component: <></>,
            physics: [
                'Piezoelectric Effect: Mechanical stress displaces ions in crystal lattice, creating voltage',
                'Direct Conversion: No moving parts—pressure directly becomes electrical potential',
                'Crystalline Structure: Asymmetric crystals (quartz, PZT) maximize charge separation',
                'Frequency Response: Rapid deformation cycles match traffic patterns for efficiency',
            ]
        },
        triboelectric: {
            title: 'Triboelectric Nanogenerators',
            subtitle: 'Contact Energy',
            description: 'Under road bumps, triboelectric nanogenerator (TENG) layers harvest energy through contact electrification. When vehicles compress the bump, friction between materials generates substantial electrical output.',
            about: 'This simulation represents the TENG speed bump system in our hardware project. The physical prototype integrates layers of different triboelectric materials (such as PTFE and aluminum) within a speed bump structure. Vehicle compression creates contact-separation cycles that generate electrical charges.',
            hardwareComponent: 'Triboelectric Nanogenerator (TENG) Speed Bumps',
            component: <></>,
            physics: [
                'Triboelectric Effect: Contact between different materials transfers electrons',
                'Electrostatic Induction: Separation of charged surfaces induces current flow',
                'Nanoscale Engineering: Surface patterns maximize contact area and charge density',
                'Capacitive Mechanism: Periodic contact-separation cycles drive electron oscillation',
            ]
        },
        wireless: {
            title: 'Wireless Charging Lanes',
            subtitle: 'Inductive Energy',
            description: 'Insulated copper coils embedded in dedicated road lanes enable dynamic wireless charging. Electric vehicles receive power as they drive, extending range indefinitely on equipped highways.',
            about: 'This simulation represents the wireless charging system in our hardware project. The physical prototype uses copper coil arrays embedded beneath a test track surface, powered by the energy harvested from other systems. When EVs pass over, electromagnetic induction transfers power wirelessly.',
            hardwareComponent: 'Wireless Power Transfer Coils (Dynamic Charging)',
            component: <></>,
            physics: [
                'Electromagnetic Induction: Alternating current in primary coil induces voltage in secondary',
                'Resonant Coupling: Matched frequencies between coils maximize power transfer efficiency',
                'Magnetic Field Shaping: Ferrite cores focus magnetic flux toward vehicle receiver',
                'Lenz\'s Law: Induced current opposes flux change, enabling continuous energy flow',
            ]
        },
        streetlights: {
            title: 'Automatic Street Lighting',
            subtitle: 'Smart Illumination',
            description: 'Photoresistor sensors detect ambient light levels, automatically switching street lights on at dusk and off at dawn. The harvested road energy powers this intelligent lighting grid.',
            about: 'This simulation represents the smart lighting system in our hardware project. The physical prototype uses LDR (Light Dependent Resistor) sensors connected to LED street lights. The entire system is powered by the energy harvested from windmills, piezoelectric sensors, and TENG bumps, demonstrating a complete energy loop.',
            hardwareComponent: 'LDR-Controlled LED Street Lighting System',
            component: <></>,
            physics: [
                'Photoelectric Effect: Photons release electrons in semiconductor materials',
                'Variable Resistance: Light intensity inversely affects photoresistor conductivity',
                'Threshold Switching: Comparator circuits trigger relays at calibrated lux levels',
                'Feedback Control: Continuous monitoring adjusts brightness for optimal efficiency',
            ]
        },
        combined: {
            title: 'Smart City Integration',
            subtitle: 'Complete System',
            description: 'This combined view demonstrates how all five technologies work together to create a sustainable smart city infrastructure. Energy harvested from traffic powers the city\'s needs in a complete closed-loop system.',
            about: 'This represents the full hardware project integration. All five subsystems are connected to a central power management unit with battery storage. The windmill, piezoelectric, and TENG systems harvest energy, which charges batteries that power the wireless charging lanes and street lights. This creates a self-sustaining ecosystem that demonstrates the potential for roads to become energy-positive infrastructure.',
            hardwareComponent: 'Integrated Smart Road System with Central Power Management',
            component: <></>,
            physics: [
                'Energy Harvesting: Multiple sources capture kinetic and environmental energy',
                'Power Conditioning: Rectifiers and converters standardize variable inputs',
                'Battery Management: Smart charging optimizes storage and distribution',
                'Load Balancing: Priority systems ensure critical components remain powered',
                'System Integration: All components communicate via microcontroller network',
            ]
        }
    };

    const currentSim = simulations[simulationId] || simulations.windmill;

    // Dynamically render the simulation component
    const SimulationComponent = () => {
        switch (simulationId) {
            case 'windmill':
                return <WindmillSimulation />;
            case 'piezoelectric':
                return <PiezoelectricSimulation />;
            case 'triboelectric':
                return <TriboelectricSimulation />;
            case 'wireless':
                return <WirelessChargingSimulation />;
            case 'streetlights':
                return <StreetLightSimulation />;
            case 'combined':
                return (
                    <div className="w-full h-[60vh] min-h-[400px] rounded-2xl overflow-hidden bg-gradient-to-b from-slate-900 to-blue-950 flex items-center justify-center">
                        <div className="text-center px-6">
                            <h3 className="text-2xl font-bold mb-4">Combined Simulation Coming Soon</h3>
                            <p className="text-muted-foreground max-w-2xl mx-auto">
                                The integrated smart city simulation will visualize all five systems working together,
                                showing energy flow from harvesting to consumption in real-time.
                            </p>
                        </div>
                    </div>
                );
            default:
                return <div>Simulation not found</div>;
        }
    };

    return (
        <div className="min-h-screen bg-background">
            <Navigation />

            <div className="pt-24 pb-16 px-6">
                <div className="max-w-7xl mx-auto">
                    {/* Back Button */}
                    <Button
                        variant="ghost"
                        onClick={() => {
                            setLocation('/');
                            // Delay to allow navigation to complete before scrolling
                            setTimeout(() => {
                                const projectsSection = document.getElementById('projects');
                                if (projectsSection) {
                                    projectsSection.scrollIntoView({ behavior: 'smooth' });
                                }
                            }, 100);
                        }}
                        className="mb-8"
                    >
                        <ArrowLeft className="w-4 h-4 mr-2" />
                        Back to Projects
                    </Button>

                    {/* Header */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="mb-8"
                    >
                        <div className="mb-4">
                            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                                {currentSim.subtitle}
                            </span>
                        </div>
                        <h1 className="font-display text-4xl md:text-5xl font-bold mb-4 tracking-tight">
                            {currentSim.title}
                        </h1>
                        <p className="text-lg text-muted-foreground max-w-3xl">
                            {currentSim.description}
                        </p>
                    </motion.div>

                    {/* Simulation View */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 0.2 }}
                        className="mb-8"
                    >
                        <Card className="p-4 bg-muted/20 border-white/10">
                            <div className="flex items-center justify-between mb-4">
                                <h2 className="text-xl font-bold">Live Simulation</h2>
                                <div className="flex gap-2">
                                    <Button
                                        variant={isPaused ? "default" : "outline"}
                                        size="sm"
                                        onClick={() => setIsPaused(!isPaused)}
                                    >
                                        {isPaused ? (
                                            <>
                                                <Play className="w-4 h-4 mr-2" />
                                                Continue
                                            </>
                                        ) : (
                                            <>
                                                <Pause className="w-4 h-4 mr-2" />
                                                Pause
                                            </>
                                        )}
                                    </Button>
                                </div>
                            </div>

                            <div className={isPaused ? 'opacity-50 pointer-events-none' : ''}>
                                <LazySimulation>
                                    <SimulationComponent />
                                </LazySimulation>
                            </div>
                        </Card>
                    </motion.div>

                    {/* About Section */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.3 }}
                        className="grid md:grid-cols-2 gap-8 mb-8"
                    >
                        <Card className="p-6 bg-muted/20 border-white/10">
                            <h2 className="text-2xl font-bold mb-4">About This Project Component</h2>
                            <p className="text-muted-foreground leading-relaxed mb-4">
                                {currentSim.about}
                            </p>
                            <div className="mt-6 p-4 bg-primary/10 rounded-lg border border-primary/20">
                                <h3 className="font-semibold mb-2 text-primary">Hardware Component:</h3>
                                <p className="text-sm">{currentSim.hardwareComponent}</p>
                            </div>
                        </Card>

                        <Card className="p-6 bg-muted/20 border-white/10">
                            <h2 className="text-2xl font-bold mb-4">Physics Principles</h2>
                            <div className="space-y-3">
                                {currentSim.physics.map((principle, i) => (
                                    <div key={i} className="flex items-start gap-3">
                                        <div className="w-1.5 h-1.5 rounded-full bg-primary mt-2" />
                                        <span className="text-sm text-foreground/80">{principle}</span>
                                    </div>
                                ))}
                            </div>
                        </Card>
                    </motion.div>
                </div>
            </div>

            <Footer />
        </div>
    );
}
