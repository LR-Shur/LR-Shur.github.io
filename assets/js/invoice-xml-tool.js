/* ==========================================================================
   Client-Side China E-Invoice (数电票) XML Parser, Deduplicator & CSV Exporter
   100% Browser Native (DOMParser + FileReader + TextDecoder) · Zero Upload
   ========================================================================== */
(function () {
  "use strict";

  var records = [];
  var activeFilter = "all";
  var nextId = 1;

  // DOM References
  var dropzone = document.getElementById("xmlDropzone");
  var fileInput = document.getElementById("xmlFileInput");
  var btnSelect = document.getElementById("btnSelectXml");
  var btnLoadSamples = document.getElementById("btnLoadSamples");
  var btnExportCsv = document.getElementById("btnExportCsv");
  var btnClearAll = document.getElementById("btnClearAll");
  var buyerCheckInput = document.getElementById("buyerCheckInput");
  var searchInput = document.getElementById("searchInput");
  var chkExcludeDup = document.getElementById("chkExcludeDup");
  var tbody = document.getElementById("invoiceTableBody");

  var kpiCount = document.getElementById("kpiCount");
  var kpiCountSub = document.getElementById("kpiCountSub");
  var kpiValidTotal = document.getElementById("kpiValidTotal");
  var kpiValidSub = document.getElementById("kpiValidSub");
  var kpiTaxSum = document.getElementById("kpiTaxSum");
  var kpiExclSub = document.getElementById("kpiExclSub");
  var kpiAlertCard = document.getElementById("kpiAlertCard");
  var kpiAlerts = document.getElementById("kpiAlerts");
  var kpiAlertsSub = document.getElementById("kpiAlertsSub");

  var cntAll = document.getElementById("cntAll");
  var cntOk = document.getElementById("cntOk");
  var cntAlert = document.getElementById("cntAlert");

  var detailModal = document.getElementById("invoiceDetailModal");
  var detailModalType = document.getElementById("detailModalType");
  var detailModalTitle = document.getElementById("detailModalTitle");
  var detailModalBody = document.getElementById("detailModalBody");

  // --------------------------------------------------------------------------
  // 4 Built-in Realistic China 数电票 Sample XMLs (incl. 1 Dup + 1 Math Alert)
  // --------------------------------------------------------------------------
  var SAMPLE_XMLS = [
    {
      fileName: "26112000000184729103_滴滴出行.xml",
      xml:
        '<?xml version="1.0" encoding="UTF-8"?>\n' +
        "<EInvoice>\n" +
        "  <Header>\n" +
        "    <EIid>26112000000184729103</EIid>\n" +
        "    <InherentLabel><GeneralOrSpecialVAT><LabelCode>02</LabelCode><LabelName>电子发票（普通发票）</LabelName></GeneralOrSpecialVAT></InherentLabel>\n" +
        "  </Header>\n" +
        "  <EInvoiceData>\n" +
        "    <SellerInformation><SellerIdNum>911201163409833307</SellerIdNum><SellerName>滴滴出行科技有限公司</SellerName></SellerInformation>\n" +
        "    <BuyerInformation><BuyerIdNum>91110108MA01ZH8899</BuyerIdNum><BuyerName>北京智汇云创科技有限公司</BuyerName></BuyerInformation>\n" +
        "    <BasicInformation><TotalAmWithoutTax>320.39</TotalAmWithoutTax><TotalTaxAm>9.61</TotalTaxAm><TotalTax-includedAmount>330.00</TotalTax-includedAmount></BasicInformation>\n" +
        "    <IssuItemInformation><ItemName>*运输服务*客运服务费</ItemName><MeaUnits>次</MeaUnits><Quantity>1</Quantity><UnPrice>320.39</UnPrice><Amount>320.39</Amount><TaxRate>0.03</TaxRate><ComTaxAm>9.61</ComTaxAm></IssuItemInformation>\n" +
        "    <AdditionalInformation><Remark>市内客户拜访交通费</Remark></AdditionalInformation>\n" +
        "  </EInvoiceData>\n" +
        "  <TaxSupervisionInfo><InvoiceNumber>26112000000184729103</InvoiceNumber><IssueTime>2026-03-04</IssueTime></TaxSupervisionInfo>\n" +
        "</EInvoice>"
    },
    {
      fileName: "26312000000219384712_万豪酒店.xml",
      xml:
        '<?xml version="1.0" encoding="UTF-8"?>\n' +
        "<EInvoice>\n" +
        "  <Header>\n" +
        "    <EIid>26312000000219384712</EIid>\n" +
        "    <InherentLabel><GeneralOrSpecialVAT><LabelCode>01</LabelCode><LabelName>电子发票（增值税专用发票）</LabelName></GeneralOrSpecialVAT></InherentLabel>\n" +
        "  </Header>\n" +
        "  <EInvoiceData>\n" +
        "    <SellerInformation><SellerIdNum>91310000MA1FL3829X</SellerIdNum><SellerName>上海虹桥万豪酒店有限公司</SellerName></SellerInformation>\n" +
        "    <BuyerInformation><BuyerIdNum>91110108MA01ZH8899</BuyerIdNum><BuyerName>北京智汇云创科技有限公司</BuyerName></BuyerInformation>\n" +
        "    <BasicInformation><TotalAmWithoutTax>2245.28</TotalAmWithoutTax><TotalTaxAm>134.72</TotalTaxAm><TotalTax-includedAmount>2380.00</TotalTax-includedAmount></BasicInformation>\n" +
        "    <IssuItemInformation><ItemName>*住宿服务*商务大床房（2晚）</ItemName><MeaUnits>间夜</MeaUnits><Quantity>2</Quantity><UnPrice>1122.64</UnPrice><Amount>2245.28</Amount><TaxRate>0.06</TaxRate><ComTaxAm>134.72</ComTaxAm></IssuItemInformation>\n" +
        "    <AdditionalInformation><Remark>华东区项目交付出差住宿</Remark></AdditionalInformation>\n" +
        "  </EInvoiceData>\n" +
        "  <TaxSupervisionInfo><InvoiceNumber>26312000000219384712</InvoiceNumber><IssueTime>2026-03-06</IssueTime></TaxSupervisionInfo>\n" +
        "</EInvoice>"
    },
    {
      fileName: "26112000000184729103_滴滴出行_重复提交副本.xml",
      xml:
        '<?xml version="1.0" encoding="UTF-8"?>\n' +
        "<EInvoice>\n" +
        "  <Header>\n" +
        "    <EIid>26112000000184729103</EIid>\n" +
        "    <InherentLabel><GeneralOrSpecialVAT><LabelCode>02</LabelCode><LabelName>电子发票（普通发票）</LabelName></GeneralOrSpecialVAT></InherentLabel>\n" +
        "  </Header>\n" +
        "  <EInvoiceData>\n" +
        "    <SellerInformation><SellerIdNum>911201163409833307</SellerIdNum><SellerName>滴滴出行科技有限公司</SellerName></SellerInformation>\n" +
        "    <BuyerInformation><BuyerIdNum>91110108MA01ZH8899</BuyerIdNum><BuyerName>北京智汇云创科技有限公司</BuyerName></BuyerInformation>\n" +
        "    <BasicInformation><TotalAmWithoutTax>320.39</TotalAmWithoutTax><TotalTaxAm>9.61</TotalTaxAm><TotalTax-includedAmount>330.00</TotalTax-includedAmount></BasicInformation>\n" +
        "    <IssuItemInformation><ItemName>*运输服务*客运服务费</ItemName><MeaUnits>次</MeaUnits><Quantity>1</Quantity><UnPrice>320.39</UnPrice><Amount>320.39</Amount><TaxRate>0.03</TaxRate><ComTaxAm>9.61</ComTaxAm></IssuItemInformation>\n" +
        "    <AdditionalInformation><Remark>示例演示：与首张发票同号，用于展示重复拦截</Remark></AdditionalInformation>\n" +
        "  </EInvoiceData>\n" +
        "  <TaxSupervisionInfo><InvoiceNumber>26112000000184729103</InvoiceNumber><IssueTime>2026-03-04</IssueTime></TaxSupervisionInfo>\n" +
        "</EInvoice>"
    },
    {
      fileName: "26332000000491028374_阿里云_价税异常示例.xml",
      xml:
        '<?xml version="1.0" encoding="UTF-8"?>\n' +
        "<EInvoice>\n" +
        "  <Header>\n" +
        "    <EIid>26332000000491028374</EIid>\n" +
        "    <InherentLabel><GeneralOrSpecialVAT><LabelCode>01</LabelCode><LabelName>电子发票（增值税专用发票）</LabelName></GeneralOrSpecialVAT></InherentLabel>\n" +
        "  </Header>\n" +
        "  <EInvoiceData>\n" +
        "    <SellerInformation><SellerIdNum>91330106673959654P</SellerIdNum><SellerName>阿里云计算有限公司</SellerName></SellerInformation>\n" +
        "    <BuyerInformation><BuyerIdNum>91110108MA01ZH8899</BuyerIdNum><BuyerName>北京智汇云创科技有限公司</BuyerName></BuyerInformation>\n" +
        "    <BasicInformation><TotalAmWithoutTax>3962.26</TotalAmWithoutTax><TotalTaxAm>237.74</TotalTaxAm><TotalTax-includedAmount>4201.00</TotalTax-includedAmount></BasicInformation>\n" +
        "    <IssuItemInformation><ItemName>*信息技术服务*云服务器ECS与对象存储</ItemName><MeaUnits>套</MeaUnits><Quantity>1</Quantity><UnPrice>3962.26</UnPrice><Amount>3962.26</Amount><TaxRate>0.06</TaxRate><ComTaxAm>237.74</ComTaxAm></IssuItemInformation>\n" +
        "    <AdditionalInformation><Remark>示例演示：故意设置价税合计多出 1.00 元，用于展示勾稽核验</Remark></AdditionalInformation>\n" +
        "  </EInvoiceData>\n" +
        "  <TaxSupervisionInfo><InvoiceNumber>26332000000491028374</InvoiceNumber><IssueTime>2026-03-10</IssueTime></TaxSupervisionInfo>\n" +
        "</EInvoice>"
    }
  ];

  // --------------------------------------------------------------------------
  // Helpers
  // --------------------------------------------------------------------------
  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatMoney(num) {
    var n = Number(num) || 0;
    return (
      "¥" +
      n.toLocaleString("zh-CN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      })
    );
  }

  function safeFloat(raw) {
    if (raw === null || raw === undefined) return 0;
    var s = String(raw)
      .trim()
      .replace(/[¥￥,\s元]/g, "");
    if (!s || s === "*" || s === "-" || s === "免税" || s === "不征税") return 0;
    var n = parseFloat(s);
    if (!isNaN(n)) return Math.round(n * 100) / 100;
    var m = s.match(/-?\d+(?:\.\d+)?/);
    return m ? Math.round(parseFloat(m[0]) * 100) / 100 : 0;
  }

  function normalizeDate(raw) {
    if (!raw) return "";
    var s = String(raw).trim();
    var m = s.match(/(\d{4})\s*[年\-/\.]\s*(\d{1,2})\s*[月\-/\.]\s*(\d{1,2})/);
    if (m) {
      var y = parseInt(m[1], 10);
      var mo = parseInt(m[2], 10);
      var d = parseInt(m[3], 10);
      if (y >= 2000 && y <= 2099 && mo >= 1 && mo <= 12 && d >= 1 && d <= 31) {
        return (
          String(y) +
          "-" +
          (mo < 10 ? "0" + mo : String(mo)) +
          "-" +
          (d < 10 ? "0" + d : String(d))
        );
      }
    }
    var m2 = s.match(/\b(20\d{2})(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])\b/);
    if (m2) return m2[1] + "-" + m2[2] + "-" + m2[3];
    return s.slice(0, 10);
  }

  function normalizeTaxRate(raw) {
    var s = String(raw || "").trim();
    if (!s) return "";
    if (s.indexOf("%") !== -1 || s.indexOf("免") !== -1 || s.indexOf("*") !== -1) return s;
    var f = parseFloat(s);
    if (isNaN(f)) return s;
    if (f > 0 && f < 1) {
      var pct = Math.round(f * 1000) / 10;
      return pct + "%";
    }
    return f + "%";
  }

  function normalizeCompany(name) {
    return String(name || "")
      .trim()
      .replace(/（/g, "(")
      .replace(/）/g, ")")
      .replace(/\s+/g, "")
      .toLowerCase();
  }

  function localTagName(el) {
    if (!el || !el.tagName) return "";
    var t = el.tagName;
    var idx = t.lastIndexOf(":");
    return (idx >= 0 ? t.slice(idx + 1) : t).toLowerCase();
  }

  function findFirstText(root, tagNames) {
    var wanted = {};
    for (var i = 0; i < tagNames.length; i++) {
      wanted[tagNames[i].toLowerCase()] = true;
    }
    var all = root.getElementsByTagName("*");
    for (var j = 0; j < all.length; j++) {
      if (wanted[localTagName(all[j])]) {
        var txt = (all[j].textContent || "").trim();
        if (txt) return txt;
      }
    }
    return "";
  }

  function findChildText(parent, tagNames) {
    var wanted = {};
    for (var i = 0; i < tagNames.length; i++) {
      wanted[tagNames[i].toLowerCase()] = true;
    }
    var all = parent.getElementsByTagName("*");
    for (var j = 0; j < all.length; j++) {
      if (wanted[localTagName(all[j])]) {
        var txt = (all[j].textContent || "").trim();
        if (txt) return txt;
      }
    }
    return "";
  }

  // Decode ArrayBuffer robustly across UTF-8, UTF-8-BOM, and GB18030/GBK
  function decodeXmlBuffer(buffer) {
    var bytes = new Uint8Array(buffer);
    var utf8Text = new TextDecoder("utf-8", { fatal: false }).decode(bytes);
    var declaredGbk = /<\?xml[^>]*encoding\s*=\s*['"](?:gbk|gb2312|gb18030)['"]/i.test(
      utf8Text.slice(0, 200)
    );
    var hasReplacement = utf8Text.indexOf("\uFFFD") !== -1;

    if (declaredGbk || hasReplacement) {
      try {
        return new TextDecoder("gb18030").decode(bytes);
      } catch (e) {
        return utf8Text;
      }
    }
    return utf8Text;
  }

  // Parse a single XML string into structured invoice record
  function parseInvoiceXmlString(xmlText, fileName) {
    var cleanText = String(xmlText || "")
      .replace(/^\uFEFF/, "")
      .replace(/(<\?xml[^>]*?)\s+encoding\s*=\s*['"][^'"]+['"]/i, "$1")
      .trim();

    var parser = new DOMParser();
    var doc = parser.parseFromString(cleanText, "application/xml");
    var parseErr = doc.getElementsByTagName("parsererror");
    var root = doc.documentElement;

    var rec = {
      id: nextId++,
      fileName: fileName,
      invoiceType: "电子发票",
      invoiceNumber: "",
      invoiceCode: "",
      issueDate: "",
      buyerName: "",
      buyerTaxId: "",
      sellerName: "",
      sellerTaxId: "",
      amountExclTax: 0,
      taxAmount: 0,
      totalAmount: 0,
      mainItemName: "",
      items: [],
      remarks: "",
      parseError: "",
      // Dynamic audit flags computed in reaudit()
      isDuplicate: false,
      mathMismatch: false,
      mathDelta: 0,
      buyerMismatch: false,
      auditMessages: []
    };

    if (!root || (parseErr && parseErr.length > 0)) {
      rec.parseError = "XML 格式无效，无法解析根节点";
      return rec;
    }

    // Invoice type
    var allEls = root.getElementsByTagName("*");
    for (var i = 0; i < allEls.length; i++) {
      var tn = localTagName(allEls[i]);
      if (tn === "generalorspecialvat" || tn === "einvoicetype") {
        var lbl = findChildText(allEls[i], ["LabelName", "Name"]);
        if (lbl) {
          rec.invoiceType = lbl;
          break;
        }
      }
    }
    if (rec.invoiceType === "电子发票") {
      var rawType = findFirstText(root, [
        "InvoiceTypeName",
        "Fplxmc",
        "InvoiceType",
        "EInvoiceTypeName",
        "Fplx"
      ]);
      var typeMap = {
        "01": "电子发票（增值税专用发票）",
        "02": "电子发票（普通发票）",
        "31": "电子发票（增值税专用发票）",
        "32": "电子发票（普通发票）"
      };
      if (rawType) rec.invoiceType = typeMap[rawType] || rawType;
    }

    rec.invoiceNumber = findFirstText(root, [
      "InvoiceNumber",
      "EIid",
      "FpHM",
      "Fphm",
      "InvoiceNo",
      "fpHm",
      "DZfphm"
    ]).replace(/\s+/g, "");

    rec.invoiceCode = findFirstText(root, [
      "InvoiceCode",
      "FpDM",
      "Fpdm",
      "fpDm"
    ]).replace(/\s+/g, "");

    rec.issueDate = normalizeDate(
      findFirstText(root, [
        "IssueTime",
        "Kprq",
        "IssueDate",
        "RequestTime",
        "BillingDate",
        "kprq"
      ])
    );

    rec.buyerName = findFirstText(root, [
      "BuyerName",
      "GmfMc",
      "Gmfmc",
      "Gfmc",
      "PurchaserName",
      "BuyerTitle",
      "gmfMc"
    ]);

    rec.buyerTaxId = findFirstText(root, [
      "BuyerIdNum",
      "GmfNsrsbh",
      "Gmfnsrsbh",
      "Gfsh",
      "BuyerTaxNo",
      "BuyerTaxID",
      "PurchaserTaxNo"
    ])
      .replace(/\s+/g, "")
      .toUpperCase();

    rec.sellerName = findFirstText(root, [
      "SellerName",
      "XsfMc",
      "Xsfmc",
      "Xfmc",
      "SellerTitle",
      "xsfMc"
    ]);

    rec.sellerTaxId = findFirstText(root, [
      "SellerIdNum",
      "XsfNsrsbh",
      "Xsfnsrsbh",
      "Xfsh",
      "SellerTaxNo",
      "SellerTaxID"
    ])
      .replace(/\s+/g, "")
      .toUpperCase();

    var exclRaw = findFirstText(root, [
      "TotalAmWithoutTax",
      "Hjbhsje",
      "Hjje",
      "TaxExclusiveTotalAmount",
      "AmountWithoutTax"
    ]);
    var taxRaw = findFirstText(root, [
      "TotalTaxAm",
      "Hjse",
      "TaxTotalAmount",
      "TotalTax"
    ]);
    var totalRaw = findFirstText(root, [
      "TotalTax-includedAmount",
      "TotalTaxIncludedAmount",
      "Jshj",
      "Jshjxx",
      "TaxInclusiveTotalAmount",
      "TotalAmount"
    ]);

    rec.amountExclTax = safeFloat(exclRaw);
    rec.taxAmount = safeFloat(taxRaw);
    rec.totalAmount = safeFloat(totalRaw);
    if (rec.totalAmount === 0 && rec.amountExclTax !== 0) {
      rec.totalAmount = Math.round((rec.amountExclTax + rec.taxAmount) * 100) / 100;
    }

    rec.remarks = findFirstText(root, [
      "Remark",
      "Bz",
      "Notes",
      "Memo",
      "AdditionalNote"
    ]);

    // Line items
    var itemTags = {
      issuiteminformation: true,
      goodsinfo: true,
      spxx: true,
      common_fpkj_xmxx: true,
      goodsdetail: true
    };
    for (var k = 0; k < allEls.length; k++) {
      if (itemTags[localTagName(allEls[k])]) {
        var name = findChildText(allEls[k], [
          "ItemName",
          "Spmc",
          "Xmmc",
          "GoodsName",
          "Name",
          "SpMc"
        ]);
        if (!name) continue;
        rec.items.push({
          name: name,
          spec: findChildText(allEls[k], ["SpecMod", "Ggxh", "Specification"]),
          unit: findChildText(allEls[k], ["MeaUnits", "Dw", "Unit", "Jldw"]),
          qty: findChildText(allEls[k], ["Quantity", "Spsl", "Xmsl", "Num"]),
          price: findChildText(allEls[k], ["UnPrice", "Dj", "Xmdj", "Price"]),
          amount: safeFloat(findChildText(allEls[k], ["Amount", "Je", "Xmje"])),
          rate: normalizeTaxRate(findChildText(allEls[k], ["TaxRate", "Sl", "Slv"])),
          tax: safeFloat(findChildText(allEls[k], ["ComTaxAm", "Se", "TaxAmount"]))
        });
      }
    }
    if (rec.items.length > 0) {
      rec.mainItemName = rec.items[0].name;
    }

    if (!rec.invoiceNumber && !rec.sellerName && !rec.buyerName && rec.totalAmount === 0) {
      rec.parseError = "未在该 XML 中识别到标准中国电子发票核心字段";
    }

    return rec;
  }

  // --------------------------------------------------------------------------
  // Audit Engine (Duplicate Invoice Numbers, Math Balance, Buyer Check)
  // --------------------------------------------------------------------------
  function reauditAll() {
    var seenNumbers = {};
    var expectedBuyer = normalizeCompany(buyerCheckInput.value);

    for (var i = 0; i < records.length; i++) {
      var r = records[i];
      r.isDuplicate = false;
      r.mathMismatch = false;
      r.mathDelta = 0;
      r.buyerMismatch = false;
      r.auditMessages = [];

      if (r.parseError) {
        r.auditMessages.push(r.parseError);
        continue;
      }

      if (r.invoiceNumber) {
        if (seenNumbers[r.invoiceNumber]) {
          r.isDuplicate = true;
          r.auditMessages.push(
            "重复发票号码（与第 " + seenNumbers[r.invoiceNumber] + " 条记录相同）"
          );
        } else {
          seenNumbers[r.invoiceNumber] = i + 1;
        }
      } else {
        r.auditMessages.push("缺少发票号码");
      }

      var expectedTotal = Math.round((r.amountExclTax + r.taxAmount) * 100) / 100;
      var delta = Math.round((r.totalAmount - expectedTotal) * 100) / 100;
      if (Math.abs(delta) > 0.02) {
        r.mathMismatch = true;
        r.mathDelta = delta;
        r.auditMessages.push(
          "价税勾稽不平：不含税(" +
            r.amountExclTax.toFixed(2) +
            ") + 税额(" +
            r.taxAmount.toFixed(2) +
            ") ≠ 价税合计(" +
            r.totalAmount.toFixed(2) +
            ")，差额 " +
            (delta > 0 ? "+" : "") +
            delta.toFixed(2) +
            " 元"
        );
      }

      if (expectedBuyer && r.buyerName) {
        var actualBuyer = normalizeCompany(r.buyerName);
        if (
          actualBuyer.indexOf(expectedBuyer) === -1 &&
          expectedBuyer.indexOf(actualBuyer) === -1
        ) {
          r.buyerMismatch = true;
          r.auditMessages.push("购买方抬头与核对抬头不一致");
        }
      }
    }
  }

  function hasAlert(r) {
    return Boolean(r.parseError || r.isDuplicate || r.mathMismatch || r.buyerMismatch);
  }

  // --------------------------------------------------------------------------
  // Render UI
  // --------------------------------------------------------------------------
  function render() {
    reauditAll();

    var totalCount = records.length;
    var okCount = 0;
    var alertCount = 0;
    var dupCount = 0;
    var dupAmount = 0;
    var mathCount = 0;
    var buyerCount = 0;
    var validTotal = 0;
    var validExcl = 0;
    var validTax = 0;

    for (var i = 0; i < records.length; i++) {
      var r = records[i];
      if (hasAlert(r)) {
        alertCount++;
      } else {
        okCount++;
      }
      if (r.isDuplicate) {
        dupCount++;
        dupAmount += r.totalAmount;
      } else if (!r.parseError) {
        validTotal += r.totalAmount;
        validExcl += r.amountExclTax;
        validTax += r.taxAmount;
      }
      if (r.mathMismatch) mathCount++;
      if (r.buyerMismatch) buyerCount++;
    }

    // KPIs
    kpiCount.textContent = totalCount + " 张";
    kpiCountSub.textContent =
      totalCount === 0
        ? "等待拖入数电票 XML"
        : "去重后有效 " + (totalCount - dupCount) + " 张 · 重复 " + dupCount + " 张";

    kpiValidTotal.textContent = formatMoney(validTotal);
    kpiValidSub.textContent =
      dupCount > 0
        ? "已剔除 " + dupCount + " 张重复票（" + formatMoney(dupAmount) + "）"
        : "全部有效发票价税合计";

    kpiTaxSum.textContent = formatMoney(validTax);
    kpiExclSub.textContent = "不含税合计 " + formatMoney(validExcl);

    kpiAlerts.textContent = alertCount + " 项";
    if (alertCount > 0) {
      kpiAlertCard.classList.add("kpi-card--alert");
      var parts = [];
      if (dupCount > 0) parts.push("重复 " + dupCount + " 张");
      if (mathCount > 0) parts.push("价税不平 " + mathCount + " 张");
      if (buyerCount > 0) parts.push("抬头不符 " + buyerCount + " 张");
      kpiAlertsSub.textContent = parts.join(" · ") || "存在解析警告";
    } else {
      kpiAlertCard.classList.remove("kpi-card--alert");
      kpiAlertsSub.textContent =
        totalCount > 0 ? "全部通过查重与价税勾稽核验" : "查重与 |金额+税额-合计|≤0.02 核验";
    }

    cntAll.textContent = String(totalCount);
    cntOk.textContent = String(okCount);
    cntAlert.textContent = String(alertCount);

    btnExportCsv.disabled = totalCount === 0;
    btnClearAll.disabled = totalCount === 0;

    // Filter + Search
    var q = (searchInput.value || "").trim().toLowerCase();
    var filtered = records.filter(function (r) {
      if (activeFilter === "ok" && hasAlert(r)) return false;
      if (activeFilter === "alert" && !hasAlert(r)) return false;
      if (q) {
        var hay = (
          r.invoiceNumber +
          " " +
          r.sellerName +
          " " +
          r.buyerName +
          " " +
          r.mainItemName +
          " " +
          r.fileName
        ).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });

    if (filtered.length === 0) {
      tbody.innerHTML =
        '<tr><td colspan="9" class="empty-state">' +
        (totalCount === 0
          ? "尚未载入数电票 XML 文件。拖拽文件到上方虚线框，或点击「载入 4 张示例数电票体验」立即查看解析、查重与价税勾稽演示。"
          : "当前筛选条件下没有匹配的发票记录。") +
        "</td></tr>";
      return;
    }

    var rowsHtml = filtered
      .map(function (r) {
        var rowCls = "";
        var badges = [];
        if (r.parseError) {
          rowCls = "row-dup";
          badges.push('<span class="badge badge--rose">解析失败</span>');
        } else {
          if (r.isDuplicate) {
            rowCls = "row-dup";
            badges.push('<span class="badge badge--rose">重复发票</span>');
          }
          if (r.mathMismatch) {
            if (!rowCls) rowCls = "row-dup";
            badges.push('<span class="badge badge--rose">价税不平</span>');
          }
          if (r.buyerMismatch) {
            if (!rowCls) rowCls = "row-warn";
            badges.push('<span class="badge badge--amber">抬头不符</span>');
          }
          if (badges.length === 0) {
            badges.push('<span class="badge badge--emerald">正常</span>');
          }
        }

        var numText = r.invoiceNumber || "未识别";
        var totalStyle =
          r.isDuplicate || r.mathMismatch ? ' style="color: var(--rose); font-weight: 650;"' : ' style="font-weight: 600;"';

        return (
          '<tr class="' +
          rowCls +
          '">' +
          '<td><div style="display:flex; flex-wrap:wrap; gap:4px;">' +
          badges.join("") +
          "</div></td>" +
          '<td class="mono num" style="white-space:nowrap;">' +
          escapeHtml(r.issueDate || "—") +
          "</td>" +
          '<td><button type="button" class="copy-btn copy-btn--light mono num" data-copy="' +
          escapeHtml(numText) +
          '" title="点击复制发票号码" style="font-size:11.5px; padding:3px 7px;">' +
          escapeHtml(numText) +
          "</button></td>" +
          '<td><div class="cell-primary">' +
          escapeHtml(r.sellerName || r.fileName) +
          '</div><div class="cell-sub" title="' +
          escapeHtml(r.mainItemName || r.parseError) +
          '">' +
          escapeHtml(r.mainItemName || r.parseError || "—") +
          "</div></td>" +
          '<td><div class="cell-primary" style="font-weight:500;">' +
          escapeHtml(r.buyerName || "—") +
          '</div><div class="cell-sub mono">' +
          escapeHtml(r.buyerTaxId || "") +
          "</div></td>" +
          '<td class="td-num mono">' +
          formatMoney(r.amountExclTax) +
          "</td>" +
          '<td class="td-num mono">' +
          formatMoney(r.taxAmount) +
          "</td>" +
          '<td class="td-num mono"' +
          totalStyle +
          ">" +
          formatMoney(r.totalAmount) +
          "</td>" +
          '<td style="text-align:right; white-space:nowrap;">' +
          '<button type="button" class="btn btn-ghost btn-sm" style="padding:0 7px; height:30px; font-size:12.5px;" data-detail-id="' +
          r.id +
          '">详情</button>' +
          '<button type="button" class="btn btn-ghost btn-sm" style="padding:0 7px; height:30px; font-size:12.5px; color:var(--ink-muted);" data-remove-id="' +
          r.id +
          '">移除</button>' +
          "</td>" +
          "</tr>"
        );
      })
      .join("");

    tbody.innerHTML = rowsHtml;
  }

  // --------------------------------------------------------------------------
  // Detail Modal
  // --------------------------------------------------------------------------
  function openDetailModal(id) {
    var rec = records.find(function (x) {
      return x.id === id;
    });
    if (!rec) return;

    detailModalType.textContent = rec.invoiceType || "电子发票";
    detailModalTitle.textContent = rec.invoiceNumber || rec.fileName;

    var auditHtml = "";
    if (rec.auditMessages.length > 0) {
      auditHtml =
        '<div style="padding:12px 14px; border-radius:9px; background:var(--rose-soft); border:1px solid var(--rose-border); color:var(--rose); font-size:13px; margin-bottom:14px;">' +
        "<strong>审计告警：</strong>" +
        escapeHtml(rec.auditMessages.join("；")) +
        "</div>";
    } else {
      auditHtml =
        '<div style="padding:12px 14px; border-radius:9px; background:var(--emerald-soft); border:1px solid var(--emerald-border); color:var(--emerald); font-size:13px; margin-bottom:14px;">' +
        "<strong>审计通过：</strong>发票号码唯一，且不含税金额 + 税额与价税合计完全一致。" +
        "</div>";
    }

    var itemsHtml = "";
    if (rec.items.length > 0) {
      itemsHtml =
        '<div style="margin-top:14px;"><div style="font-size:12.5px; font-weight:600; color:var(--ink-muted); margin-bottom:8px;">商品 / 服务明细 (' +
        rec.items.length +
        " 项)</div>" +
        rec.items
          .map(function (it) {
            return (
              '<div style="padding:10px 12px; border:1px solid var(--border); border-radius:8px; background:var(--bg); font-size:12.5px; margin-bottom:6px;">' +
              '<div style="font-weight:600; color:var(--ink);">' +
              escapeHtml(it.name) +
              "</div>" +
              '<div class="mono num" style="color:var(--ink-secondary); margin-top:4px;">金额 ' +
              formatMoney(it.amount) +
              " · 税率 " +
              escapeHtml(it.rate || "—") +
              " · 税额 " +
              formatMoney(it.tax) +
              "</div></div>"
            );
          })
          .join("") +
        "</div>";
    }

    detailModalBody.innerHTML =
      auditHtml +
      '<dl class="detail-kv">' +
      "<dt>源文件</dt><dd class=\"mono\">" + escapeHtml(rec.fileName) + "</dd>" +
      "<dt>开票日期</dt><dd class=\"mono num\">" + escapeHtml(rec.issueDate || "—") + "</dd>" +
      "<dt>销售方</dt><dd>" + escapeHtml(rec.sellerName || "—") + (rec.sellerTaxId ? '<br><span class="mono" style="font-size:12px; color:var(--ink-muted);">税号：' + escapeHtml(rec.sellerTaxId) + "</span>" : "") + "</dd>" +
      "<dt>购买方</dt><dd>" + escapeHtml(rec.buyerName || "—") + (rec.buyerTaxId ? '<br><span class="mono" style="font-size:12px; color:var(--ink-muted);">税号：' + escapeHtml(rec.buyerTaxId) + "</span>" : "") + "</dd>" +
      "<dt>金额汇总</dt><dd class=\"mono num\">不含税 " + formatMoney(rec.amountExclTax) + " + 税额 " + formatMoney(rec.taxAmount) + " = <strong>" + formatMoney(rec.totalAmount) + "</strong></dd>" +
      "<dt>备注信息</dt><dd>" + escapeHtml(rec.remarks || "无") + "</dd>" +
      "</dl>" +
      itemsHtml;

    detailModal.classList.add("is-open");
    document.body.style.overflow = "hidden";
  }

  // --------------------------------------------------------------------------
  // File Loading & Sample Loading
  // --------------------------------------------------------------------------
  function handleFiles(fileList) {
    if (!fileList || fileList.length === 0) return;
    var xmlFiles = Array.prototype.slice.call(fileList).filter(function (f) {
      return /\.xml$/i.test(f.name) || f.type === "text/xml" || f.type === "application/xml";
    });
    if (xmlFiles.length === 0) {
      window.showStudioToast("请选择 .xml 格式的数电票文件");
      return;
    }

    var remaining = xmlFiles.length;
    xmlFiles.forEach(function (file) {
      var reader = new FileReader();
      reader.onload = function (ev) {
        var text = decodeXmlBuffer(ev.target.result);
        records.push(parseInvoiceXmlString(text, file.name));
        remaining--;
        if (remaining === 0) {
          render();
          window.showStudioToast("已完成 " + xmlFiles.length + " 份 XML 本地解析");
        }
      };
      reader.onerror = function () {
        records.push({
          id: nextId++,
          fileName: file.name,
          invoiceType: "电子发票",
          invoiceNumber: "",
          invoiceCode: "",
          issueDate: "",
          buyerName: "",
          buyerTaxId: "",
          sellerName: "",
          sellerTaxId: "",
          amountExclTax: 0,
          taxAmount: 0,
          totalAmount: 0,
          mainItemName: "",
          items: [],
          remarks: "",
          parseError: "文件读取失败",
          isDuplicate: false,
          mathMismatch: false,
          mathDelta: 0,
          buyerMismatch: false,
          auditMessages: []
        });
        remaining--;
        if (remaining === 0) render();
      };
      reader.readAsArrayBuffer(file);
    });
  }

  function loadSampleInvoices() {
    SAMPLE_XMLS.forEach(function (sample) {
      records.push(parseInvoiceXmlString(sample.xml, sample.fileName));
    });
    render();
    window.showStudioToast("已载入 4 张示例数电票（含 1 张重复票与 1 张价税异常演示）");
  }

  // --------------------------------------------------------------------------
  // UTF-8-SIG CSV Export (Excel Native Chinese Support + 20-digit Safe)
  // --------------------------------------------------------------------------
  function csvCell(val) {
    var s = String(val === null || val === undefined ? "" : val);
    if (/[",\r\n]/.test(s)) {
      return '"' + s.replace(/"/g, '""') + '"';
    }
    return s;
  }

  function exportCsv() {
    reauditAll();
    var excludeDup = chkExcludeDup.checked;
    var rowsToExport = records.filter(function (r) {
      if (excludeDup && r.isDuplicate) return false;
      return true;
    });

    if (rowsToExport.length === 0) {
      window.showStudioToast("没有可导出的发票记录");
      return;
    }

    var headers = [
      "审计状态",
      "发票类型",
      "发票号码",
      "开票日期",
      "销售方名称",
      "销售方税号",
      "购买方名称",
      "购买方税号",
      "主要商品/服务",
      "不含税金额",
      "税额",
      "价税合计",
      "备注",
      "审计说明",
      "源文件名"
    ];

    var lines = [headers.map(csvCell).join(",")];
    rowsToExport.forEach(function (r) {
      var status = r.parseError
        ? "解析失败"
        : r.isDuplicate
        ? "重复发票"
        : r.mathMismatch
        ? "价税不平"
        : r.buyerMismatch
        ? "抬头不符"
        : "正常";

      var row = [
        status,
        r.invoiceType,
        r.invoiceNumber ? "\t" + r.invoiceNumber : "",
        r.issueDate,
        r.sellerName,
        r.sellerTaxId ? "\t" + r.sellerTaxId : "",
        r.buyerName,
        r.buyerTaxId ? "\t" + r.buyerTaxId : "",
        r.mainItemName,
        r.amountExclTax.toFixed(2),
        r.taxAmount.toFixed(2),
        r.totalAmount.toFixed(2),
        r.remarks,
        r.auditMessages.join("；"),
        r.fileName
      ];
      lines.push(row.map(csvCell).join(","));
    });

    // UTF-8 BOM (\uFEFF) ensures Windows Excel opens Chinese characters cleanly
    var csvContent = "\uFEFF" + lines.join("\r\n");
    var blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    var today = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    a.href = url;
    a.download = "数电票解析台账_" + today + ".csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);

    window.showStudioToast("已导出 " + rowsToExport.length + " 条记录（UTF-8-SIG Excel 兼容格式）");
  }

  // --------------------------------------------------------------------------
  // Event Wiring
  // --------------------------------------------------------------------------
  btnSelect.addEventListener("click", function (e) {
    e.stopPropagation();
    fileInput.value = "";
    fileInput.click();
  });

  btnLoadSamples.addEventListener("click", function (e) {
    e.stopPropagation();
    loadSampleInvoices();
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
    handleFiles(fileInput.files);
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
    if (e.dataTransfer && e.dataTransfer.files) {
      handleFiles(e.dataTransfer.files);
    }
  });

  document.querySelectorAll(".filter-pill").forEach(function (pill) {
    pill.addEventListener("click", function () {
      document.querySelectorAll(".filter-pill").forEach(function (p) {
        p.classList.remove("is-active");
      });
      pill.classList.add("is-active");
      activeFilter = pill.getAttribute("data-filter") || "all";
      render();
    });
  });

  buyerCheckInput.addEventListener("input", render);
  searchInput.addEventListener("input", render);
  btnExportCsv.addEventListener("click", exportCsv);

  btnClearAll.addEventListener("click", function () {
    records = [];
    render();
    window.showStudioToast("已清空列表");
  });

  tbody.addEventListener("click", function (e) {
    var detailBtn = e.target.closest("[data-detail-id]");
    if (detailBtn) {
      openDetailModal(parseInt(detailBtn.getAttribute("data-detail-id"), 10));
      return;
    }
    var removeBtn = e.target.closest("[data-remove-id]");
    if (removeBtn) {
      var rid = parseInt(removeBtn.getAttribute("data-remove-id"), 10);
      records = records.filter(function (x) {
        return x.id !== rid;
      });
      render();
    }
  });
})();
