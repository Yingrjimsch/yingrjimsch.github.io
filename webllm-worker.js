import { ServiceWorkerMLCEngineHandler } from "https://cdn.jsdelivr.net/npm/@mlc-ai/web-llm@0.2.89/lib/index.js";

self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));

const handler = new ServiceWorkerMLCEngineHandler();
const loadModel = handler.engine.reload.bind(handler.engine);
let loading;

// Pages opening during the first Qwen load share its in-flight download and GPU setup.
handler.engine.reload = (...args) => {
    loading ??= loadModel(...args).finally(() => { loading = undefined; });
    return loading;
};
