import {
  createDecartClient,
  models,
  type RealTimeClient,
  type DecartSDKError,
  type ConnectionState,
  type WebRTCStats,
} from "@decartai/sdk";

// ── DOM Elements ──────────────────────────────────────────────

const $ = <T extends HTMLElement>(id: string) =>
  document.getElementById(id) as T;

const apiKeyInput = $<HTMLInputElement>("api-key");
const videoInput = $<HTMLVideoElement>("video-input");
const videoOutput = $<HTMLVideoElement>("video-output");
const promptInput = $<HTMLInputElement>("prompt-input");
const enhanceToggle = $<HTMLInputElement>("enhance-toggle");
const btnConnect = $<HTMLButtonElement>("btn-connect");
const btnDisconnect = $<HTMLButtonElement>("btn-disconnect");
const btnSample = $<HTMLButtonElement>("btn-sample");
const btnUpload = $<HTMLButtonElement>("btn-upload");
const btnCamera = $<HTMLButtonElement>("btn-camera");
const videoUpload = $<HTMLInputElement>("video-upload");
const statusEl = $<HTMLSpanElement>("status");
const errorBanner = $<HTMLDivElement>("error-banner");
const statsPanel = $<HTMLDivElement>("stats-panel");
const statFps = $<HTMLSpanElement>("stat-fps");
const statBitrate = $<HTMLSpanElement>("stat-bitrate");
const statRtt = $<HTMLSpanElement>("stat-rtt");
const statTime = $<HTMLSpanElement>("stat-time");

// ── State ─────────────────────────────────────────────────────

const model = models.realtime("mirage_v2");

let realtimeClient: RealTimeClient | null = null;
let currentStream: MediaStream | null = null;
let sourceMode: "sample" | "upload" | "camera" = "sample";

// ── Helpers ───────────────────────────────────────────────────

function setStatus(state: ConnectionState | string) {
  statusEl.textContent = `Status: ${state}`;
  statusEl.className = `status status-${state}`;
}

function showError(msg: string) {
  errorBanner.textContent = msg;
  errorBanner.hidden = false;
  setTimeout(() => {
    errorBanner.hidden = true;
  }, 8000);
}

function clearError() {
  errorBanner.hidden = true;
}

/**
 * Create a MediaStream from a <video> element playing a file.
 * Uses captureStream() to produce a live MediaStream from the video playback.
 */
function captureStreamFromVideo(video: HTMLVideoElement): MediaStream {
  // captureStream is available on HTMLVideoElement in modern browsers
  // but TypeScript doesn't have it in the default lib typings
  const v = video as HTMLVideoElement & {
    captureStream(fps?: number): MediaStream;
    mozCaptureStream?(fps?: number): MediaStream;
  };

  if (typeof v.captureStream === "function") {
    return v.captureStream(model.fps);
  }
  if (typeof v.mozCaptureStream === "function") {
    return v.mozCaptureStream(model.fps);
  }
  throw new Error(
    "captureStream is not supported in this browser. Try Chrome or Edge."
  );
}

/**
 * Load a video source into the input video element and return a MediaStream.
 */
async function loadVideoSource(src: string): Promise<MediaStream> {
  videoInput.src = src;
  videoInput.loop = true;
  videoInput.muted = true;
  videoInput.width = model.width;
  videoInput.height = model.height;

  await videoInput.play();
  return captureStreamFromVideo(videoInput);
}

// ── Source Selection ──────────────────────────────────────────

function setActiveSource(mode: "sample" | "upload" | "camera") {
  sourceMode = mode;
  btnSample.classList.toggle("active", mode === "sample");
  btnUpload.classList.toggle("active", mode === "upload");
  btnCamera.classList.toggle("active", mode === "camera");
  updateConnectButton();
}

btnSample.addEventListener("click", () => {
  setActiveSource("sample");
});

btnUpload.addEventListener("click", () => {
  videoUpload.click();
});

videoUpload.addEventListener("change", () => {
  if (videoUpload.files?.length) {
    setActiveSource("upload");
  }
});

btnCamera.addEventListener("click", () => {
  setActiveSource("camera");
});

// ── Connect / Disconnect ─────────────────────────────────────

function updateConnectButton() {
  const hasKey = apiKeyInput.value.trim().length > 0;
  btnConnect.disabled = !hasKey;
}

apiKeyInput.addEventListener("input", updateConnectButton);

// Pre-fill from env if available
const envKey = import.meta.env.VITE_DECART_API_KEY;
if (envKey && envKey !== "your-api-key-here") {
  apiKeyInput.value = envKey;
  updateConnectButton();
}

