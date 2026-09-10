/**
 * Exporter Manager
 * Handles exporting the grid to an image or printing (Mobile & Desktop compatible)
 */
class ExporterManager {
    constructor(captureAreaId) {
        this.captureArea = document.getElementById(captureAreaId);
        this.initModalEvents();
    }

    initModalEvents() {
        const closeBtn = document.getElementById('btn-export-close');
        const modal = document.getElementById('modal-export-preview');
        if (closeBtn && modal) {
            closeBtn.addEventListener('click', () => {
                modal.classList.remove('show');
            });
        }
    }

    async exportToImage() {
        if (!window.html2canvas) {
            alert("Thư viện html2canvas chưa được tải. Vui lòng thử lại sau.");
            return;
        }

        if (!this.captureArea) {
            alert("Không tìm thấy khu vực sơ đồ lớp để xuất ảnh.");
            return;
        }

        const exportBtns = [
            document.getElementById('btn-export-img'),
            document.getElementById('btn-mobile-export-fab')
        ].filter(Boolean);

        const originalContents = exportBtns.map(b => b.innerHTML);
        exportBtns.forEach(b => {
            b.disabled = true;
            b.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>' + (b.id === 'btn-export-img' ? ' Đang xuất...' : '');
        });

        const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || (window.innerWidth <= 768);

        try {
            const chartTitleEl = document.getElementById('chart-main-title');
            const chartTitle = chartTitleEl ? chartTitleEl.innerText.trim() : 'So_Do_Lop';
            const safeName = chartTitle.replace(/[^a-zA-Z0-9\u00C0-\u024F\u1EA0-\u1EF9]/g, '_').substring(0, 50) || 'SoDoLop';
            const filename = `${safeName}.png`;

            // Calculate width and height to ensure all columns are captured without cutoff
            const fullWidth = Math.max(this.captureArea.scrollWidth, this.captureArea.offsetWidth, 860);
            const fullHeight = Math.max(this.captureArea.scrollHeight, this.captureArea.offsetHeight, 600);

            // Capture with html2canvas with full dimensions and cloned isolation
            const canvas = await html2canvas(this.captureArea, {
                scale: isMobile ? 2.0 : 2.5, // 2.0 on mobile to prevent GPU/Canvas memory limit crash
                backgroundColor: '#ffffff',
                useCORS: true,
                logging: false,
                scrollX: 0,
                scrollY: 0,
                x: 0,
                y: 0,
                width: fullWidth,
                height: fullHeight,
                windowWidth: fullWidth,
                windowHeight: fullHeight,
                onclone: (clonedDoc) => {
                    const clonedTarget = clonedDoc.getElementById('capture-area');
                    if (clonedTarget) {
                        clonedTarget.classList.add('is-exporting');
                        clonedTarget.style.position = 'relative';
                        clonedTarget.style.overflow = 'visible';
                        clonedTarget.style.height = 'auto';
                        clonedTarget.style.minHeight = `${fullHeight}px`;
                        clonedTarget.style.width = `${fullWidth}px`;
                        clonedTarget.style.minWidth = `${fullWidth}px`;
                        clonedTarget.style.margin = '0 auto';

                        // Remove edit/delete/lock action buttons from clone
                        clonedTarget.querySelectorAll('.btn-remove-seat, .btn-lock-seat').forEach(el => el.remove());

                        // Reset clone body and ancestor containers to full width
                        clonedDoc.body.style.width = `${fullWidth}px`;
                        clonedDoc.body.style.minWidth = `${fullWidth}px`;
                        clonedDoc.body.style.overflow = 'visible';

                        let parent = clonedTarget.parentElement;
                        while (parent && parent !== clonedDoc.body) {
                            parent.style.overflow = 'visible';
                            parent.style.width = `${fullWidth}px`;
                            parent.style.minWidth = `${fullWidth}px`;
                            parent.style.height = 'auto';
                            parent = parent.parentElement;
                        }

                        // Ensure front-room is explicitly displayed in clone
                        const frontRoom = clonedTarget.querySelector('.front-room');
                        if (frontRoom) {
                            frontRoom.style.display = 'flex';
                            frontRoom.style.visibility = 'visible';
                            frontRoom.style.opacity = '1';
                        }
                    }
                }
            });

            // Convert to Blob for robust download & share across desktop and mobile
            canvas.toBlob((blob) => {
                if (!blob) {
                    const dataUrl = canvas.toDataURL("image/png");
                    this.showExportResult(dataUrl, null, filename, chartTitle, isMobile);
                    return;
                }
                const blobUrl = URL.createObjectURL(blob);
                this.showExportResult(blobUrl, blob, filename, chartTitle, isMobile);
            }, 'image/png');

        } catch (error) {
            console.error("Lỗi khi xuất ảnh:", error);
            alert("Đã xảy ra lỗi khi xuất ảnh: " + (error.message || error));
        } finally {
            exportBtns.forEach((b, idx) => {
                b.disabled = false;
                b.innerHTML = originalContents[idx];
            });
        }
    }

    showExportResult(imageUrl, blob, filename, title, isMobile) {
        const modal = document.getElementById('modal-export-preview');
        const previewImg = document.getElementById('export-preview-img');
        const downloadBtn = document.getElementById('btn-export-download');
        const shareBtn = document.getElementById('btn-export-share');
        const mobileHint = document.getElementById('export-mobile-hint');

        if (previewImg) previewImg.src = imageUrl;
        if (downloadBtn) {
            downloadBtn.href = imageUrl;
            downloadBtn.download = filename;
        }

        // Web Share API (native share on mobile iOS/Android)
        if (shareBtn) {
            if (navigator.canShare && blob) {
                const file = new File([blob], filename, { type: 'image/png' });
                if (navigator.canShare({ files: [file] })) {
                    shareBtn.style.display = 'inline-flex';
                    shareBtn.onclick = async () => {
                        try {
                            await navigator.share({
                                files: [file],
                                title: title,
                                text: `Sơ đồ lớp học: ${title}`
                            });
                        } catch (err) {
                            if (err.name !== 'AbortError') {
                                console.warn('Share error:', err);
                            }
                        }
                    };
                } else {
                    shareBtn.style.display = 'none';
                }
            } else {
                shareBtn.style.display = 'none';
            }
        }

        if (mobileHint) {
            mobileHint.style.display = isMobile ? 'block' : 'none';
        }

        if (modal) {
            modal.classList.add('show');
        }

        // On desktop, trigger auto download as well
        if (!isMobile) {
            const a = document.createElement('a');
            a.href = imageUrl;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
        }
    }

    print() {
        this.captureArea.classList.add('is-exporting');
        window.print();
        setTimeout(() => {
            this.captureArea.classList.remove('is-exporting');
        }, 500);
    }
}
