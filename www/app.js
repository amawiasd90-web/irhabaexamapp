let questions = JSON.parse(localStorage.getItem('exam_questions')) || [];
let results = JSON.parse(localStorage.getItem('exam_results')) || [];
let currentQIndex = 0;
let studentAnswers = {};
let timerInterval;

function updateHeader() {
    document.getElementById('hdr-subject').innerText = document.getElementById('inp-subject').value || '---';
    document.getElementById('hdr-duration').innerText = document.getElementById('inp-duration').value || '---';
    document.getElementById('hdr-grade').innerText = document.getElementById('inp-grade').value || '---';
    document.getElementById('hdr-section').innerText = document.getElementById('inp-section').value || '---';
    document.getElementById('hdr-teacher').innerText = document.getElementById('inp-teacher').value || '---';
}

function switchTab(tabId, btnEl) {
    document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.main-nav button').forEach(el => el.classList.remove('active'));
    document.getElementById('tab-' + tabId).classList.add('active');
    if (btnEl) btnEl.classList.add('active');
    if (tabId === 'results') renderResultsAndStats();
}

function addQuestion() {
    const text = document.getElementById('q-text').value.trim();
    const opts = [
        document.getElementById('opt-a').value.trim(),
        document.getElementById('opt-b').value.trim(),
        document.getElementById('opt-c').value.trim(),
        document.getElementById('opt-d').value.trim()
    ];
    const correct = parseInt(document.getElementById('q-correct').value);

    if (!text || opts.some(o => !o)) return alert('يرجى تعبئة السؤال وجميع الخيارات الأربعة.');

    questions.push({ text, opts, correct });
    localStorage.setItem('exam_questions', JSON.stringify(questions));
    renderTeacherQuestions();
    document.getElementById('q-text').value = '';
    ['opt-a', 'opt-b', 'opt-c', 'opt-d'].forEach(id => document.getElementById(id).value = '');
}

function renderTeacherQuestions() {
    const container = document.getElementById('teacher-questions-list');
    container.innerHTML = questions.map((q, i) => `
        <div class="q-preview">
            <strong>س${i + 1}: ${q.text}</strong>
            <span> (الإجابة الصحيحة: ${['أ', 'ب', 'ج', 'د'][q.correct]})</span>
            <button onclick="deleteQuestion(${i})">حذف</button>
        </div>
    `).join('');
}

function deleteQuestion(index) {
    questions.splice(index, 1);
    localStorage.setItem('exam_questions', JSON.stringify(questions));
    renderTeacherQuestions();
}

function startExam() {
    const name = document.getElementById('stu-name').value.trim();
    const seat = document.getElementById('stu-seat').value.trim();
    const duration = parseInt(document.getElementById('inp-duration').value) || 30;

    if (!name || !seat) return alert('يرجى إدخال اسم الطالب ورقم الجلوس.');
    if (questions.length === 0) return alert('لم يقم المعلم بإضافة أسئلة بعد.');

    studentAnswers = {};
    currentQIndex = 0;
    document.getElementById('student-login-box').style.display = 'none';
    document.getElementById('exam-workspace').style.display = 'block';

    renderNavigator();
    showQuestion(0);
    startTimer(duration * 60);
}

function renderNavigator() {
    const nav = document.getElementById('questions-navigator');
    nav.innerHTML = questions.map((_, i) => `
        <button class="q-nav-btn ${studentAnswers[i] !== undefined ? 'answered' : ''} ${i === currentQIndex ? 'current' : ''}" 
                onclick="showQuestion(${i})">${i + 1}</button>
    `).join('');
}

function showQuestion(index) {
    currentQIndex = index;
    const q = questions[index];
    const labels = ['أ', 'ب', 'ج', 'د'];
    document.getElementById('current-question-card').innerHTML = `
        <h3>السؤال ${index + 1} من ${questions.length}</h3>
        <p class="q-body">${q.text}</p>
        <div class="options-list">
            ${q.opts.map((opt, idx) => `
                <label class="option-item ${studentAnswers[index] === idx ? 'selected' : ''}">
                    <input type="radio" name="q_opt" value="${idx}" 
                           ${studentAnswers[index] === idx ? 'checked' : ''} 
                           onchange="selectAnswer(${index}, ${idx})">
                    <strong>(${labels[idx]})</strong> ${opt}
                </label>
            `).join('')}
        </div>
    `;
    renderNavigator();
}

function selectAnswer(qIdx, optIdx) {
    studentAnswers[qIdx] = optIdx;
    showQuestion(qIdx);
}

function nextQuestion() { if (currentQIndex < questions.length - 1) showQuestion(currentQIndex + 1); }
function prevQuestion() { if (currentQIndex > 0) showQuestion(currentQIndex - 1); }

