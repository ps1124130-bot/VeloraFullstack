import Razorpay from 'razorpay';
import { env } from './env.js';

export const isRazorpayConfigured = Boolean(
  env.nodeEnv !== 'test' &&
    env.razorpayKeyId &&
    env.razorpayKeySecret &&
    !env.razorpayKeyId.includes('your_key_id') &&
    !env.razorpayKeySecret.includes('your_razorpay')
);

let razorpayInstance = null;

export const getRazorpayClient = () => {
  if (!isRazorpayConfigured) return null;
  if (!razorpayInstance) {
    razorpayInstance = new Razorpay({
      key_id: env.razorpayKeyId,
      key_secret: env.razorpayKeySecret,
    });
  }
  return razorpayInstance;
};
