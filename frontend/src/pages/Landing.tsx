import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Stethoscope, ShieldCheck, Cpu, ArrowRight } from 'lucide-react';

export const Landing: React.FC = () => {
  const { user } = useAuth();

  return (
    <div className="flex flex-col items-center justify-center py-12 md:py-20 space-y-20">
      {/* Hero Section */}
      <div className="text-center max-w-4xl mx-auto space-y-6">
        <div className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-semibold tracking-wider uppercase border border-primary/20">
          <span>AI-Powered Medical Decision Support</span>
        </div>
        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight leading-tight">
          Analyze Symptoms with{' '}
          <span className="bg-gradient-to-r from-primary via-purple-500 to-indigo-500 bg-clip-text text-transparent">
            Machine Learning
          </span>
        </h1>
        <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
          PathoPredict utilizes a custom-trained Random Forest Classifier to process patient symptoms and provide rapid, probabilistic disease prediction insight.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
          {user ? (
            <Link
              to="/dashboard"
              className="flex items-center space-x-2 px-8 py-3.5 rounded-2xl bg-primary text-primary-foreground font-bold hover:opacity-90 shadow-lg shadow-primary/20 transition-all duration-200"
            >
              <span>Go to Predictor</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          ) : (
            <>
              <Link
                to="/signup"
                className="flex items-center space-x-2 px-8 py-3.5 rounded-2xl bg-primary text-primary-foreground font-bold hover:opacity-90 shadow-lg shadow-primary/20 transition-all duration-200"
              >
                <span>Get Started Now</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/login"
                className="px-8 py-3.5 rounded-2xl bg-secondary/80 text-foreground border border-border font-bold hover:bg-secondary transition-all duration-200"
              >
                Sign In
              </Link>
            </>
          )}
        </div>
      </div>

      {/* Feature Section */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 w-full max-w-6xl mx-auto">
        <div className="flex flex-col items-center text-center p-8 rounded-3xl bg-card border border-border shadow-sm hover:shadow-md transition-shadow duration-200 space-y-4">
          <div className="p-4 bg-primary/10 text-primary rounded-2xl">
            <Cpu className="h-8 w-8" />
          </div>
          <h3 className="text-xl font-bold">Random Forest Classifier</h3>
          <p className="text-sm text-muted-foreground leading-relaxed">
            FastAPI microservice trained on structured common symptom-disease relations to output multi-class probability scores.
          </p>
        </div>

        <div className="flex flex-col items-center text-center p-8 rounded-3xl bg-card border border-border shadow-sm hover:shadow-md transition-shadow duration-200 space-y-4">
          <div className="p-4 bg-green-500/10 text-green-500 rounded-2xl">
            <ShieldCheck className="h-8 w-8" />
          </div>
          <h3 className="text-xl font-bold">Secure JWT Cookie Session</h3>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Encrypted session control using HTTP-Only cookies with double-token refresh guards preventing security leaks.
          </p>
        </div>

        <div className="flex flex-col items-center text-center p-8 rounded-3xl bg-card border border-border shadow-sm hover:shadow-md transition-shadow duration-200 space-y-4">
          <div className="p-4 bg-purple-500/10 text-purple-500 rounded-2xl">
            <Stethoscope className="h-8 w-8" />
          </div>
          <h3 className="text-xl font-bold">30+ Seeded Symptoms</h3>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Analyzes multiple symptom vectors like respiratory issues, gastrointestinal distress, headaches, and infections.
          </p>
        </div>
      </div>
    </div>
  );
};