function startTimer(seconds) {
    clearInterval(timerInterval);
    let remaining = seconds;
    timerInterval = setInterval(() => {
        const mins = Math.floor(remaining / 60);
        const secs = remaining % 60;
        document.getElementById('timer-display').innerText = 
            `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
        if (remaining <= 0) {
            clearInterval(timerInterval);
            alert('انتهى زمن الاختبار! سيتم تسليم إجاباتك تلقائياً.');
            submitExam(true);
        }
        remaining--;
    }, 1000);
}

function submitExam(auto = false) {
    if (!auto && !confirm('هل أنت متأكد من تسليم الإجابة النهائية؟')) return;
    clearInterval(timerInterval);

    let score = 0;
    const labels = ['أ', 'ب', 'ج', 'د'];
    let answersSummary = [];

    questions.forEach((q, idx) => {
        const chosen = studentAnswers[idx];
        if (chosen === q.correct) score++;
        answersSummary.push(`س${idx + 1}:${chosen !== undefined ? labels[chosen] : '-'}`);
    });

    const record = {
        seat: document.getElementById('stu-seat').value.trim(),
        name: document.getElementById('stu-name').value.trim(),
        grade: document.getElementById('inp-grade').value,
        section: document.getElementById('inp-section').value,
        method: 'إلكتروني',
        score: score,
        total: questions.length,
        percentage: Math.round((score / questions.length) * 100),
        rawAnswers: { ...studentAnswers },
        details: answersSummary.join(' | ')
    };

    results.push(record);
    localStorage.setItem('exam_results', JSON.stringify(results));
    alert(`تم تسليم الاختبار بنجاح! علامتك: ${score} من ${questions.length}`);

    document.getElementById('exam-workspace').style.display = 'none';
    document.getElementById('student-login-box').style.display = 'block';
    document.getElementById('stu-name').value = '';
    document.getElementById('stu-seat').value = '';
}

function renderResultsAndStats() {
    const tbody = document.querySelector('#results-table tbody');
    tbody.innerHTML = results.map(r => `
        <tr>
            <td>${r.seat}</td>
            <td>${r.name}</td>
            <td>${r.method}</td>
            <td>${r.score} / ${r.total}</td>
            <td>${r.percentage}%</td>
            <td>${r.details}</td>
        </tr>
    `).join('');

    if (results.length === 0) return;

    const percentages = results.map(r => r.percentage);
    const avg = percentages.reduce((a, b) => a + b, 0) / results.length;
    const max = Math.max(...results.map(r => r.score));
    const min = Math.min(...results.map(r => r.score));
    const passed = results.filter(r => r.percentage >= 50).length;
    const variance = percentages.reduce((sum, val) => sum + Math.pow(val - avg, 2), 0) / results.length;
    const sd = Math.sqrt(variance);

    document.getElementById('stat-count').innerText = results.length;
    document.getElementById('stat-avg').innerText = avg.toFixed(1) + '%';
    document.getElementById('stat-max').innerText = `${max} / ${questions.length}`;
    document.getElementById('stat-min').innerText = `${min} / ${questions.length}`;
    document.getElementById('stat-pass').innerText = Math.round((passed / results.length) * 100) + '%';
    document.getElementById('stat-sd').innerText = sd.toFixed(2);

    const itemBody = document.querySelector('#item-analysis-table tbody');
    itemBody.innerHTML = questions.map((q, qIdx) => {
        const correctCount = results.filter(r => r.rawAnswers && r.rawAnswers[qIdx] === q.correct).length;
        const difficulty = Math.round((correctCount / results.length) * 100);
        let level = difficulty >= 80 ? 'سهل' : (difficulty >= 40 ? 'متوسط' : 'صعب');
        return `
            <tr>
                <td>${qIdx + 1}</td>
                <td>${q.text}</td>
                <td>${difficulty}%</td>
                <td>${level}</td>
            </tr>
        `;
    }).join('');
}

function exportToExcel() {
    if (results.length === 0) return alert('لا توجد نتائج لتصديرها.');
    const excelData = results.map(r => ({
        'رقم الجلوس': r.seat,
        'اسم الطالب': r.name,
        'الصف': r.grade,
        'الشعبة': r.section,
        'طريقة التقديم': r.method,
        'العلامة المستحقة': r.score,
        'العلامة العظمى': r.total,
        'النسبة المئوية (%)': r.percentage,
        'تفاصيل الإجابات': r.details
    }));

    const ws = XLSX.utils.json_to_sheet(excelData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'نتائج الاختبار');
    const subject = document.getElementById('inp-subject').value || 'الاختبار';
    XLSX.writeFile(wb, `نتائج_${subject}_مدرسة_ارحابا.xlsx`);
}

renderTeacherQuestions();
