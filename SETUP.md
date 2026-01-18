# Dyno Mock - AI Interview Platform Setup

This guide will help you set up the AI-powered technical interview platform with real voice AI.

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                        User's Browser                           │
│  ┌─────────────────┐    ┌─────────────────┐                    │
│  │   Next.js App   │    │  LiveKit Room   │                    │
│  │   (Frontend)    │◄──►│   (WebRTC)      │                    │
│  └────────┬────────┘    └────────┬────────┘                    │
└───────────┼──────────────────────┼──────────────────────────────┘
            │                      │
            ▼                      ▼
┌───────────────────┐    ┌─────────────────────────────────────────┐
│    Supabase       │    │           LiveKit Cloud                 │
│  ┌─────────────┐  │    │  ┌─────────────────────────────────┐   │
│  │  Database   │  │    │  │      AI Interview Agent         │   │
│  │  (Problems, │  │    │  │  ┌─────────┐ ┌─────┐ ┌─────┐   │   │
│  │  Users,     │  │    │  │  │   STT   │ │ LLM │ │ TTS │   │   │
│  │  Interviews)│  │    │  │  │Assembly │ │GPT-4│ │Cart-│   │   │
│  └─────────────┘  │    │  │  │   AI    │ │mini │ │esia │   │   │
└───────────────────┘    │  │  └─────────┘ └─────┘ └─────┘   │   │
                         │  └─────────────────────────────────┘   │
                         └─────────────────────────────────────────┘
```

## Prerequisites

- Node.js 18+ 
- Python 3.10+ (for the AI agent)
- A LiveKit Cloud account (free tier available)
- A Supabase account (free tier available)

## Quick Start

### 1. Clone and Install

```bash
cd orchids-dyno-mock-frontend-build-main
npm install
```

### 2. Set Up LiveKit Cloud

1. Go to [LiveKit Cloud](https://cloud.livekit.io) and create a free account
2. Create a new project
3. Copy your API credentials from the project settings

### 3. Set Up Supabase

1. Go to [Supabase](https://supabase.com) and create a project
2. Run the database schema (see `supabase/schema.sql` if available)
3. Copy your project URL and keys

### 4. Configure Environment Variables

```bash
cp env.example .env.local
```

Edit `.env.local` with your credentials:

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# LiveKit
LIVEKIT_API_KEY=your-api-key
LIVEKIT_API_SECRET=your-api-secret
NEXT_PUBLIC_LIVEKIT_URL=wss://your-project.livekit.cloud
```

### 5. Set Up the AI Agent

```bash
cd agent

# Create virtual environment
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Copy environment config
cp .env.example .env.local
# Edit .env.local with your LiveKit credentials

# Download model files
python interview_agent.py download-files
```

### 6. Run Everything

**Terminal 1 - Frontend:**
```bash
npm run dev
```

**Terminal 2 - AI Agent:**
```bash
cd agent
source .venv/bin/activate
python interview_agent.py dev
```

### 7. Test It Out

1. Open http://localhost:3000
2. Click "Start Interview"
3. Allow microphone access when prompted
4. Start talking to the AI interviewer!

## How It Works

### Voice Pipeline

1. **User speaks** → Browser captures audio via WebRTC
2. **Audio sent to LiveKit** → Real-time streaming to cloud
3. **Speech-to-Text** → AssemblyAI transcribes in real-time
4. **LLM Processing** → GPT-4.1 mini generates response
5. **Text-to-Speech** → Cartesia Sonic-3 synthesizes natural voice
6. **Audio streamed back** → User hears AI response

### The AI Agent

The agent (`agent/interview_agent.py`) is a Python application that:
- Connects to LiveKit rooms automatically
- Receives the interview problem context
- Conducts natural voice conversations
- Provides hints and feedback
- Evaluates candidate approaches

### Fallback Mode

If LiveKit is not configured, the app falls back to:
- Browser-based speech recognition (Web Speech API)
- Browser-based text-to-speech
- Text-based chat with the OpenRouter API

## Deployment

### Deploy Frontend to Vercel

```bash
vercel deploy
```

Set environment variables in Vercel dashboard.

### Deploy Agent to LiveKit Cloud

```bash
cd agent
lk agent create
```

This will:
1. Build a Docker container
2. Deploy to LiveKit Cloud
3. Auto-scale based on demand

## Customization

### Change AI Voice

Edit `agent/interview_agent.py`:

```python
# Use a different Cartesia voice
tts="cartesia/sonic-3:YOUR_VOICE_ID",
```

Browse voices at [Cartesia](https://cartesia.ai).

### Change LLM

```python
# Use GPT-4 for better reasoning
llm="openai/gpt-4",

# Or use Claude
llm="anthropic/claude-3-sonnet",
```

### Customize Interview Style

Edit the `InterviewerAgent` class instructions in `interview_agent.py`.

## Troubleshooting

### "Voice mode unavailable"
- Check LiveKit credentials in `.env.local`
- Ensure the agent is running (`python interview_agent.py dev`)
- Check browser console for connection errors

### Agent not responding
- Verify the agent connected to the room (check terminal output)
- Ensure microphone permissions are granted
- Try the LiveKit Playground to test: https://agents-playground.livekit.io

### High latency
- LiveKit Inference provides lowest latency
- Check your network connection
- Consider using a region closer to you

## Resources

- [LiveKit Agents Documentation](https://docs.livekit.io/agents)
- [LiveKit Cloud Dashboard](https://cloud.livekit.io)
- [Supabase Documentation](https://supabase.com/docs)
- [Next.js Documentation](https://nextjs.org/docs)




