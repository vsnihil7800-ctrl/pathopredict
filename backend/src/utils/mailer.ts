import axios from 'axios';
import { config } from '../config';

export const sendVerificationEmail = async (email: string, token: string) => {
  const verifyUrl = `${config.frontendUrl}/verify-email?token=${token}`;
  
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey || apiKey === 're_123456789') {
    console.log(`\n==================================================`);
    printMockEmail('Verification Email', email, verifyUrl);
    console.log(`==================================================\n`);
    return;
  }

  try {
    await axios.post(
      'https://api.resend.com/emails',
      {
        from: 'PathoPredict <onboarding@resend.dev>',
        to: email,
        subject: 'Verify your PathoPredict account',
        html: `<p>Thank you for signing up for PathoPredict!</p>
               <p>Please click the link below to verify your email address and activate your account:</p>
               <p><a href="${verifyUrl}">${verifyUrl}</a></p>
               <p>If you did not request this, please ignore this email.</p>`,
      },
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
      }
    );
  } catch (error: any) {
    console.error('Failed to send verification email via Resend:', error.response?.data || error.message);
  }
};

export const sendResetPasswordEmail = async (email: string, token: string) => {
  const resetUrl = `${config.frontendUrl}/reset-password?token=${token}`;
  
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey || apiKey === 're_123456789') {
    console.log(`\n==================================================`);
    printMockEmail('Reset Password Email', email, resetUrl);
    console.log(`==================================================\n`);
    return;
  }

  try {
    await axios.post(
      'https://api.resend.com/emails',
      {
        from: 'PathoPredict <onboarding@resend.dev>',
        to: email,
        subject: 'Reset your PathoPredict password',
        html: `<p>We received a request to reset your PathoPredict password.</p>
               <p>Click the link below to reset your password:</p>
               <p><a href="${resetUrl}">${resetUrl}</a></p>
               <p>This reset link will expire in 1 hour. If you did not request this, please ignore this email.</p>`,
      },
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
      }
    );
  } catch (error: any) {
    console.error('Failed to send reset password email via Resend:', error.response?.data || error.message);
  }
};

function printMockEmail(type: string, email: string, url: string) {
  console.log(`[MAIL MOCK] ${type.toUpperCase()}`);
  console.log(`To: ${email}`);
  console.log(`URL: ${url}`);
  console.log(`Click above link in browser or paste it to perform action.`);
}
