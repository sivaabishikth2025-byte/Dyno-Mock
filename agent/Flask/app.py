from flask import Flask, request, jsonify
from flask_cors import CORS
import uuid, time
from google import genai

app = Flask(__name__)
# Allow all origins, methods, and headers (dev-only)
CORS(app, resources={r"/api/*": {"origins": "*"}})

# In-memory job store
jobs = {}

STEPS = [
    "[INIT] Parsing prompt",
    "[LLM] Generating animation plan",
    "[MANIM] Building scene graph",
    "[RENDER] Rendering frames",
    "[DONE] Finalizing video",
]

DURATIONS = [0.0, 0.8, 1.6, 2.4, 3.0]  # seconds since start

@app.route("/api/learn/run", methods=["POST"])
def run():
    data = request.get_json()
    prompt = data.get("prompt", "")

    job_id = str(uuid.uuid4())
    jobs[job_id] = {
        "start_time": time.time(),
        "prompt": prompt,
    }

    return jsonify({"jobId": job_id})


@app.route("/api/learn/status", methods=["GET"])
def status():
    job_id = request.args.get("id")
    job = jobs.get(job_id)

    if not job:
        return jsonify({"error": "Invalid job id"}), 404

    elapsed = time.time() - job["start_time"]

    logs = [
        step for step, t in zip(STEPS, DURATIONS)
        if elapsed >= t
    ]

    response = {"logs": logs}

    if elapsed >= DURATIONS[-1]:
        response["videoUrl"] = "/SlidingWindowIntuition.mp4"

    return jsonify(response)

if __name__ == "__main__":
    app.run(debug=False, port=5000)