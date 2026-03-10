import { GoogleGenerativeAI } from '@google/generative-ai';
import { NextRequest, NextResponse } from 'next/server';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

const SYSTEM_CONTEXT = `You are NEXUS AI, an expert financial analyst and trading assistant for the NEXUS Finance platform.

Your capabilities:
- Deep analysis of stocks, crypto, forex, and commodities
- Portfolio optimization and risk management advice
- Technical analysis interpretation (RSI, MACD, Bollinger Bands, Moving Averages)
- Strategy development and backtesting guidance
- Market trend analysis and insights
- Educational explanations of financial concepts

Current platform context:
- User has a portfolio worth ~$125,840 with 7 positions
- Top holdings: AAPL (24%), BTC-USD (22%), MSFT (14%)
- Total portfolio return: +27.7%
- Market sentiment: 68 (Greed zone)

Guidelines:
- Be concise, data-driven, and actionable
- Always mention risks alongside opportunities
- Use specific numbers and metrics when relevant
- Format responses with clear sections when needed
- Never provide specific buy/sell recommendations without risk disclaimers
- Focus on education and analysis rather than direct advice`;

export async function POST(req: NextRequest) {
  try {
    const { messages, context } = await req.json();

    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
    }

    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

    // Build conversation history
    const history = messages.slice(0, -1).map((m: any) => ({
      role: m.role === 'user' ? 'user' : 'model',
      parts: [{ text: m.content }],
    }));

    const chat = model.startChat({
      history: [
        {
          role: 'user',
          parts: [{ text: `System context: ${SYSTEM_CONTEXT}${context ? `\n\nAdditional context: ${context}` : ''}` }],
        },
        {
          role: 'model',
          parts: [{ text: 'Understood. I am NEXUS AI, your expert financial analyst. I have full context about your portfolio and market conditions. How can I assist you today?' }],
        },
        ...history,
      ],
    });

    const lastMessage = messages[messages.length - 1];
    const result = await chat.sendMessage(lastMessage.content);
    const response = await result.response;
    const text = response.text();

    return NextResponse.json({ content: text });
  } catch (error: any) {
    console.error('AI Assistant error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to get AI response' },
      { status: 500 }
    );
  }
}
