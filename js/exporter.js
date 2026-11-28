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

            // Chuẩn hóa kích thước xuất ảnh (cả Mobile và Desktop đều dùng chuẩn rộng 1120px)
            // để đảm bảo hiển thị trọn vẹn toàn bộ 4 dãy, bảng đen và bàn giáo viên sắc nét, không bị xén
            const exportTargetWidth = 1120;

            // Capture with html2canvas with isolated clone and auto-calculated height
            const canvas = await html2canvas(this.captureArea, {
                scale: isMobile ? 2.0 : 2.5, // 2.0 trên mobile để bảo đảm hiệu năng bộ nhớ GPU
                backgroundColor: '#ffffff',
                useCORS: true,
                logging: false,
                scrollX: 0,
                scrollY: 0,
                windowWidth: 1200, // Đặt viewport ảo 1200px để iframe luôn áp dụng quy chuẩn Desktop
                windowHeight: 1200,
                onclone: (clonedDoc, clonedElement) => {
                    const clonedTarget = clonedElement || clonedDoc.getElementById('capture-area');
                    if (!clonedTarget) return;

                    // 1. Ẩn/xóa bỏ toàn bộ các thành phần UI không liên quan khỏi bản clone
                    const nonExportElements = clonedDoc.querySelectorAll(
                        '.app-header, .side-nav, .sidebar, .mobile-export-fab, .mobile-sidebar-fab, .sidebar-backdrop, .modal, #page-student-info, #page-fund'
                    );
                    nonExportElements.forEach(el => el.remove());

                    // 2. Xóa các nút thao tác (xóa, khóa chỗ) trên các ghế ngồi
                    clonedTarget.querySelectorAll('.btn-remove-seat, .btn-lock-seat, .seat-actions').forEach(el => el.remove());

                    // 3. Reset document & body của iframe clone về kích thước chuẩn và loại bỏ scroll
                    clonedDoc.documentElement.style.margin = '0';
                    clonedDoc.documentElement.style.padding = '0';
                    clonedDoc.documentElement.style.overflow = 'visible';

                    clonedDoc.body.style.margin = '0';
                    clonedDoc.body.style.padding = '0';
                    clonedDoc.body.style.width = '1200px';
                    clonedDoc.body.style.minWidth = '1200px';
                    clonedDoc.body.style.overflow = 'visible';
                    clonedDoc.body.style.backgroundColor = '#ffffff';

                    // 4. Reset tất cả các thẻ cha của clonedTarget để không làm co/cắt hay dịch chuyển vị trí
                    let parent = clonedTarget.parentElement;
                    while (parent && parent !== clonedDoc.body) {
                        parent.style.margin = '0';
                        parent.style.padding = '0';
                        parent.style.border = 'none';
                        parent.style.overflow = 'visible';
                        parent.style.width = '100%';
                        parent.style.height = 'auto';
                        parent.style.minHeight = '0';
                        parent.style.maxHeight = 'none';
                        parent.style.transform = 'none';
                        parent.scrollTop = 0;
                        parent.scrollLeft = 0;
                        parent = parent.parentElement;
                    }

                    // 5. Cấu hình kiểu dáng chuẩn cho clonedTarget
                    clonedTarget.classList.add('is-exporting');
                    clonedTarget.style.position = 'relative';
                    clonedTarget.style.margin = '0 auto';
                    clonedTarget.style.padding = '35px 40px 30px 40px';
                    clonedTarget.style.width = `${exportTargetWidth}px`;
                    clonedTarget.style.minWidth = `${exportTargetWidth}px`;
                    clonedTarget.style.maxWidth = `${exportTargetWidth}px`;
                    clonedTarget.style.height = 'auto';
                    clonedTarget.style.minHeight = '0';
                    clonedTarget.style.maxHeight = 'none';
                    clonedTarget.style.overflow = 'visible';
                    clonedTarget.style.boxShadow = 'none';
                    clonedTarget.style.backgroundColor = '#ffffff';

                    // 6. Đảm bảo khu vực front-room (bảng đen và bàn giáo viên) luôn hiển thị đầy đủ
                    const frontRoom = clonedTarget.querySelector('.front-room');
                    if (frontRoom) {
                        frontRoom.style.display = 'flex';
                        frontRoom.style.visibility = 'visible';
                        frontRoom.style.opacity = '1';
                        frontRoom.style.width = '100%';
                        frontRoom.style.boxSizing = 'border-box';
                        frontRoom.style.paddingTop = '35px';
                        frontRoom.style.paddingBottom = '15px';
                        frontRoom.style.justifyContent = 'space-between';
                        frontRoom.style.alignItems = 'center';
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
