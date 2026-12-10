let html5QrCode;

function generateOMRSheet() {
    const name = document.getElementById('omr-stu-name').value.trim();
    const seat = document.getElementById('omr-stu-seat').value.trim();
    const grade = document.getElementById('inp-grade').value.trim();
    const section = document.getElementById('inp-section').value.trim();

    if (!name || !seat) return alert('أدخل اسم الطالب ورقم الجلوس أولاً.');
    if (questions.length === 0) return alert('أضف أسئلة الاختبار أولاً لتوليد الدوائر.');

    document.getElementById('sheet-name').innerText = name;
    document.getElementById('sheet-class').innerText = `${grade} - ${section}`;
    document.getElementById('sheet-seat').innerText = seat;

    const qrContainer = document.getElementById('omr-qrcode');
    qrContainer.innerHTML = '';
    const studentPayload = JSON.stringify({ n: name, s: seat, g: grade, c: section });
    new QRCode(qrContainer, { text: studentPayload, width: 100, height: 100 });

    const grid = document.getElementById('omr-bubbles-grid');
    grid.innerHTML = questions.map((_, idx) => `
        <div class="omr-row">
            <span class="q-num">${idx + 1}.</span>
            <span class="bubble">أ</span>
            <span class="bubble">ب</span>
            <span class="bubble">ج</span>
            <span class="bubble">د</span>
        </div>
    `).join('');
}

function startCameraScanner() {
    html5QrCode = new Html5Qrcode("qr-reader");
    html5QrCode.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 250, height: 250 } },
        (decodedText) => {
            try {
                const studentData = JSON.parse(decodedText);
                stopCameraScanner();
                processOMRFrame(studentData);
            } catch (e) {
                console.log("QR غير صالح لورقة الاختبار");
            }
        }
    ).catch(err => alert("تعذر الوصول للكاميرا: " + err));
}

function stopCameraScanner() {
    if (html5QrCode) {
        html5QrCode.stop().catch(() => {});
    }
}

function processOMRFrame(studentData) {
    const video = document.querySelector('#qr-reader video');
    const canvas = document.getElementById('omr-canvas');
    const ctx = canvas.getContext('2d');

    if (video) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    }

    const detectedAnswers = analyzeBubblesBrightness(ctx, canvas.width, canvas.height, questions.length);

    let score = 0;
    const labels = ['أ', 'ب', 'ج', 'د'];
    let answersSummary = [];

    questions.forEach((q, idx) => {
        const chosen = detectedAnswers[idx];
        if (chosen === q.correct) score++;
        answersSummary.push(`س${idx + 1}:${chosen !== undefined ? labels[chosen] : '-'}`);
    });

    const record = {
        seat: studentData.s,
        name: studentData.n,
        grade: studentData.g,
        section: studentData.c,
        method: 'ماسح ضوئي (كاميرا)',
        score: score,
        total: questions.length,
        percentage: Math.round((score / questions.length) * 100),
        rawAnswers: detectedAnswers,
        details: answersSummary.join(' | ')
    };

    results.push(record);
    localStorage.setItem('exam_results', JSON.stringify(results));
    alert(`تم مسح ورقة الطالب (${studentData.n}) بنجاح!\nالعلامة: ${score} من ${questions.length}`);
    switchTab('results');
}

function analyzeBubblesBrightness(ctx, width, height, qCount) {
    const answers = {};
    const startY = Math.floor(height * 0.35);
    const rowHeight = Math.floor((height * 0.55) / Math.max(qCount, 1));
    const colPositions = [0.65, 0.55, 0.45, 0.35];

    for (let q = 0; q < qCount; q++) {
        let darkestVal = 255;
        let selectedOpt = undefined;
        const y = startY + (q * rowHeight);

        colPositions.forEach((xRatio, optIdx) => {
            const x = Math.floor(width * xRatio);
            const pixelData = ctx.getImageData(x, y, 10, 10).data;
            let brightnessSum = 0;
            for (let i = 0; i < pixelData.length; i += 4) {
                brightnessSum += (pixelData[i] + pixelData[i + 1] + pixelData[i + 2]) / 3;
            }
            const avgBrightness = brightnessSum / (pixelData.length / 4);
            if (avgBrightness < 110 && avgBrightness < darkestVal) {
                darkestVal = avgBrightness;
                selectedOpt = optIdx;
            }
        });
        answers[q] = selectedOpt;
    }
    return answers;
}
