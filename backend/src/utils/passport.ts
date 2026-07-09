import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { prisma } from './prisma';
import { config } from '../config';

// Only load and initialize Google Strategy if environment keys are supplied
if (config.googleClientId && config.googleClientSecret) {
  passport.use(
    new GoogleStrategy(
      {
        clientID: config.googleClientId,
        clientSecret: config.googleClientSecret,
        callbackURL: '/api/auth/google/callback', // Relative path resolves to host automatically in passport
        passReqToCallback: true
      },
      async (req, accessToken, refreshToken, profile, done) => {
        try {
          const email = profile.emails?.[0]?.value;
          if (!email) {
            return done(new Error('No email found in Google account profile'));
          }

          let user = await prisma.user.findUnique({
            where: { email },
          });

          if (!user) {
            // Provision new authenticated user
            const dummyPass = crypto.randomBytes(32).toString('hex');
            const passwordHash = await bcrypt.hash(dummyPass, 10);
            user = await prisma.user.create({
              data: {
                email,
                passwordHash,
                isVerified: true,
              },
            });
          }

          // Map database ID to userId required by global typings
          return done(null, {
            userId: user.id,
            email: user.email
          });
        } catch (error: any) {
          return done(error);
        }
      }
    )
  );
}

export { passport };
