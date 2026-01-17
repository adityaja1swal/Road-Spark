import { motion } from 'framer-motion';
import { Users, User, Mail, Linkedin, Github } from 'lucide-react';
import { Card } from '@/components/ui/card';

const teamMembers = [
  {
    name: 'Jatin Sharma',
    role: 'Project Lead',
    color: 'from-blue-500 to-cyan-400',
    shadowColor: 'hover:shadow-blue-500/20',
  },
  {
    name: 'Adityaa Jaiswal',
    role: 'Research Engineer',
    color: 'from-purple-500 to-violet-400',
    shadowColor: 'hover:shadow-purple-500/20',
  },
  {
    name: 'Dhruv Adhikari',
    role: 'Systems Architect',
    color: 'from-emerald-500 to-green-400',
    shadowColor: 'hover:shadow-emerald-500/20',
  },
  {
    name: 'Rahul Singh',
    role: 'Hardware Specialist',
    color: 'from-amber-500 to-orange-400',
    shadowColor: 'hover:shadow-amber-500/20',
  },
];

export default function TeamSection() {
  return (
    <section id="team" className="py-16 relative overflow-hidden" data-testid="section-team">
      {/* Animated background elements */}
      <div className="absolute inset-0 grid-bg opacity-30" />
      <div className="absolute top-1/4 -left-48 w-96 h-96 bg-primary/5 rounded-full blur-3xl" />
      <div className="absolute bottom-1/4 -right-48 w-96 h-96 bg-purple-500/5 rounded-full blur-3xl" />

      <div className="max-w-7xl mx-auto px-6 relative">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass mb-6">
            <Users className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Meet the Team</span>
          </div>

          <h2 className="font-display text-4xl md:text-6xl font-bold mb-6 tracking-tight">
            Team <span className="text-gradient">Nano Sparks</span>
          </h2>

          <p className="text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            A dedicated team of innovators committed to revolutionizing green energy
            harvesting through cutting-edge nanotechnology and sustainable engineering.
          </p>
        </motion.div>

        {/* Team Members Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {teamMembers.map((member, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1, duration: 0.6 }}
              data-testid={`card-member-${i}`}
            >
              <Card className={`p-8 bg-gradient-to-br from-background/50 to-muted/30 border-white/10 hover:border-primary/30 transition-all duration-500 hover:shadow-2xl ${member.shadowColor} group h-full`}>
                {/* Avatar with gradient background */}
                <div className="relative mb-6">
                  <div className={`w-20 h-20 rounded-2xl bg-gradient-to-br ${member.color} flex items-center justify-center mx-auto group-hover:scale-110 group-hover:rotate-6 transition-all duration-500 shadow-lg`}>
                    <User className="w-10 h-10 text-white" strokeWidth={2} />
                  </div>
                  {/* Glow effect */}
                  <div className={`absolute inset-0 w-20 h-20 rounded-2xl bg-gradient-to-br ${member.color} mx-auto blur-xl opacity-0 group-hover:opacity-50 transition-opacity duration-500`} />
                </div>

                {/* Name and Role */}
                <div className="text-center mb-4">
                  <h3 className="font-display text-xl font-bold mb-2">
                    {member.name}
                  </h3>
                  <p className="text-sm font-semibold text-primary/80 mb-3 uppercase tracking-wider">
                    {member.role}
                  </p>
                </div>

                {/* Social links placeholder */}
                <div className="flex items-center justify-center gap-3 pt-4 border-t border-white/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  <div className="w-8 h-8 rounded-full bg-primary/10 hover:bg-primary/20 flex items-center justify-center cursor-pointer transition-colors">
                    <Mail className="w-4 h-4 text-primary" />
                  </div>
                  <div className="w-8 h-8 rounded-full bg-primary/10 hover:bg-primary/20 flex items-center justify-center cursor-pointer transition-colors">
                    <Linkedin className="w-4 h-4 text-primary" />
                  </div>
                  <div className="w-8 h-8 rounded-full bg-primary/10 hover:bg-primary/20 flex items-center justify-center cursor-pointer transition-colors">
                    <Github className="w-4 h-4 text-primary" />
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>


      </div>
    </section>
  );
}
