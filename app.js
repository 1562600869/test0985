const MeditationApp = {
    VALID_MOODS: ['很好', '不错', '一般', '分神', '很差'],
    
    timerCanvas: null,
    timerCtx: null,
    chartCanvas: null,
    chartCtx: null,
    
    isRunning: false,
    isPaused: false,
    selectedDuration: 15,
    remainingTime: 0,
    timerInterval: null,
    animationFrame: null,
    
    breathStartTime: 0,
    pauseOffset: 0,
    breathCycle: {
        inhale: 4000,
        hold: 2000,
        exhale: 6000
    },
    totalBreathCycle: 12000,
    
    calmRating: 0,
    focusRating: 0,
    
    records: [],
    
    init() {
        this.timerCanvas = document.getElementById('timerCanvas');
        this.timerCtx = this.timerCanvas.getContext('2d');
        this.chartCanvas = document.getElementById('chartCanvas');
        this.chartCtx = this.chartCanvas.getContext('2d');
        
        this.loadRecords();
        this.bindEvents();
        this.drawIdleCircle();
        this.updateTimeDisplay();
        this.drawChart();
        this.checkStreak();
    },
    
    bindEvents() {
        document.querySelectorAll('.duration-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                if (this.isRunning) return;
                document.querySelectorAll('.duration-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.selectedDuration = parseInt(e.target.dataset.minutes);
                this.remainingTime = this.selectedDuration * 60;
                this.updateTimeDisplay();
            });
        });
        
        document.getElementById('startBtn').addEventListener('click', () => this.startTimer());
        document.getElementById('pauseBtn').addEventListener('click', () => this.togglePause());
        document.getElementById('stopBtn').addEventListener('click', () => this.stopTimer());
        
        document.querySelectorAll('#calmRating .star').forEach(star => {
            star.addEventListener('click', (e) => {
                this.calmRating = parseInt(e.target.dataset.value);
                document.querySelectorAll('#calmRating .star').forEach(s => s.classList.remove('selected'));
                for (let i = 1; i <= this.calmRating; i++) {
                    document.querySelector(`#calmRating .star[data-value="${i}"]`).classList.add('selected');
                }
            });
        });
        
        document.querySelectorAll('#focusRating .star').forEach(star => {
            star.addEventListener('click', (e) => {
                this.focusRating = parseInt(e.target.dataset.value);
                document.querySelectorAll('#focusRating .star').forEach(s => s.classList.remove('selected'));
                for (let i = 1; i <= this.focusRating; i++) {
                    document.querySelector(`#focusRating .star[data-value="${i}"]`).classList.add('selected');
                }
            });
        });
        
        document.getElementById('saveBtn').addEventListener('click', () => this.saveRecord());
        document.getElementById('skipBtn').addEventListener('click', () => this.closeModal());
    },
    
    startTimer() {
        if (this.isRunning) return;
        
        this.isRunning = true;
        this.isPaused = false;
        this.remainingTime = this.selectedDuration * 60;
        this.breathStartTime = Date.now();
        this.pauseOffset = 0;
        
        document.getElementById('startBtn').style.display = 'none';
        document.getElementById('pauseBtn').style.display = 'inline-block';
        document.getElementById('stopBtn').style.display = 'inline-block';
        document.getElementById('pauseBtn').textContent = '暂停';
        
        this.timerInterval = setInterval(() => this.tick(), 1000);
        this.startBreathAnimation();
    },
    
    togglePause() {
        if (!this.isRunning) return;
        
        this.isPaused = !this.isPaused;
        document.getElementById('pauseBtn').textContent = this.isPaused ? '继续' : '暂停';
        
        if (this.isPaused) {
            this.pauseOffset = Date.now() - this.breathStartTime;
        } else {
            this.breathStartTime = Date.now() - this.pauseOffset;
        }
    },
    
    stopTimer() {
        this.finishMeditation();
    },
    
    tick() {
        if (this.isPaused) return;
        
        this.remainingTime--;
        this.updateTimeDisplay();
        
        if (this.remainingTime <= 0) {
            this.finishMeditation();
        }
    },
    
    finishMeditation() {
        this.isRunning = false;
        this.isPaused = false;
        clearInterval(this.timerInterval);
        cancelAnimationFrame(this.animationFrame);
        
        document.getElementById('startBtn').style.display = 'inline-block';
        document.getElementById('pauseBtn').style.display = 'none';
        document.getElementById('stopBtn').style.display = 'none';
        
        this.drawIdleCircle();
        this.showModal();
    },
    
    updateTimeDisplay() {
        const minutes = Math.floor(this.remainingTime / 60);
        const seconds = this.remainingTime % 60;
        document.getElementById('timeDisplay').textContent = 
            `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    },
    
    getBreathElapsed() {
        if (this.isPaused) {
            return this.pauseOffset;
        }
        return Date.now() - this.breathStartTime;
    },
    
    getBreathPhaseInfo() {
        const elapsed = this.getBreathElapsed();
        const cycleTime = elapsed % this.totalBreathCycle;
        
        let phase, phaseProgress;
        
        if (cycleTime < this.breathCycle.inhale) {
            phase = 'inhale';
            phaseProgress = cycleTime / this.breathCycle.inhale;
        } else if (cycleTime < this.breathCycle.inhale + this.breathCycle.hold) {
            phase = 'hold';
            phaseProgress = (cycleTime - this.breathCycle.inhale) / this.breathCycle.hold;
        } else {
            phase = 'exhale';
            phaseProgress = (cycleTime - this.breathCycle.inhale - this.breathCycle.hold) / this.breathCycle.exhale;
        }
        
        return { phase, phaseProgress };
    },
    
    startBreathAnimation() {
        const animate = () => {
            if (!this.isRunning) return;
            
            this.updateBreathText();
            this.drawBreathCircle();
            this.animationFrame = requestAnimationFrame(animate);
        };
        
        this.animationFrame = requestAnimationFrame(animate);
    },
    
    updateBreathText() {
        const breathText = document.getElementById('breathText');
        const { phase } = this.getBreathPhaseInfo();
        
        if (phase === 'inhale') {
            breathText.textContent = '吸气...';
        } else if (phase === 'hold') {
            breathText.textContent = '保持...';
        } else {
            breathText.textContent = '呼气...';
        }
    },
    
    drawIdleCircle() {
        const ctx = this.timerCtx;
        const centerX = this.timerCanvas.width / 2;
        const centerY = this.timerCanvas.height / 2;
        
        ctx.clearRect(0, 0, this.timerCanvas.width, this.timerCanvas.height);
        
        ctx.beginPath();
        ctx.arc(centerX, centerY, 140, 0, Math.PI * 2);
        ctx.strokeStyle = '#e0e0e0';
        ctx.lineWidth = 20;
        ctx.stroke();
        
        document.getElementById('breathText').textContent = '准备开始';
    },
    
    drawBreathCircle() {
        const ctx = this.timerCtx;
        const centerX = this.timerCanvas.width / 2;
        const centerY = this.timerCanvas.height / 2;
        const baseRadius = 100;
        const maxRadius = 150;
        let currentRadius;
        
        const { phase, phaseProgress } = this.getBreathPhaseInfo();
        
        ctx.clearRect(0, 0, this.timerCanvas.width, this.timerCanvas.height);
        
        if (phase === 'inhale') {
            currentRadius = baseRadius + (maxRadius - baseRadius) * this.easeInOutSine(phaseProgress);
            const gradient = ctx.createRadialGradient(centerX, centerY, currentRadius - 20, centerX, centerY, currentRadius);
            gradient.addColorStop(0, '#667eea');
            gradient.addColorStop(1, '#764ba2');
            ctx.beginPath();
            ctx.arc(centerX, centerY, currentRadius, 0, Math.PI * 2);
            ctx.strokeStyle = gradient;
            ctx.lineWidth = 20;
            ctx.stroke();
        } else if (phase === 'hold') {
            currentRadius = maxRadius;
            const gradient = ctx.createRadialGradient(centerX, centerY, currentRadius - 20, centerX, centerY, currentRadius);
            gradient.addColorStop(0, '#a8edea');
            gradient.addColorStop(1, '#fed6e3');
            ctx.beginPath();
            ctx.arc(centerX, centerY, currentRadius, 0, Math.PI * 2);
            ctx.strokeStyle = gradient;
            ctx.lineWidth = 20;
            ctx.stroke();
        } else {
            currentRadius = maxRadius - (maxRadius - baseRadius) * this.easeInOutSine(phaseProgress);
            const gradient = ctx.createRadialGradient(centerX, centerY, currentRadius - 20, centerX, centerY, currentRadius);
            gradient.addColorStop(0, '#764ba2');
            gradient.addColorStop(1, '#667eea');
            ctx.beginPath();
            ctx.arc(centerX, centerY, currentRadius, 0, Math.PI * 2);
            ctx.strokeStyle = gradient;
            ctx.lineWidth = 20;
            ctx.stroke();
        }
        
        ctx.beginPath();
        ctx.arc(centerX, centerY, 160, 0, Math.PI * 2);
        ctx.strokeStyle = '#f0f0f0';
        ctx.lineWidth = 5;
        ctx.stroke();
    },
    
    easeInOutSine(t) {
        return -(Math.cos(Math.PI * t) - 1) / 2;
    },
    
    showModal() {
        this.calmRating = 0;
        this.focusRating = 0;
        document.querySelectorAll('.rating .star').forEach(s => s.classList.remove('selected'));
        document.getElementById('notesInput').value = '';
        document.getElementById('moodSelect').value = '很好';
        document.getElementById('modal').classList.add('show');
    },
    
    closeModal() {
        document.getElementById('modal').classList.remove('show');
    },
    
    getDateString(daysOffset = 0) {
        const date = new Date();
        date.setDate(date.getDate() + daysOffset);
        return date.toISOString().split('T')[0];
    },
    
    saveRecord() {
        if (this.calmRating === 0 || this.focusRating === 0) {
            alert('请选择平静感和专注度评分');
            return;
        }
        
        const mood = document.getElementById('moodSelect').value;
        if (!this.VALID_MOODS.includes(mood)) {
            alert('请选择有效的状态');
            return;
        }
        
        const record = {
            id: Date.now(),
            date: this.getDateString(),
            timestamp: Date.now(),
            duration: this.selectedDuration,
            calm: this.calmRating,
            focus: this.focusRating,
            mood: mood,
            notes: document.getElementById('notesInput').value
        };
        
        this.records.push(record);
        this.saveRecords();
        this.drawChart();
        this.checkStreak();
        this.closeModal();
    },
    
    loadRecords() {
        const saved = localStorage.getItem('meditationRecords');
        if (saved) {
            this.records = JSON.parse(saved);
        }
    },
    
    saveRecords() {
        localStorage.setItem('meditationRecords', JSON.stringify(this.records));
    },
    
    drawChart() {
        const ctx = this.chartCtx;
        const width = this.chartCanvas.width;
        const height = this.chartCanvas.height;
        const padding = { top: 30, right: 30, bottom: 50, left: 50 };
        const chartWidth = width - padding.left - padding.right;
        const chartHeight = height - padding.top - padding.bottom;
        
        ctx.clearRect(0, 0, width, height);
        
        const recentRecords = this.records.slice(-14);
        
        if (recentRecords.length === 0) {
            ctx.fillStyle = '#999';
            ctx.font = '16px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('暂无记录，开始你的第一次冥想吧！', width / 2, height / 2);
            return;
        }
        
        ctx.strokeStyle = '#f0f0f0';
        ctx.lineWidth = 1;
        for (let i = 0; i <= 5; i++) {
            const y = padding.top + (chartHeight / 5) * i;
            ctx.beginPath();
            ctx.moveTo(padding.left, y);
            ctx.lineTo(width - padding.right, y);
            ctx.stroke();
            
            ctx.fillStyle = '#999';
            ctx.font = '12px sans-serif';
            ctx.textAlign = 'right';
            ctx.fillText((5 - i).toString(), padding.left - 10, y + 4);
        }
        
        const pointSpacing = chartWidth / Math.max(recentRecords.length - 1, 1);
        
        ctx.beginPath();
        ctx.strokeStyle = '#667eea';
        ctx.lineWidth = 3;
        recentRecords.forEach((record, index) => {
            const x = padding.left + (index * pointSpacing);
            const y = padding.top + chartHeight - ((record.calm / 5) * chartHeight);
            
            if (index === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        });
        ctx.stroke();
        
        recentRecords.forEach((record, index) => {
            const x = padding.left + (index * pointSpacing);
            const y = padding.top + chartHeight - ((record.calm / 5) * chartHeight);
            
            ctx.beginPath();
            ctx.arc(x, y, 6, 0, Math.PI * 2);
            ctx.fillStyle = '#667eea';
            ctx.fill();
            ctx.strokeStyle = 'white';
            ctx.lineWidth = 2;
            ctx.stroke();
        });
        
        ctx.beginPath();
        ctx.strokeStyle = '#764ba2';
        ctx.lineWidth = 3;
        recentRecords.forEach((record, index) => {
            const x = padding.left + (index * pointSpacing);
            const y = padding.top + chartHeight - ((record.focus / 5) * chartHeight);
            
            if (index === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        });
        ctx.stroke();
        
        recentRecords.forEach((record, index) => {
            const x = padding.left + (index * pointSpacing);
            const y = padding.top + chartHeight - ((record.focus / 5) * chartHeight);
            
            ctx.beginPath();
            ctx.arc(x, y, 6, 0, Math.PI * 2);
            ctx.fillStyle = '#764ba2';
            ctx.fill();
            ctx.strokeStyle = 'white';
            ctx.lineWidth = 2;
            ctx.stroke();
        });
        
        recentRecords.forEach((record, index) => {
            const x = padding.left + (index * pointSpacing);
            const date = new Date(record.date);
            const dateStr = `${date.getMonth() + 1}/${date.getDate()}`;
            
            ctx.fillStyle = '#999';
            ctx.font = '11px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(dateStr, x, height - padding.bottom + 20);
        });
        
        ctx.fillStyle = '#667eea';
        ctx.fillRect(width - padding.right - 100, 10, 15, 15);
        ctx.fillStyle = '#333';
        ctx.font = '12px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('平静感', width - padding.right - 80, 22);
        
        ctx.fillStyle = '#764ba2';
        ctx.fillRect(width - padding.right - 100, 30, 15, 15);
        ctx.fillStyle = '#333';
        ctx.fillText('专注度', width - padding.right - 80, 42);
    },
    
    checkStreak() {
        if (this.records.length < 7) {
            document.getElementById('streak-badge').style.display = 'none';
            return;
        }
        
        const uniqueDates = [...new Set(this.records.map(r => r.date))].sort().reverse();
        
        if (uniqueDates.length < 7) {
            document.getElementById('streak-badge').style.display = 'none';
            return;
        }
        
        let streak = 0;
        
        for (let i = 0; i < uniqueDates.length; i++) {
            const checkDateStr = this.getDateString(-i);
            
            if (uniqueDates.includes(checkDateStr)) {
                streak++;
            } else {
                break;
            }
        }
        
        if (streak >= 7) {
            document.getElementById('streak-badge').style.display = 'block';
        } else {
            document.getElementById('streak-badge').style.display = 'none';
        }
    }
};

document.addEventListener('DOMContentLoaded', () => {
    MeditationApp.init();
});
