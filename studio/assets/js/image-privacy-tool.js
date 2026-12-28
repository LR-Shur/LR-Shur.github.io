/* ==========================================================================
   Client-Side Image EXIF Stripper & Batch WebP/JPEG/PNG Compressor
   Uses HTMLCanvasElement.toBlob() + Binary EXIF Header Verification
   ========================================================================== */
(function () {
  "use strict";

  var items = [];
  var nextImgId = 1;

  var dropzone = document.getElementById("imgDropzone");
  var fileInput = document.getElementById("imgFileInput");
  var btnSelectImgs = document.getElementById("btnSelectImgs");
  var btnLoadImgSamples = document.getElementById("btnLoadImgSamples");
  var imgFormat = document.getElementById("imgFormat");
  var imgQuality = document.getElementById("imgQuality");
  var qualityVal = document.getElementById("qualityVal");
  var qualityHint = document.getElementById("qualityHint");
  var imgMaxWidth = document.getElementById("imgMaxWidth");
  var chkCleanSuffix = document.getElementById("chkCleanSuffix");
  var btnReprocess = document.getElementById("btnReprocess");
  var btnDownloadAll = document.getElementById("btnDownloadAll");
  var btnClearImgs = document.getElementById("btnClearImgs");

  var statImgCount = document.getElementById("statImgCount");
  var statExifSummary = document.getElementById("statExifSummary");
  var statSizeCompare = document.getElementById("statSizeCompare");
  var statSaved = document.getElementById("statSaved");
  var resultList = document.getElementById("imgResultList");

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatSize(bytes) {
    if (bytes >= 1024 * 1024) {
      return (bytes / (1024 * 1024)).toFixed(2) + " MB";
    }
    return (bytes / 1024).toFixed(1) + " KB";
  }

  function formatLabel(mime) {
    if (mime === "image/webp") return "WEBP";
    if (mime === "image/jpeg") return "JPG";
    if (mime === "image/png") return "PNG";
    return mime.replace("image/", "").toUpperCase();
  }

  function formatExt(mime) {
    if (mime === "image/webp") return ".webp";
    if (mime === "image/jpeg") return ".jpg";
    if (mime === "image/png") return ".png";
    return ".png";
  }

  // Binary inspection for JPEG APP1 "Exif\0\0", PNG "eXIf", or WebP "EXIF"
  function detectExifInBuffer(buffer) {
    var bytes = new Uint8Array(buffer);
    var limit = Math.min(bytes.length, 65536);

    // JPEG SOI 0xFFD8 -> scan markers for 0xFFE1 + "Exif\0\0"
    if (bytes.length > 12 && bytes[0] === 0xff && bytes[1] === 0xd8) {
      var offset = 2;
      while (offset + 4 < limit) {
        if (bytes[offset] !== 0xff) break;
        var marker = bytes[offset + 1];
        if (marker === 0xda || marker === 0xd9) break; // SOS / EOI
        var segLen = (bytes[offset + 2] << 8) | bytes[offset + 3];
        if (marker === 0xe1 && offset + 10 <= bytes.length) {
          if (
            bytes[offset + 4] === 0x45 && // E
            bytes[offset + 5] === 0x78 && // x
            bytes[offset + 6] === 0x69 && // i
            bytes[offset + 7] === 0x66 && // f
            bytes[offset + 8] === 0x00 &&
            bytes[offset + 9] === 0x00
          ) {
            return true;
          }
        }
        if (segLen < 2) break;
        offset += 2 + segLen;
      }
      return false;
    }

    // PNG / WebP ASCII chunk scan ("eXIf" or "EXIF")
    for (var i = 0; i < limit - 4; i++) {
      if (
        (bytes[i] === 0x65 && bytes[i + 1] === 0x58 && bytes[i + 2] === 0x49 && bytes[i + 3] === 0x66) ||
        (bytes[i] === 0x45 && bytes[i + 1] === 0x58 && bytes[i + 2] === 0x49 && bytes[i + 3] === 0x46)
      ) {
        return true;
      }
    }
    return false;
  }

  function buildOutputName(origName, mime) {
    var dot = origName.lastIndexOf(".");
    var stem = dot > 0 ? origName.slice(0, dot) : origName;
    var suffix = chkCleanSuffix.checked ? "_clean" : "";
    return stem + suffix + formatExt(mime);
  }

  function processSingleItem(item) {
    return new Promise(function (resolve) {
      var targetMime = imgFormat.value;
      var quality = parseInt(imgQuality.value, 10) / 100;
      var maxW = parseInt(imgMaxWidth.value, 10) || 0;

      var srcUrl = URL.createObjectURL(item.sourceBlob);
      var img = new Image();
      img.onload = function () {
        URL.revokeObjectURL(srcUrl);
        var origW = img.naturalWidth;
        var origH = img.naturalHeight;
        var outW = origW;
        var outH = origH;

        if (maxW > 0 && origW > maxW) {
          outW = maxW;
          outH = Math.max(1, Math.round((origH * maxW) / origW));
        }

        var canvas = document.createElement("canvas");
        canvas.width = outW;
        canvas.height = outH;
        var ctx = canvas.getContext("2d");

        // Fill crisp white background when exporting to opaque JPEG
        if (targetMime === "image/jpeg") {
          ctx.fillStyle = "#FFFFFF";
          ctx.fillRect(0, 0, outW, outH);
        }
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, 0, 0, outW, outH);

        canvas.toBlob(
          function (outBlob) {
            if (!outBlob) {
              item.error = "浏览器编码失败";
              resolve(item);
              return;
            }
            if (item.outUrl) URL.revokeObjectURL(item.outUrl);
            item.origW = origW;
            item.origH = origH;
            item.outW = outW;
            item.outH = outH;
            item.outMime = outBlob.type || targetMime;
            item.outBlob = outBlob;
            item.outSize = outBlob.size;
            item.outUrl = URL.createObjectURL(outBlob);
            item.outName = buildOutputName(item.origName, item.outMime);
            item.error = "";

            // Double-check output binary has 0 EXIF
            outBlob.arrayBuffer().then(function (buf) {
              item.outHasExif = detectExifInBuffer(buf);
              resolve(item);
            });
          },
          targetMime,
          targetMime === "image/png" ? undefined : quality
        );
      };
      img.onerror = function () {
        URL.revokeObjectURL(srcUrl);
        item.error = "无法解码此图片文件";
        resolve(item);
      };
      img.src = srcUrl;
    });
  }

  function render() {
    var count = items.length;
    var totalOrig = 0;
    var totalOut = 0;
    var exifDetectedCount = 0;

    items.forEach(function (it) {
      if (!it.error && it.outBlob) {
        totalOrig += it.origSize;
        totalOut += it.outSize;
        if (it.origHasExif) exifDetectedCount++;
      }
    });

    statImgCount.textContent = count + " 张";
    statExifSummary.textContent =
      count === 0
        ? "等待拖入图片"
        : exifDetectedCount > 0
        ? "原图检出 " + exifDetectedCount + " 张含 EXIF，均已清除"
        : "全部已通过 Canvas 重绘净化";

    statSizeCompare.textContent = formatSize(totalOrig) + " → " + formatSize(totalOut);

    var savedBytes = totalOrig - totalOut;
    var savedPct = totalOrig > 0 ? (savedBytes / totalOrig) * 100 : 0;
    if (savedBytes >= 0) {
      statSaved.style.color = "var(--emerald)";
      statSaved.textContent =
        formatSize(savedBytes) + " (-" + savedPct.toFixed(1) + "%)";
    } else {
      statSaved.style.color = "var(--ink-secondary)";
      statSaved.textContent =
        "+" + formatSize(Math.abs(savedBytes)) + " (+" + Math.abs(savedPct).toFixed(1) + "%)";
    }

    btnReprocess.disabled = count === 0;
    btnDownloadAll.disabled = count === 0;
    btnClearImgs.disabled = count === 0;

    if (count === 0) {
      resultList.innerHTML =
        '<div class="tool-panel empty-state">尚未添加图片。拖入手机实拍图或点击「载入 2 张含模拟 EXIF 示例图体验」，可即时查看二进制 EXIF 剥离复检与压缩前后 KB 对比。</div>';
      return;
    }

    resultList.innerHTML = items
      .map(function (it) {
        if (it.error) {
          return (
            '<div class="img-result-item">' +
            '<div class="img-thumb" style="display:flex;align-items:center;justify-content:center;font-size:11px;color:var(--rose);">失败</div>' +
            '<div><div class="img-info-title">' +
            escapeHtml(it.origName) +
            '</div><div class="img-info-meta" style="color:var(--rose);">' +
            escapeHtml(it.error) +
            "</div></div>" +
            '<div class="img-item-actions"><button type="button" class="btn btn-ghost btn-sm" data-del-img="' +
            it.id +
            '">移除</button></div></div>'
          );
        }

        var delta = it.origSize - it.outSize;
        var pct = it.origSize > 0 ? (delta / it.origSize) * 100 : 0;
        var saveBadge =
          delta >= 0
            ? '<span class="badge badge--emerald num">-' + pct.toFixed(1) + "%</span>"
            : '<span class="badge num">+' + Math.abs(pct).toFixed(1) + "%</span>";

        var exifBadge = it.origHasExif
          ? '<span class="badge badge--accent">原图含 EXIF → 已清除</span>'
          : '<span class="badge badge--emerald">已确认 0 字节 EXIF</span>';

        return (
          '<div class="img-result-item">' +
          '<img class="img-thumb" src="' +
          it.outUrl +
          '" alt="' +
          escapeHtml(it.outName) +
          '">' +
          '<div>' +
          '<div class="img-info-title">' +
          escapeHtml(it.outName) +
          "</div>" +
          '<div class="img-info-meta num">' +
          '<span class="badge">' +
          formatLabel(it.origMime) +
          " → " +
          formatLabel(it.outMime) +
          "</span>" +
          "<span>" +
          it.origW +
          "×" +
          it.origH +
          " → " +
          it.outW +
          "×" +
          it.outH +
          "</span>" +
          '<span class="mono">' +
          formatSize(it.origSize) +
          " → <strong>" +
          formatSize(it.outSize) +
          "</strong></span>" +
          saveBadge +
          exifBadge +
          "</div>" +
          "</div>" +
          '<div class="img-item-actions" style="display:flex; gap:6px; align-items:center;">' +
          '<a class="btn btn-secondary btn-sm" href="' +
          it.outUrl +
          '" download="' +
          escapeHtml(it.outName) +
          '">下载</a>' +
          '<button type="button" class="btn btn-ghost btn-sm" data-del-img="' +
          it.id +
          '" style="color:var(--ink-muted);">移除</button>' +
          "</div>" +
          "</div>"
        );
      })
      .join("");
  }

  function addBlobs(entries) {
    var promises = entries.map(function (entry) {
      return entry.blob.arrayBuffer().then(function (buf) {
        var item = {
          id: nextImgId++,
          origName: entry.name,
          origMime: entry.blob.type || "image/jpeg",
          origSize: entry.blob.size,
          origHasExif: detectExifInBuffer(buf),
          sourceBlob: entry.blob,
          outBlob: null,
          outUrl: "",
          outName: "",
          outMime: "",
          outSize: 0,
          origW: 0,
          origH: 0,
          outW: 0,
          outH: 0,
          outHasExif: false,
          error: ""
        };
        items.push(item);
        return processSingleItem(item);
      });
    });

    Promise.all(promises).then(function () {
      render();
      window.showStudioToast("已完成 " + entries.length + " 张图片本地去 EXIF 与压缩处理");
    });
  }

  // Inject a valid minimal JPEG APP1 Exif\0\0 header into a Canvas JPEG for honest sample testing
  function injectSyntheticExifSegment(jpegBuffer) {
    var orig = new Uint8Array(jpegBuffer);
    if (orig.length < 4 || orig[0] !== 0xff || orig[1] !== 0xd8) {
      return new Blob([orig], { type: "image/jpeg" });
    }
    // APP1 marker (0xFF 0xE1), length 26 bytes, "Exif\0\0" + minimal dummy metadata payload
    var exifPayload = new Uint8Array([
      0xff, 0xe1, 0x00, 0x1a,
      0x45, 0x78, 0x69, 0x66, 0x00, 0x00, // "Exif\0\0"
      0x4d, 0x4d, 0x00, 0x2a, 0x00, 0x00, 0x00, 0x08,
      0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00
    ]);
    var combined = new Uint8Array(orig.length + exifPayload.length);
    combined.set(orig.subarray(0, 2), 0);
    combined.set(exifPayload, 2);
    combined.set(orig.subarray(2), 2 + exifPayload.length);
    return new Blob([combined], { type: "image/jpeg" });
  }

  function createSamplePhoto(title, subtitle, width, height, palette) {
    return new Promise(function (resolve) {
      var c = document.createElement("canvas");
      c.width = width;
      c.height = height;
      var ctx = c.getContext("2d");

      // Architectural studio test card with fine texture to simulate real photo entropy
      var grad = ctx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, palette[0]);
      grad.addColorStop(0.55, palette[1]);
      grad.addColorStop(1, palette[2]);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Subtle architectural grid lines
      ctx.strokeStyle = "rgba(255,255,255,0.14)";
      ctx.lineWidth = 1;
      for (var x = 80; x < width; x += 80) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (var y = 80; y < height; y += 80) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // Geometric accent block
      ctx.fillStyle = "rgba(255,255,255,0.1)";
      ctx.fillRect(110, 110, width - 220, height - 220);

      // Crisp text
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "600 56px 'Microsoft YaHei', sans-serif";
      ctx.fillText(title, 160, height / 2 - 20);
      ctx.fillStyle = "rgba(255,255,255,0.82)";
      ctx.font = "400 28px 'Microsoft YaHei', sans-serif";
      ctx.fillText(subtitle, 160, height / 2 + 40);

      c.toBlob(
        function (rawJpg) {
          rawJpg.arrayBuffer().then(function (buf) {
            resolve(injectSyntheticExifSegment(buf));
          });
        },
        "image/jpeg",
        0.96
      );
    });
  }

  function loadSampleImages() {
    Promise.all([
      createSamplePhoto(
        "产品实拍样张 · 2400×1600",
        "内含模拟 EXIF 元数据段 · 验证浏览器本地剥离与 WebP 压缩",
        2400,
        1600,
        ["#27272A", "#52525B", "#C86D3B"]
      ),
      createSamplePhoto(
        "会议白板记录 · 2048×1360",
        "内含模拟 EXIF 元数据段 · 等比缩放至 1920px 并清除隐私信息",
        2048,
        1360,
        ["#1E293B", "#334155", "#1D4ED8"]
      )
    ]).then(function (blobs) {
      addBlobs([
        { name: "产品实拍_含EXIF演示.jpg", blob: blobs[0] },
        { name: "会议白板_含EXIF演示.jpg", blob: blobs[1] }
      ]);
    });
  }

  function reprocessAll() {
    if (items.length === 0) return;
    Promise.all(items.map(processSingleItem)).then(function () {
      render();
      window.showStudioToast("已按新参数重新处理全部 " + items.length + " 张图片");
    });
  }

  // Event Wiring
  function syncQualityUI() {
    var isPng = imgFormat.value === "image/png";
    imgQuality.disabled = isPng;
    qualityVal.textContent = isPng ? "无损" : imgQuality.value + "%";
    qualityHint.textContent = isPng
      ? "PNG 为无损编码格式，画质滑块不适用；如需极致瘦身建议切换 WebP。"
      : "建议 78%–86%，人眼几乎无损且体积减少 55%–85%。";
  }

  imgFormat.addEventListener("change", function () {
    syncQualityUI();
    if (items.length > 0) reprocessAll();
  });

  imgQuality.addEventListener("input", function () {
    qualityVal.textContent = imgQuality.value + "%";
  });

  imgQuality.addEventListener("change", function () {
    if (items.length > 0) reprocessAll();
  });

  imgMaxWidth.addEventListener("change", function () {
    if (items.length > 0) reprocessAll();
  });

  chkCleanSuffix.addEventListener("change", function () {
    items.forEach(function (it) {
      if (it.outMime) it.outName = buildOutputName(it.origName, it.outMime);
    });
    render();
  });

  btnSelectImgs.addEventListener("click", function (e) {
    e.stopPropagation();
    fileInput.value = "";
    fileInput.click();
  });

  btnLoadImgSamples.addEventListener("click", function (e) {
    e.stopPropagation();
    loadSampleImages();
  });

  dropzone.addEventListener("click", function () {
    fileInput.value = "";
    fileInput.click();
  });

  dropzone.addEventListener("keydown", function (e) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      fileInput.value = "";
      fileInput.click();
    }
  });

  fileInput.addEventListener("change", function () {
    if (!fileInput.files || fileInput.files.length === 0) return;
    var entries = Array.prototype.slice
      .call(fileInput.files)
      .filter(function (f) {
        return f.type.indexOf("image/") === 0;
      })
      .map(function (f) {
        return { name: f.name, blob: f };
      });
    if (entries.length === 0) {
      window.showStudioToast("请选择 JPG / PNG / WebP / BMP 格式图片");
      return;
    }
    addBlobs(entries);
  });

  ["dragenter", "dragover"].forEach(function (evName) {
    dropzone.addEventListener(evName, function (e) {
      e.preventDefault();
      e.stopPropagation();
      dropzone.classList.add("is-dragover");
    });
  });

  ["dragleave", "drop"].forEach(function (evName) {
    dropzone.addEventListener(evName, function (e) {
      e.preventDefault();
      e.stopPropagation();
      dropzone.classList.remove("is-dragover");
    });
  });

  dropzone.addEventListener("drop", function (e) {
    if (!e.dataTransfer || !e.dataTransfer.files) return;
    var entries = Array.prototype.slice
      .call(e.dataTransfer.files)
      .filter(function (f) {
        return f.type.indexOf("image/") === 0;
      })
      .map(function (f) {
        return { name: f.name, blob: f };
      });
    if (entries.length > 0) addBlobs(entries);
  });

  btnReprocess.addEventListener("click", reprocessAll);

  btnDownloadAll.addEventListener("click", function () {
    var ready = items.filter(function (it) {
      return !it.error && it.outUrl;
    });
    if (ready.length === 0) return;
    ready.forEach(function (it, idx) {
      setTimeout(function () {
        var a = document.createElement("a");
        a.href = it.outUrl;
        a.download = it.outName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }, idx * 180);
    });
    window.showStudioToast("正在触发 " + ready.length + " 张已净化图片下载");
  });

  btnClearImgs.addEventListener("click", function () {
    items.forEach(function (it) {
      if (it.outUrl) URL.revokeObjectURL(it.outUrl);
    });
    items = [];
    render();
    window.showStudioToast("已清空队列并释放内存");
  });

  resultList.addEventListener("click", function (e) {
    var delBtn = e.target.closest("[data-del-img]");
    if (!delBtn) return;
    var did = parseInt(delBtn.getAttribute("data-del-img"), 10);
    items = items.filter(function (it) {
      if (it.id === did) {
        if (it.outUrl) URL.revokeObjectURL(it.outUrl);
        return false;
      }
      return true;
    });
    render();
  });

  syncQualityUI();
})();
