
// ==========================================
// 1. API MANZILI
// ==========================================

// Bu yerga o'zing yaratgan Django endpointni yozasan.
const API_URL = "api/gemini_respons/";


// ==========================================
// 2. HTML ELEMENTLAR
// ==========================================

const micButton = document.getElementById("micButton");
const sendButton = document.getElementById("sendButton");

const statusText = document.getElementById("statusText");
const userText = document.getElementById("userText");
const aiText = document.getElementById("aiText");

const teacherFace = document.getElementById("teacherFace");


// ==========================================
// 3. CSRF TOKEN
// ==========================================

const csrfInput = document.querySelector(
    'input[name="csrfmiddlewaretoken"]'
);

const csrfToken = csrfInput ? csrfInput.value : "";


// ==========================================
// 4. O'ZGARUVCHILAR
// ==========================================

let recognizedText = "";

let isListening = false;
let isBusy = false;
let recognitionError = false;


// ==========================================
// 5. STATUSNI O'ZGARTIRISH
// ==========================================

function setStatus(message) {
    statusText.textContent = message;
}


// ==========================================
// 6. SPEECH RECOGNITION
// ==========================================

const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

let recognition = null;


if (SpeechRecognition) {

    recognition = new SpeechRecognition();

    recognition.lang = "uz-UZ";

    recognition.continuous = false;

    recognition.interimResults = false;

    recognition.maxAlternatives = 1;


} else {

    setStatus("Brauzeringiz ovozni aniqlashni qo'llamaydi.");

    micButton.disabled = true;

}


// ==========================================
// 7. MIKROFON TUGMASI
// ==========================================

micButton.addEventListener("click", function () {

    if (!recognition || isBusy || isListening) {
        return;
    }

    recognizedText = "";

    userText.textContent = "...";

    sendButton.disabled = true;

    try {

        micButton.disabled = true;

        recognition.start();

    }

    catch (error) {

        console.error("Microphone error:", error);

        micButton.disabled = false;

        setStatus("Mikrofonni ishga tushirib bo'lmadi.");

    }

});


// ==========================================
// 8. TINGLASH BOSHLANDI
// ==========================================

if (recognition) {

    recognition.onstart = function () {

        isListening = true;

        recognitionError = false;

        setStatus("🎤 Eshitayapman...");

    };


    // ======================================
    // 9. OVOZNI MATNGA AYLANTIRISH
    // ======================================

    recognition.onresult = function (event) {

        const result = event.results[event.resultIndex];

        if (!result || !result.isFinal) {
            return;
        }

        recognizedText = result[0].transcript.trim();

        if (!recognizedText) {
            return;
        }

        // User gapini HTMLga chiqarish
        userText.textContent = recognizedText;

        // Yuborish tugmasini yoqish
        sendButton.disabled = false;

        setStatus("Matn tayyor. Yuborishingiz mumkin.");

    };


    // ======================================
    // 10. TINGLASHDA XATOLIK
    // ======================================

    recognition.onerror = function (event) {

        console.error("Speech recognition error:", event.error);

        recognitionError = true;

        const errors = {

            "not-allowed":
                "Mikrofon uchun ruxsat berilmadi.",

            "service-not-allowed":
                "Ovozni aniqlash xizmati taqiqlangan.",

            "no-speech":
                "Ovoz aniqlanmadi. Qayta gapiring.",

            "audio-capture":
                "Mikrofon topilmadi.",

            "network":
                "Ovozni aniqlashda tarmoq xatoligi.",

            "aborted":
                "Tinglash bekor qilindi."

        };

        setStatus(
            errors[event.error] ||
            "Ovoz aniqlashda xatolik yuz berdi."
        );

    };


    // ======================================
    // 11. TINGLASH TUGADI
    // ======================================

    recognition.onend = function () {

        isListening = false;

        if (!isBusy) {
            micButton.disabled = false;
        }

        if (recognizedText) {

            setStatus("Matn tayyor. Yuborishingiz mumkin.");

        } else if (!recognitionError) {

            setStatus("Nutq aniqlanmadi. Qayta urinib ko'ring.");

        }

        recognitionError = false;

    };

}


