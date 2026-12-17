async function loadEngine() {
    if (!navigator.gpu || !("serviceWorker" in navigator)) return null;

    let lastStep = -1;
    function logProgress({ progress, text }) {
        const step = Math.floor(Math.min(1, Math.max(0, progress)) * 20);
        if (step === lastStep) return;
        lastStep = step;
        const bar = "█".repeat(step) + "░".repeat(20 - step);
        console.info(`[WebLLM] [${bar}] ${step * 5}% ${text}`);
    }

    try {
        logProgress({ progress: 0, text: "Loading Qwen…" });
        const workers = navigator.serviceWorker;
        await workers.register(new URL("./webllm-worker.js", import.meta.url), { type: "module" });
        if (!workers.controller) {
            await new Promise(resolve => workers.addEventListener("controllerchange", resolve, { once: true }));
        }

        const { CreateServiceWorkerMLCEngine } = await import(
            "https://cdn.jsdelivr.net/npm/@mlc-ai/web-llm@0.2.89/lib/index.js"
        );
        const engine = await CreateServiceWorkerMLCEngine("Qwen2.5-0.5B-Instruct-q4f32_1-MLC", {
            initProgressCallback: logProgress,
        });
        console.info("[WebLLM] Qwen is ready.");
        return engine;
    } catch (error) {
        console.warn("WebLLM could not load Qwen.", error);
        return null;
    }
}

export const engineReady = loadEngine();