btnConnect.addEventListener("click", async () => {
  clearError();

  const apiKey = apiKeyInput.value.trim();
  if (!apiKey) {
    showError("Please enter your Decart API key.");
    return;
  }

  try {
    btnConnect.disabled = true;
    btnConnect.textContent = "Connecting…";
    setStatus("connecting");

    // Get the stream based on selected source
    if (sourceMode === "camera") {
      currentStream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: {
          frameRate: model.fps,
          width: model.width,
          height: model.height,
        },
      });
      videoInput.srcObject = currentStream;
      await videoInput.play();
    } else if (sourceMode === "upload" && videoUpload.files?.length) {
      const file = videoUpload.files[0];
      const url = URL.createObjectURL(file);
      currentStream = await loadVideoSource(url);
    } else {
      // Sample video
      currentStream = await loadVideoSource("/sample.mp4");
    }

    const client = createDecartClient({ apiKey });

    realtimeClient = await client.realtime.connect(currentStream, {
      model,
      onRemoteStream: (transformedStream) => {
        videoOutput.srcObject = transformedStream;
      },
      initialState: {
        prompt: {
          text: promptInput.value || "Anime style",
          enhance: enhanceToggle.checked,
        },
      },
    });

    // Connection state events
    realtimeClient.on("connectionChange", (state: ConnectionState) => {
      setStatus(state);

      if (state === "generating") {
        statsPanel.hidden = false;
      }
      if (state === "disconnected") {
        onDisconnected();
      }
    });

    // Error events
    realtimeClient.on("error", (error: DecartSDKError) => {
      console.error("[Decart SDK Error]", error.code, error.message);
      showError(`${error.code}: ${error.message}`);
    });

    // Stats events
    realtimeClient.on("stats", (stats: WebRTCStats) => {
      if ("framesPerSecond" in stats) {
        statFps.textContent = `FPS: ${(stats as Record<string, unknown>).framesPerSecond ?? "--"}`;
      }
      if ("bitrate" in stats) {
        const br = (stats as Record<string, unknown>).bitrate;
        statBitrate.textContent = `Bitrate: ${typeof br === "number" ? `${(br / 1000).toFixed(0)} kbps` : "--"}`;
      }
      if ("roundTripTime" in stats) {
        const rtt = (stats as Record<string, unknown>).roundTripTime;
        statRtt.textContent = `RTT: ${typeof rtt === "number" ? `${(rtt * 1000).toFixed(0)} ms` : "--"}`;
      }
    });

    // Generation tick for elapsed time
    realtimeClient.on("generationTick", ({ seconds }: { seconds: number }) => {
      statTime.textContent = `Time: ${seconds}s`;
    });

    // UI state
    btnConnect.hidden = true;
    btnDisconnect.hidden = false;
    setStatus("connected");
  } catch (err) {
    console.error("Connection failed:", err);
    showError(
      err instanceof Error ? err.message : "Failed to connect to Decart AI."
    );
    btnConnect.disabled = false;
    btnConnect.textContent = "Connect";
    setStatus("disconnected");
  }
});

btnDisconnect.addEventListener("click", () => {
  disconnect();
});

function disconnect() {
  if (realtimeClient) {
    realtimeClient.disconnect();
    realtimeClient = null;
  }
  onDisconnected();
}

function onDisconnected() {
  // Stop camera tracks if any
  if (sourceMode === "camera" && currentStream) {
    currentStream.getTracks().forEach((track) => track.stop());
  }
  currentStream = null;

  videoOutput.srcObject = null;
  statsPanel.hidden = true;

  btnConnect.hidden = false;
  btnConnect.disabled = false;
  btnConnect.textContent = "Connect";
  btnDisconnect.hidden = true;
  setStatus("disconnected");
}

// ── Prompt Controls ──────────────────────────────────────────

let promptDebounceTimer: ReturnType<typeof setTimeout> | null = null;

promptInput.addEventListener("input", () => {
  if (!realtimeClient) return;

  if (promptDebounceTimer) clearTimeout(promptDebounceTimer);
  promptDebounceTimer = setTimeout(() => {
    const text = promptInput.value.trim();
    if (text) {
      realtimeClient?.setPrompt(text, { enhance: enhanceToggle.checked });
    }
  }, 500);
});

// Preset buttons
document.querySelectorAll<HTMLButtonElement>(".preset-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const prompt = btn.dataset.prompt;
    if (!prompt) return;

    promptInput.value = prompt;
    if (realtimeClient) {
      realtimeClient.setPrompt(prompt, { enhance: enhanceToggle.checked });
    }
  });
});

// ── Cleanup ──────────────────────────────────────────────────

window.addEventListener("beforeunload", () => {
  disconnect();
});