// ==========================================
// 12. YUBORISH TUGMASI
// ==========================================

sendButton.addEventListener("click", function () {

    sendMessage(recognizedText);

});


// ==========================================
// 13. BACKENDGA SO'ROV YUBORISH
// ==========================================

async function sendMessage(message) {

    if (!message || !message.trim()) {

        setStatus("Avval gapiring.");

        return;

    }

    if (isBusy || isListening) {
        return;
    }

    if (API_URL === "/YOUR_API_ENDPOINT/") {

        setStatus("API_URL manzilini sozlang.");

        console.error("Django API endpoint manzili kiritilmagan.");

        return;

    }

    isBusy = true;

    micButton.disabled = true;

    sendButton.disabled = true;

    setStatus("🤖 AI javob tayyorlayapti...");


    // Request headerlari
    const headers = {

        "Content-Type": "application/json"

    };

    if (csrfToken) {

        headers["X-CSRFToken"] = csrfToken;

    }


    try {

        // Backendga POST so'rov
        const response = await fetch(API_URL, {

            method: "POST",

            headers: headers,

            body: JSON.stringify({

                message: message

            })

        });


        // HTTP xatolikni tekshirish
        if (!response.ok) {

            throw new Error(
                "Server xatoligi: " + response.status
            );

        }


        // JSON javobni olish
        const data = await response.json();


        // Backenddan kelgan javob
        const answer = data.response;


        if (typeof answer !== "string" || !answer.trim()) {

            throw new Error(
                "Backend javobida response topilmadi."
            );

        }


        // AI javobini HTMLga chiqarish
        aiText.textContent = answer;


        // Savolni qayta yuborishning oldini olish
        recognizedText = "";


        // AI javobini ovozga aylantirish
        speakText(answer);


    }

    catch (error) {

        console.error("Backend error:", error);

        setStatus("❌ Backend bilan bog'lanishda xatolik.");

        isBusy = false;

        micButton.disabled = !recognition;

        sendButton.disabled = !recognizedText;

    }

}


// ==========================================
// 14. MATNNI OVOZGA AYLANTIRISH
// ==========================================

function speakText(text) {

    if (!("speechSynthesis" in window)) {

        setStatus("Brauzeringiz ovoz chiqarishni qo'llamaydi.");

        finishSpeaking();

        return;

    }


    // Oldingi ovozni to'xtatish
    window.speechSynthesis.cancel();


    // Gapiriladigan matn obyekti
    const speech = new SpeechSynthesisUtterance(text);


    // Ovoz sozlamalari
    speech.lang = "uz-UZ";

    speech.rate = 1;

    speech.pitch = 1;

    speech.volume = 1;


    // ======================================
    // AI GAPIRISHNI BOSHLADI
    // ======================================

    speech.onstart = function () {

        setStatus("🔊 AI gapiryapti...");

        teacherFace.classList.add("talking");

    };


    // ======================================
    // AI GAPIRISHNI TUGATDI
    // ======================================

    speech.onend = function () {

        teacherFace.classList.remove("talking");

        finishSpeaking();

    };


    // ======================================
    // OVOZ XATOLIGI
    // ======================================

    speech.onerror = function (event) {

        console.error("Speech synthesis error:", event.error);

        teacherFace.classList.remove("talking");

        setStatus("Ovoz chiqarishda xatolik.");

        finishSpeaking();

    };


    // OVOZNI ISHGA TUSHIRISH
    window.speechSynthesis.speak(speech);

}


// ==========================================
// 15. GAPIRISH TUGAGANDAN KEYIN
// ==========================================

function finishSpeaking() {

    isBusy = false;

    teacherFace.classList.remove("talking");

    micButton.disabled = !recognition;

    sendButton.disabled = !recognizedText;

    setStatus("Tayyor. Yana gapirishingiz mumkin.");

}
