import { AccessToken, RoomServiceClient, AgentDispatchClient } from "livekit-server-sdk";

const LIVEKIT_API_KEY = process.env.LIVEKIT_API_KEY;
const LIVEKIT_API_SECRET = process.env.LIVEKIT_API_SECRET;
const LIVEKIT_URL = process.env.NEXT_PUBLIC_LIVEKIT_URL || "";
const LIVEKIT_WS_URL = process.env.LIVEKIT_WS_URL || LIVEKIT_URL;

export async function createLiveKitToken(
  roomName: string,
  participantName: string,
  participantIdentity: string
): Promise<string> {
  if (!LIVEKIT_API_KEY || !LIVEKIT_API_SECRET) {
    throw new Error("LiveKit credentials not configured");
  }

  const at = new AccessToken(LIVEKIT_API_KEY, LIVEKIT_API_SECRET, {
    identity: participantIdentity,
    name: participantName,
  });

  at.addGrant({
    room: roomName,
    roomJoin: true,
    canPublish: true,
    canSubscribe: true,
    canPublishData: true,
  });

  return await at.toJwt();
}

export async function createRoomForInterview(roomName: string): Promise<void> {
  if (!LIVEKIT_API_KEY || !LIVEKIT_API_SECRET || !LIVEKIT_URL) {
    throw new Error("LiveKit credentials not configured");
  }

  const roomService = new RoomServiceClient(
    LIVEKIT_URL.replace("wss://", "https://").replace("ws://", "http://"),
    LIVEKIT_API_KEY,
    LIVEKIT_API_SECRET
  );

  try {
    // Create the room (this will start the agent automatically if configured)
    await roomService.createRoom({
      name: roomName,
      emptyTimeout: 600, // 10 minutes
      maxParticipants: 2, // Just the candidate and AI agent
    });
  } catch (error) {
    // Room might already exist, which is fine
    console.log("Room creation result:", error);
  }
}

export async function dispatchAgentToRoom(roomName: string): Promise<void> {
  if (!LIVEKIT_API_KEY || !LIVEKIT_API_SECRET || !LIVEKIT_URL) {
    throw new Error("LiveKit credentials not configured");
  }

  const httpUrl = LIVEKIT_URL.replace("wss://", "https://").replace("ws://", "http://");
  
  const agentDispatch = new AgentDispatchClient(
    httpUrl,
    LIVEKIT_API_KEY,
    LIVEKIT_API_SECRET
  );

  try {
    // Dispatch the interview agent to the room
    await agentDispatch.createDispatch(roomName, "interview-agent", {
      metadata: JSON.stringify({ type: "interview" })
    });
  } catch (error) {
    console.log("Agent dispatch result:", error);
  }
}

export function getLiveKitUrl(): string {
  return LIVEKIT_WS_URL || LIVEKIT_URL;
}

export function isLiveKitConfigured(): boolean {
  return !!(
    LIVEKIT_API_KEY && 
    LIVEKIT_API_SECRET && 
    LIVEKIT_URL &&
    LIVEKIT_URL !== "" &&
    !LIVEKIT_URL.includes("your-livekit-server")
  );
}
