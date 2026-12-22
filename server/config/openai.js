import OpenAI from 'openai';
import { env } from './env.js';

export const isOpenAIConfigured = Boolean(
  env.nodeEnv !== 'test' && env.openaiApiKey && !env.openaiApiKey.includes('your_openai')
);

let openaiClient = null;

export const getOpenAIClient = () => {
  if (!isOpenAIConfigured) return null;
  if (!openaiClient) {
    openaiClient = new OpenAI({ apiKey: env.openaiApiKey });
  }
  return openaiClient;
};
