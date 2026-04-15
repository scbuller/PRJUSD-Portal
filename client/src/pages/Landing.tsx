import { useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { ShieldCheck, BarChart3, Users } from "lucide-react";
import { motion } from "framer-motion";
import heroStudentsImg from "@assets/hero-students.png";
import logoFull from "@assets/PRJUSD_Window_Color_Tagline_1770432785873.png";

export default function Landing() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!isLoading && isAuthenticated && user) {
      setLocation("/home");
    }
  }, [isLoading, isAuthenticated, user, setLocation]);

  if (isLoading) return null;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Navigation */}
      <nav className="border-b border-primary/80 sticky top-0 z-50 bg-primary">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src={logoFull} alt="Paso Robles Joint Unified School District" className="h-12 object-contain brightness-0 invert" data-testid="img-nav-logo" />
            <span className="font-display font-bold text-xl tracking-tight text-primary-foreground">Portal</span>
          </div>
          <a href="/api/login">
            <Button size="lg" className="font-semibold bg-white text-primary hover:bg-white/90 shadow-lg" data-testid="button-sign-in">
              Sign In
            </Button>
          </a>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="flex-1">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-32">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            
            <motion.div 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6 }}
              className="space-y-8"
            >
              <div className="flex items-center gap-4 mb-2">
                <img src={logoFull} alt="PRJUSD" className="h-20 object-contain" data-testid="img-hero-logo" />
              </div>
              <h1 className="font-display font-extrabold text-5xl sm:text-6xl lg:text-7xl leading-tight text-foreground">
                Building Safer <br/>
                <span className="text-primary">School Communities</span>
              </h1>
              <p className="text-lg sm:text-xl text-muted-foreground leading-relaxed max-w-xl font-body italic">
                Every Student Valued, Empowered, and Ready to Thrive
              </p>
              <p className="text-base text-muted-foreground leading-relaxed max-w-xl">
                A comprehensive campus management platform for educators to track incidents, manage interventions, and gain data-driven insights to support student success.
              </p>
              
              <div className="flex flex-col sm:flex-row gap-4">
                <a href="/api/login">
                  <Button size="lg" className="w-full sm:w-auto text-lg px-8" data-testid="button-get-started">
                    Get Started Now
                  </Button>
                </a>
                <Button size="lg" variant="outline" className="w-full sm:w-auto text-lg px-8" data-testid="button-learn-more">
                  Learn More
                </Button>
              </div>

              <div className="pt-8 flex items-center gap-4 text-sm text-muted-foreground">
                <div className="flex -space-x-2">
                  {[1,2,3].map(i => (
                    <div key={i} className="h-8 w-8 rounded-full bg-slate-200 dark:bg-slate-700 border-2 border-background" />
                  ))}
                </div>
                <p>Built by the PRJUSD IT Department</p>
              </div>
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="relative"
            >
              <div className="absolute inset-0 bg-gradient-to-tr from-primary/20 to-accent/20 rounded-md blur-3xl -z-10" />
              <img 
                src={heroStudentsImg}
                alt="Diverse group of TK-12 students" 
                className="rounded-md shadow-2xl border border-white/20 w-full object-cover h-[500px]"
                data-testid="img-hero-students"
              />
              
              {/* Floating UI Card */}
              <div className="absolute -bottom-6 -left-6 bg-card p-6 rounded-md shadow-xl border border-border max-w-xs">
                <div className="flex items-center gap-3 mb-3">
                  <div className="bg-green-100 dark:bg-green-900/30 p-2 rounded-md text-green-700 dark:text-green-400">
                    <ShieldCheck className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Status</p>
                    <p className="font-bold text-foreground">Secure & Compliant</p>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground">Fully FERPA compliant data storage and role-based access control.</p>
              </div>
            </motion.div>

          </div>
        </div>

        {/* Features Grid */}
        <div className="bg-muted/30 py-24 border-t border-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto mb-16">
              <h2 className="font-display font-bold text-3xl sm:text-4xl mb-4">Everything you need to support students</h2>
              <p className="text-muted-foreground text-lg">Streamline your administrative workflow so you can focus on what matters most—student growth.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {[
                { 
                  icon: BarChart3, 
                  title: "Data Analytics", 
                  desc: "Visualize trends in behavior and attendance to make informed district-level decisions." 
                },
                { 
                  icon: ShieldCheck, 
                  title: "Secure Reporting", 
                  desc: "Confidential reporting tools that ensure student privacy while keeping staff informed." 
                },
                { 
                  icon: Users, 
                  title: "Intervention Tracking", 
                  desc: "Monitor the efficacy of interventions and ensure no student falls through the cracks." 
                }
              ].map((feature, i) => (
                <div key={i} className="bg-card p-8 rounded-md border border-border/50 hover:border-primary/20 hover:shadow-lg transition-all duration-300 group" data-testid={`card-feature-${i}`}>
                  <div className="bg-primary/5 w-14 h-14 rounded-md flex items-center justify-center text-primary mb-6 group-hover:bg-primary group-hover:text-primary-foreground transition-colors duration-300">
                    <feature.icon className="h-7 w-7" />
                  </div>
                  <h3 className="font-display font-bold text-xl mb-3">{feature.title}</h3>
                  <p className="text-muted-foreground leading-relaxed">
                    {feature.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>

      <footer className="bg-primary py-12" data-testid="footer">
        <div className="max-w-7xl mx-auto px-4 flex flex-col items-center gap-4 text-primary-foreground/70 text-sm">
          <img src={logoFull} alt="Paso Robles Joint Unified School District" className="h-24 object-contain" data-testid="img-footer-logo" />
          <p className="font-body italic text-primary-foreground/80">Every Student Valued, Empowered, and Ready to Thrive</p>
          <p>&copy; {new Date().getFullYear()} Paso Robles Joint Unified School District. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
