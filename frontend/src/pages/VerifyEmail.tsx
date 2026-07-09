import React, { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { api } from '../services/api';
import { ShieldCheck, ShieldAlert, Loader2, ArrowRight } from 'lucide-react';

export const VerifyEmail: React.FC = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const verifyToken = async () => {
      if (!token) {
        setStatus('error');
        setMessage('Verification token is missing from url path.');
        return;
      }
      try {
        const response = await api.get(`/api/auth/verify-email?token=${token}`);
        setStatus('success');
        setMessage(response.data.message || 'Email successfully verified!');
      } catch (err: any) {
        setStatus('error');
        setMessage(err.response?.data?.error || 'Email verification failed. Token might be invalid or expired.');
      }
    };
    verifyToken();
  }, [token]);

  return (
    <div className="flex items-center justify-center py-20">
      <div className="w-full max-w-md p-8 rounded-3xl bg-card border border-border shadow-lg text-center space-y-6">
        {status === 'loading' && (
          <div className="flex flex-col items-center space-y-4">
            <Loader2 className="h-12 w-12 animate-spin text-primary" />
            <h2 className="text-xl font-bold">Verifying Email...</h2>
            <p className="text-sm text-muted-foreground">Checking authentication parameters with server...</p>
          </div>
        )}

        {status === 'success' && (
          <div className="space-y-6">
            <div className="inline-flex p-4 bg-green-500/10 text-green-500 rounded-3xl border border-green-500/20">
              <ShieldCheck className="h-10 w-10" />
            </div>
            <h2 className="text-2xl font-bold text-green-500">Account Activated</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">{message}</p>
            <Link
              to="/login"
              className="w-full py-3.5 px-4 rounded-xl bg-primary text-primary-foreground font-bold hover:opacity-90 shadow-md flex items-center justify-center space-x-2 transition-all duration-200"
            >
              <span>Go to Sign In</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}

        {status === 'error' && (
          <div className="space-y-6">
            <div className="inline-flex p-4 bg-destructive/10 text-destructive rounded-3xl border border-destructive/20">
              <ShieldAlert className="h-10 w-10" />
            </div>
            <h2 className="text-2xl font-bold text-destructive">Verification Failed</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">{message}</p>
            <div className="flex flex-col space-y-2">
              <Link
                to="/signup"
                className="w-full py-3.5 px-4 rounded-xl bg-primary text-primary-foreground font-bold hover:opacity-90 shadow-md transition-all duration-200"
              >
                Create New Account
              </Link>
              <Link
                to="/"
                className="text-sm text-muted-foreground hover:underline"
              >
                Go Home
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
