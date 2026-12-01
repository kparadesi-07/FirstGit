import 'dotenv/config';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import OpenAI from 'openai';

const apiKey = process.env.OPENAI_API_KEY;
let client = null;
if (apiKey) {
  client = new OpenAI({
    apiKey,
    baseURL: process.env.OPENAI_BASE_URL,
  });
}

const MODEL = process.env.MODEL || 'gpt-4o-mini';
const SYSTEM_PROMPT =
  process.env.SYSTEM_PROMPT ||
  'You are a helpful, concise assistant. Answer clearly and ask clarifying questions when needed.';

const history = [{ role: 'system', content: SYSTEM_PROMPT }];

const rl = readline.createInterface({ input, output });

console.log('Chat agent ready. Type a message, or "exit" to quit.\n');

while (true) {
  const userInput = (await rl.question('you> ')).trim();
  if (!userInput) continue;
  if (userInput.toLowerCase() === 'exit' || userInput.toLowerCase() === 'quit') {
    console.log('Goodbye.');
    break;
  }

  history.push({ role: 'user', content: userInput });

  if (!client) {
    console.error('OPENAI_API_KEY is not set. Copy .env.example to .env and add your key.');
    history.pop();
    continue;
  }
  process.stdout.write('agent> ');
  let reply = '';
  try {
    const stream = await client.chat.completions.create({
      model: MODEL,
      messages: history,
      stream: true,
    });
    for await (const chunk of stream) {
      const delta = chunk.choices?.[0]?.delta?.content;
      if (delta) {
        reply += delta;
        process.stdout.write(delta);
      }
    }
    process.stdout.write('\n');
  } catch (err) {
    console.error('\nError:', err?.message || err);
    history.pop(); // remove failed user turn
    continue;
  }

  history.push({ role: 'assistant', content: reply });
}

rl.close();