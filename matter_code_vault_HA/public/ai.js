// Constants are now managed globally in script.js

async function askLocalAI(prompt, model, isJson = false, systemInstruction = null) {
    const targetModel = model || window.REASONING_MODEL || "qwen2.5:3b";
    const proxyUrl = window.AI_PROXY_URL || "api/ai";
    
    const messages = [];
    if (systemInstruction) {
        messages.push({ role: "system", content: systemInstruction });
    }
    messages.push({ role: "user", content: prompt });

    try {
        const res = await fetch(proxyUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                model: targetModel,
                messages: messages,
                temperature: 0.1
            })
        });
        
        if (!res.ok) {
            const errData = await res.json().catch(() => ({}));
            const errMsg = errData.message || errData.error || `HTTP ${res.status}`;
            console.error("AI Proxy Error:", res.status, errData);
            showToast(`AI 오류: ${errMsg}`);
            return { error: errMsg };
        }

        const data = await res.json();
        
        // LocalAI might return an error object inside a 200 OK response (unlikely but possible)
        if (data.error) {
            console.error("AI Server Error:", data.error);
            showToast(`AI 오류: ${data.error.message || data.error}`);
            return { error: data.error.message || data.error };
        }

        let text = data.choices?.[0]?.message?.content || "";
        if (isJson) {
            const jsonMatch = text.match(/\{[\s\S]*\}/);
            return jsonMatch ? JSON.parse(jsonMatch[0]) : null;
        }
        return { text: text };
    } catch (e) {
        console.error("AI Error:", e);
        showToast("AI 네트워크 요청 실패");
        return { error: e.message || "네트워크 요청 실패" };
    }
}

function getAIInsights() { 
    document.getElementById('aiQaModal').classList.remove('hidden'); 
    const output = document.getElementById('aiQaOutput');
    if (output) output.scrollTop = 0;
    document.getElementById('aiQaInput')?.focus(); 
}
function closeAiQaModal() { document.getElementById('aiQaModal').classList.add('hidden'); }

async function sendAiQuery() {
    const input = document.getElementById('aiQaInput');
    if (!input) return;
    const output = document.getElementById('aiQaOutput');
    const placeholder = document.getElementById('aiQaPlaceholder');
    const query = input.value.trim();
    if (!query) return;

    placeholder.classList.add('hidden');
    output.innerHTML += `<div class="mb-4 text-right"><span class="bg-indigo-100 text-indigo-800 px-3 py-2 rounded-lg inline-block text-left font-medium">${query}</span></div>`;

    const loadingId = "ai-loading-" + Date.now();
    output.innerHTML += `<div id="${loadingId}" class="mb-4 text-left"><span class="text-slate-400 text-xs animate-pulse">AI 답변 생성 중...</span></div>`;
    output.scrollTop = output.scrollHeight;
    input.value = '';

    const systemInstruction = "너는 스마트홈, IoT, Matter 표준 전문 AI 어시스턴트야. 별도의 언급이 없더라도 모든 답변은 스마트홈, 홈 자동화, IoT 기기 맥락에서 전문적으로 답변해줘. 브랜드명(예: 아카라, 필립스 휴 등)은 일반 명사가 아닌 IoT 제품 브랜드로 인식해야 해.";
    const model = window.REASONING_MODEL || "qwen2.5:3b";
    
    // Pass systemInstruction cleanly
    const response = await askLocalAI(query, model, false, systemInstruction);

    const loadingEl = document.getElementById(loadingId);
    if (loadingEl) loadingEl.remove();

    if (response && response.text) {
        const html = marked.parse(response.text);
        output.innerHTML += `<div class="mb-4 text-left"><div class="bg-white border border-slate-200 p-3 rounded-xl inline-block text-left prose-sm max-w-none">${html}</div></div>`;
    } else {
        const errorMsg = response?.error || "응답 내용이 없습니다.";
        output.innerHTML += `<div class="mb-4 text-left"><span class="text-red-400 text-xs font-bold bg-red-50 p-2 rounded-lg border border-red-100 inline-block">AI 응답 실패: ${errorMsg}</span></div>`;
    }
    output.scrollTop = output.scrollHeight;
}

