document.addEventListener('DOMContentLoaded', () => {
    const dropzone = document.getElementById('dropzone');
    const fileInput = document.getElementById('audio-file');
    const fileNameDisplay = document.getElementById('file-name');
    const form = document.getElementById('transcribe-form');
    const submitBtn = document.getElementById('submit-btn');
    const resultSection = document.getElementById('result-section');
    const resultContent = document.getElementById('result-content');
    const copyBtn = document.getElementById('copy-btn');
    const processingCard = document.getElementById('processing-card');
    const processingLabel = document.getElementById('processing-label');
    const errorToast = document.getElementById('error-toast');

    const API_URL = 'https://achyut44-interview-transcriber.hf.space/transcribe';

    let selectedFile = null;

    // --- Drag and Drop Logic ---
    dropzone.addEventListener('click', () => fileInput.click());

    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        dropzone.addEventListener(eventName, e => { e.preventDefault(); e.stopPropagation(); });
    });

    ['dragenter', 'dragover'].forEach(e => dropzone.addEventListener(e, () => dropzone.classList.add('dragover')));
    ['dragleave', 'drop'].forEach(e => dropzone.addEventListener(e, () => dropzone.classList.remove('dragover')));

    dropzone.addEventListener('drop', (e) => handleFiles(e.dataTransfer.files));
    fileInput.addEventListener('change', function () { handleFiles(this.files); });

    function handleFiles(files) {
        if (!files || files.length === 0) return;

        const file = files[0];
        const isAudio = file.type.startsWith('audio/');
        const isVideo = file.type.startsWith('video/');

        if (!isAudio && !isVideo) {
            showError('Please select a valid audio or video file.');
            fileNameDisplay.innerHTML = '';
            selectedFile = null;
            return;
        }

        selectedFile = file;
        const badgeType = isVideo ? 'video' : 'audio';
        const badgeLabel = isVideo ? '🎬 Video' : '🎵 Audio';
        fileNameDisplay.innerHTML = `<span class="file-badge ${badgeType}">${badgeLabel}</span>${file.name}`;
    }

    // --- Form Submission ---
    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        if (!selectedFile) {
            showError('Please select an audio or video file first.');
            return;
        }

        // Loading state
        submitBtn.classList.add('loading');
        submitBtn.disabled = true;
        resultSection.hidden = true;
        resultContent.textContent = '';
        processingLabel.textContent = selectedFile.type.startsWith('video/')
            ? 'Transcribing video…'
            : 'Transcribing audio…';
        processingCard.hidden = false;
        processingCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

        try {
            const formData = new FormData();
            formData.append('file', selectedFile, selectedFile.name);
            const lang = document.getElementById('language').value;
            if (lang) formData.append('language', lang);

            const response = await fetch(API_URL, {
                method: 'POST',
                body: formData,
                headers: { 'Accept': 'application/json' }
            });

            if (!response.ok) {
                let errorMsg = `Server error: ${response.status}`;
                try {
                    const errData = await response.json();
                    if (errData.detail) {
                        errorMsg = typeof errData.detail === 'string'
                            ? errData.detail
                            : JSON.stringify(errData.detail);
                    }
                } catch (_) {}
                throw new Error(errorMsg);
            }

            const data = await response.json();
            const transcribedText = data.text || data.transcription || JSON.stringify(data, null, 2);

            resultContent.textContent = transcribedText;
            resultSection.hidden = false;
            resultSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

        } catch (error) {
            console.error('Transcription error:', error);
            showError(error.message || 'Failed to transcribe. Please try again.');
        } finally {
            submitBtn.classList.remove('loading');
            submitBtn.disabled = false;
            processingCard.hidden = true;
        }
    });

    // --- Copy to Clipboard ---
    copyBtn.addEventListener('click', () => {
        const textToCopy = resultContent.textContent;
        if (!textToCopy) return;

        navigator.clipboard.writeText(textToCopy).then(() => {
            const originalHTML = copyBtn.innerHTML;
            copyBtn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--success)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>`;
            setTimeout(() => { copyBtn.innerHTML = originalHTML; }, 2000);
        }).catch(() => showError('Failed to copy to clipboard.'));
    });

    // --- Toast ---
    let toastTimeout;
    function showError(message) {
        errorToast.textContent = message;
        errorToast.classList.add('show');
        clearTimeout(toastTimeout);
        toastTimeout = setTimeout(() => errorToast.classList.remove('show'), 3500);
    }
});
