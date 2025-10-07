const video = document.getElementById('video');
const canvas = document.getElementById('canvas');
const startBtn = document.getElementById('startBtn');
const stopBtn = document.getElementById('stopBtn');
const peopleCount = document.getElementById('peopleCount');
const confidence = document.getElementById('confidence');
const monitoringTime = document.getElementById('monitoringTime');
const violations = document.getElementById('violations');
const statusIndicator = document.getElementById('statusIndicator');
const alertLog = document.getElementById('alertLog');


let model = null;
let isMonitoring = false;
let monitoringInterval = null;
let startTime = null;
let violationCount = 0;
let alertHistory = [];
let examStopped = false;


async function initModel() {
    try {
        statusIndicator.textContent = "Loading...";
        statusIndicator.className = "status-indicator status-warning";
        
        model = await cocoSsd.load();
        
        statusIndicator.textContent = "loaded successfully";
        statusIndicator.className = "status-indicator status-ok";
        startBtn.disabled = false;
    } catch (error) {
        console.error("Error loading model:", error);
        statusIndicator.textContent = "Failed to load";
        statusIndicator.className = "status-indicator status-danger";
    }
}

async function startMonitoring() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({
            video: {
                width: { ideal: 1280 },
                height: { ideal: 720 }
            }
        });

        video.srcObject = stream;
        isMonitoring = true;
        examStopped = false;
        startBtn.disabled = true;
        stopBtn.disabled = false;
        
        
        startTime = new Date();
        updateMonitoringTime();
        monitoringInterval = setInterval(updateMonitoringTime, 1000);
        
        detectFrame();
        
        statusIndicator.textContent = "Monitoring active - Exam in progress";
        statusIndicator.className = "status-indicator status-ok";
        
        addAlert("Monitoring started - Exam session began");
    } catch (error) {
        console.error("Error accessing camera:", error);
        statusIndicator.textContent = "Camera access denied";
        statusIndicator.className = "status-indicator status-danger";
        addAlert("ERROR: Camera access denied. Please allow camera permissions.");
    }
}

function stopMonitoring() {
    if (video.srcObject) {
        video.srcObject.getTracks().forEach(track => track.stop());
    }
    
    isMonitoring = false;
    startBtn.disabled = false;
    stopBtn.disabled = true;
    
    if (monitoringInterval) {
        clearInterval(monitoringInterval);
    }
    
    statusIndicator.textContent = "Monitoring stopped";
    statusIndicator.className = "status-indicator status-warning";
    
    addAlert("Monitoring stopped - Exam session ended");
}

function updateMonitoringTime() {
    if (!startTime) return;
    
    const now = new Date();
    const diff = Math.floor((now - startTime) / 1000);
    const minutes = Math.floor(diff / 60);
    const seconds = diff % 60;
    
    monitoringTime.textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

async function detectFrame() {
    if (!isMonitoring || !model) return;
    
    try {
        const predictions = await model.detect(video);
    
        const ctx = canvas.getContext('2d');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        

        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        let personCount = 0;
        let avgConfidence = 0;
        
        predictions.forEach(prediction => {
            if (prediction.class === 'person') {
                personCount++;
                avgConfidence += prediction.score;
                
            
                const [x, y, width, height] = prediction.bbox;
                ctx.strokeStyle = personCount > 1 ? '#ff0000' : '#00ff00';
                ctx.lineWidth = 3;
                ctx.strokeRect(x, y, width, height);
                
            
                ctx.fillStyle = personCount > 1 ? '#ff0000' : '#00ff00';
                ctx.font = '18px Arial';
                ctx.fillText(
                    `Person ${Math.round(prediction.score * 100)}%`, 
                    x, 
                    y > 10 ? y - 5 : 10
                );
            }
        });
        
        peopleCount.textContent = personCount;
        confidence.textContent = personCount > 0 ? 
            `${Math.round((avgConfidence / personCount) * 100)}%` : '0%';
        

        if (personCount > 1) {
            if (!examStopped) {
                examStopped = true;
                stopMonitoring();
                statusIndicator.textContent = "Exam stopped: Multiple people detected";
                statusIndicator.className = "status-indicator status-danger";
                addAlert(`EXAM STOPPED: ${personCount} people detected in exam area`);
            }

            if (!alertHistory.includes('multiple_people')) {
                violationCount++;
                violations.textContent = violationCount;
                alertHistory.push('multiple_people');
            }
        } else if (personCount === 1) {
            statusIndicator.textContent = "Exam integrity maintained";
            statusIndicator.className = "status-indicator status-ok";

            if (alertHistory.includes('multiple_people')) {
                alertHistory = alertHistory.filter(item => item !== 'multiple_people');
                addAlert("Cleared: Only one person detected again");
            }
        } else {
            statusIndicator.textContent = "No person detected";
            statusIndicator.className = "status-indicator status-warning";

            if (!alertHistory.includes('no_person')) {
                addAlert("WARNING: No person detected in exam area");
                alertHistory.push('no_person');
            }
        }
    
        requestAnimationFrame(detectFrame);
    } catch (error) {
        console.error("Detection error:", error);
        requestAnimationFrame(detectFrame);
    }
}

function addAlert(message) {
    const now = new Date();
    const timeString = now.toLocaleTimeString();
    
    const alertItem = document.createElement('div');
    alertItem.className = 'alert-item';
    alertItem.innerHTML = `<span class="alert-time">[${timeString}]</span> ${message}`;
    
    alertLog.appendChild(alertItem);
    alertLog.scrollTop = alertLog.scrollHeight;
    
    if (alertLog.children.length > 10) {
        alertLog.removeChild(alertLog.firstChild);
    }
}

startBtn.addEventListener('click', startMonitoring);
stopBtn.addEventListener('click', stopMonitoring);

window.addEventListener('load', () => {
    initModel();
    stopBtn.disabled = true;
});