async function suggestDeviceName() {
    console.log("[AI-Naming] Button clicked.");
    const manufacturer = document.getElementById('devManufacturer')?.value;
    const type = document.getElementById('devType')?.value;
    const location = document.getElementById('devLoc')?.value;
    const nameInput = document.getElementById('devName');
    const statusEl = document.getElementById('aiNameStatus');

    if (!manufacturer || !type) { 
        console.warn("[AI-Naming] Missing required fields:", { manufacturer, type });
        showToast("제조사와 기기 종류를 먼저 선택해야 작명이 가능합니다."); 
        return; 
    }

    try {
        if(statusEl) statusEl.classList.remove('hidden');
        if(nameInput) nameInput.placeholder = "AI가 멋진 이름을 생각 중...";
        
        const namingSystemInstruction = [
            "너는 스마트홈 기기 작명 전문가이자 뛰어난 오타 교정기야.",
            "주어진 정보를 바탕으로 명백한 오타를 스스로 교정하고, 직관적인 한국어 기기 이름을 추천해.",
            "[절대 규칙]",
            "1. 명백한 오타는 자동 교정할 것 (예: 플립스 섹서 -> Philips 센서, 스위찌 -> 스위치, 전등/램프 -> 조명, 도워락 -> 도어락)",
            "2. 이모지(💡, 🚪 등), 특수기호, 따옴표, 괄호((), [])는 절대 사용 금지.",
            "3. 부연 설명 없이 오직 '추천 이름'만 한 줄의 텍스트로 출력할 것."
        ].join("\n");

        const prompt = `제조사: ${manufacturer}, 기기 종류: ${type}, 설치 장소: ${location || '미지정'}\n추천 기기 이름:`;

        console.log("[AI-Naming] Requesting suggestion for:", { manufacturer, type, location });
        const model = window.REASONING_MODEL || "qwen2.5:3b";
        const result = await askLocalAI(prompt, model, false, namingSystemInstruction);
        
        if (result && result.text !== undefined) {
            const cleanedSuggestion = result.text
                .replace(/["'`()\[\]]/g, '')
                .split('\n')[0]
                .trim();
            if (cleanedSuggestion && nameInput) { 
                console.log("[AI-Naming] Success:", cleanedSuggestion);
                nameInput.value = cleanedSuggestion; 
                showToast("이름이 추천되었습니다!"); 
            } else {
                console.error("[AI-Naming] Empty response from AI.");
                showToast("AI가 답변을 하지 못했습니다. 다시 시도해주세요.");
                if(nameInput) nameInput.placeholder = "예: 거실 천장 조명";
            }
        } else {
            // Specific error toast was already shown by askLocalAI
            if(nameInput) nameInput.placeholder = `오류: ${result?.error || "요청 실패"}`;
        }
    } catch (err) {
        console.error("[AI-Naming] Error:", err);
        showToast("작명 실패! HA 설정의 LocalAI IP를 확인해 주세요.");
    } finally {
        if(statusEl) statusEl.classList.add('hidden');
    }
}



// Window Bindings for HTML Inline Events & Scope Sharing
if(typeof window !== 'undefined' && !window.app) window.app = {};
window.askLocalAI = typeof askLocalAI !== 'undefined' ? askLocalAI : window.askLocalAI;
if(typeof window.app !== 'undefined') window.app.askLocalAI = window.askLocalAI;
window.getAIInsights = typeof getAIInsights !== 'undefined' ? getAIInsights : window.getAIInsights;
if(typeof window.app !== 'undefined') window.app.getAIInsights = window.getAIInsights;
window.closeAiQaModal = typeof closeAiQaModal !== 'undefined' ? closeAiQaModal : window.closeAiQaModal;
if(typeof window.app !== 'undefined') window.app.closeAiQaModal = window.closeAiQaModal;
window.sendAiQuery = typeof sendAiQuery !== 'undefined' ? sendAiQuery : window.sendAiQuery;
if(typeof window.app !== 'undefined') window.app.sendAiQuery = window.sendAiQuery;
window.suggestDeviceName = typeof suggestDeviceName !== 'undefined' ? suggestDeviceName : window.suggestDeviceName;
if(typeof window.app !== 'undefined') window.app.suggestDeviceName = window.suggestDeviceName;
window.AI_PROXY_URL = typeof AI_PROXY_URL !== 'undefined' ? AI_PROXY_URL : window.AI_PROXY_URL;
if(typeof window.app !== 'undefined') window.app.AI_PROXY_URL = window.AI_PROXY_URL;
