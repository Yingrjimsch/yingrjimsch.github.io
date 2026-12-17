import { engineReady } from "../webllm.js";

const form = document.querySelector("#qwen-form");
const question = document.querySelector("#question");
const send = form.querySelector("button");
const status = document.querySelector("#chat-status");
const answer = document.querySelector("#answer");
const biography = document.querySelector("#biography");

function asksForBiography(prompt) {
    const subject = biography.getAttribute("aria-label").toLowerCase();
    const query = prompt.toLowerCase().replace(/[’']/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
    const name = query.replace(/^(who is|whos|(?:please )?tell me about|what do you know about|what can you tell me about|describe) /, "");
    return name === subject;
}

function getBioContext() {
    const parts = [document.title];
    const nodes = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (nodes.nextNode()) {
        const node = nodes.currentNode;
        if (node.parentElement.closest("#background, #qwen-form, #chat-status, #answer, script, style, template, [hidden]")) continue;
        const text = node.textContent.trim();
        if (text) parts.push(text);
    }
    return parts.join("\n");
}

const engine = await engineReady;
send.disabled = !engine;
status.textContent = engine ? "" : "Qwen is unavailable. Check your connection and use a browser with WebGPU.";

form.addEventListener("submit", async event => {
    event.preventDefault();
    const prompt = question.value.trim();
    if (!prompt || send.disabled) return;

    if (asksForBiography(prompt) && biography.innerText.trim()) {
        answer.textContent = biography.innerText.trim();
        status.textContent = "From the biography.";
        return;
    }

    send.disabled = true;
    answer.textContent = "";
    status.textContent = "Qwen is answering…";
    try {
        const chunks = await engine.chat.completions.create({
            messages: [
                {
                    role: "system",
                    content: "Answer questions about Gabriel Nobel using the supplied biography. For a general question about him, summarize the biography. If a specific fact is missing, say the biography does not mention it.",
                },
                { role: "user", content: `Biography:\n${getBioContext()}\n\nQuestion: ${prompt}` },
            ],
            temperature: 0,
            stream: true,
            max_tokens: 512,
        });
        for await (const chunk of chunks) {
            const text = chunk.choices[0]?.delta?.content;
            if (text) answer.append(text);
        }
        status.textContent = answer.textContent ? "Answer complete." : "Qwen returned an empty answer. Try again.";
    } catch (error) {
        console.warn("Qwen could not finish its answer.", error);
        status.textContent = "Qwen could not finish its answer. Try sending your question again.";
    } finally {
        send.disabled = false;
    }
});
