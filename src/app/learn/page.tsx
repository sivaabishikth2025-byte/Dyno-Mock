"use client";

import { useState } from "react";
import {
    Loader2,
    Play
} from "lucide-react";
import { AppShell } from "@/components/AppShell";

export default function LearnPage() {
    const [prompt, setPrompt] = useState("");
    const [logs, setLogs] = useState<string[]>([]);
    const [running, setRunning] = useState(false);
    const [showVideo, setShowVideo] = useState(false);

    const runFakePipeline = async () => {
        setRunning(true);
        setShowVideo(false);
        setLogs([]);

        const fakeLogs = [
            "[INIT] Parsing prompt",
            "[LLM] Generating animation plan",
            "[MANIM] Building scene graph",
            "[RENDER] Rendering frames",
            "[DONE] Finalizing video",
        ];

        fakeLogs.forEach((log, i) => {
            setTimeout(() => {
                setLogs((prev) => [...prev, log]);
            }, i * 500);
        });

        setTimeout(() => {
            setRunning(false);
            setShowVideo(true);
        }, 2500);
    };

    return (
        <AppShell>
            <div className="min-h-screen bg-[#050810] p-8 text-white font-mono">
                <div className="max-w-4xl mx-auto space-y-6">
                    <div className="border border-[#00ff88]/30 rounded-xl p-6 bg-black/40">
                        <h1 className="text-lg mb-4 text-[#00ff88]">
                            Learn Mode • Prompt → Animation
                        </h1>

                        <textarea
                            className="w-full bg-black/60 border border-[#00ff88]/20 rounded-lg p-4 text-sm"
                            rows={4}
                            placeholder="Explain sliding window intuitively..."
                            value={prompt}
                            onChange={(e) => setPrompt(e.target.value)}
                        />

                        <button
                            onClick={runFakePipeline}
                            disabled={running}
                            className="mt-4 flex items-center gap-2 px-6 py-3 bg-[#00ff88] text-black rounded-lg"
                        >
                            {running ? <Loader2 className="animate-spin" /> : <Play />}
                            SUBMIT
                        </button>
                    </div>

                    {logs.length > 0 && (
                        <div className="border border-[#00ff88]/30 rounded-xl p-6 bg-black/40">
                            <h2 className="text-sm mb-3 text-[#00d4ff]">Execution Log</h2>
                            <div className="space-y-1 text-sm">
                                {logs.map((log, i) => (
                                    <div key={i} className="text-[#9effc3]">
                                        {log}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {showVideo && (
                        <div className="border border-[#00ff88]/30 rounded-xl p-6 bg-black/40">
                            <h2 className="text-sm mb-3 text-[#00d4ff]">
                                Sliding Window Intuition
                            </h2>
                            <video controls className="w-full rounded-lg">
                                <source src="/SlidingWindowIntuition.mp4" type="video/mp4" />
                            </video>
                        </div>
                    )}
                </div>
            </div>
        </AppShell>
    );
}
