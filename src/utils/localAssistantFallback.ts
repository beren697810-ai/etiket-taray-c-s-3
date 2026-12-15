import {
  BEVERAGE_PRODUCTS,
  BeverageProduct,
  E_CODE_DICTIONARY,
  ECodeInfo,
  getBeverageOverallTrafficLight,
  TRAFFIC_LIGHT_META,
} from "../data/etiketData";
import { ResolvedAssistantMode } from "../types";

function getExpertMechanismNote(code: string): string {
  switch (code) {
    case "E951":
      return "Aspartam (L-aspartil-L-fenilalanin metil ester) bağırsakta metanol, aspartik asit ve fenilalanine hidrolize olur. PKU hastalarında fenilalanin hidroksilaz (PAH) eksikliği nedeniyle birikim oluşur. EFSA tarafından belirlenen ADI değeri 40 mg/kg vücut ağırlığı/gün düzeyindedir.";
    case "E223":
      return "Sodyum metabisülfit sulu ortamda kükürt dioksit (SO₂) ve bisülfit iyonları açığa çıkararak enzimatik kararmayı ve mikrobiyal gelişimi inhibe eder. Sülfit duyarlılığı veya astımı olan kişilerde bronkospazm tetikleyebildiğinden AB (EC) No 1333/2008 ve TGK etiketleme kurallarına tabidir.";
    case "E200":
    case "E202":
      return "Sorbatlar pH < 6,5 aralığında dissosiye olmamış sorbik asit formuna geçerek küf ve maya hücre zarından içeri difüze olur ve hücre içi enzimleri inhibe eder (mikrobiyal inhibisyon). EFSA yeniden değerlendirmesinde grup ADI değeri 11 mg sorbik asit/kg vücut ağırlığı/gün olarak güncellenmiştir.";
    case "E211":
      return "Sodyum benzoat asidik ortamda (pH < 4,5) dissosiye olmamış benzoik aside dönüşerek mikrobiyal enerji metabolizmasını baskılar. Askorbik asit ile yüksek ısıda etkileşim riski formülasyon limitleriyle kontrol edilir; grup ADI değeri 5 mg/kg vücut ağırlığı/gün (benzoik asit eşdeğeri) olarak değerlendirilir.";
    case "E330":
    case "E296":
    case "E338":
      return "Asitlik düzenleyiciler pKa ve pH tamponlama kapasitesiyle içeceğin asiditesini stabilize eder. İçecek pH'ı diş minesi hidroksiapatit kritik demineralizasyon eşiği (~pH 5,5) altına indiğinde sık maruziyet mine erozyonunu artırabilir; E338 ayrıca inorganik fosfor yüküne katkı yapar (EFSA fosfat grup ADI: 40 mg fosfor/kg/gün).";
    case "E450":
    case "E452":
      return "Difosfatlar ve polifosfatlar su tutma ve şelatlama mekanizmasıyla çalışır. Doğal organik fosfattan farklı olarak inorganik fosfat katkıları bağırsaktan yüksek oranda emildiğinden KBH hastalarında serum fosfat yükü açısından önemlidir (EFSA toplam fosfat ADI: 40 mg P/kg/gün).";
    case "E627":
    case "E631":
      return "5'-ribonükleotid tuzları glutamat reseptörleriyle sinerjik tat artışı sağlar; metabolizmada pürin yolağı üzerinden hipoksantin/ksantin aracılığıyla ürik aside dönüştüğünden hiperürisemi ve gut hastalarında izlenmelidir.";
    case "E322":
    case "E471":
    case "E442":
    case "E476":
      return "Emülgatörler hidrofilik ve lipofilik grupları sayesinde yağ-su ara yüzey gerilimini düşürerek (HLB dengesi) faz ayrışmasını engeller. TGK ve EFSA değerlendirmelerine göre izin verilen kullanım koşullarında güvenlidir; E322 kaynağında soya/yumurta alerjeni bildirimine tabidir.";
    default:
      return "TGK Gıda Katkı Maddeleri Yönetmeliği, AB (EC) No 1333/2008 Tüzüğü ve EFSA / JECFA güvenlik değerlendirmeleri kapsamında tanımlanan kabul edilebilir günlük alım (ADI) ve teknolojik kullanım limitleri dahilinde değerlendirilir.";
  }
}

export function buildLocalAssistantReply(
  question: string,
  product?: BeverageProduct | null,
  customTitle?: string,
  customDesc?: string,
  resolvedMode: ResolvedAssistantMode = "simple"
): string {
  const q = question.toLowerCase();
  const matchedCodes = new Set<string>();

  const codeRegex = /\be\s?(\d{3}[a-z]?)\b/gi;
  let match: RegExpExecArray | null;
  while ((match = codeRegex.exec(question)) !== null) {
    const normalized = `E${match[1].toLowerCase()}`;
    const exactKey = Object.keys(E_CODE_DICTIONARY).find(
      (k) => k.toLowerCase() === normalized
    );
    if (exactKey) matchedCodes.add(exactKey);
  }

  for (const [code, info] of Object.entries(E_CODE_DICTIONARY)) {
    const cleanName = info.name.toLowerCase().split("(")[0].trim();
    if (cleanName.length >= 4 && q.includes(cleanName)) {
      matchedCodes.add(code);
    }
  }

  const lines: string[] = [];

  if (matchedCodes.size > 0) {
    Array.from(matchedCodes)
      .slice(0, 3)
      .forEach((code) => {
        const info: ECodeInfo = E_CODE_DICTIONARY[code];
        const meta = TRAFFIC_LIGHT_META[info.trafficLight];
        if (resolvedMode === "expert") {
          lines.push(`**${info.code} – ${info.name} | Uzman Değerlendirmesi (${meta.colorName} · ${meta.badgeLabel})**`);
          lines.push(`• **Teknolojik & Biyokimyasal Mekanizma:** ${getExpertMechanismNote(info.code)}`);
          lines.push(`• **Fonksiyon & Toksikolojik/Klinik Not:** ${info.whatItDoes} ${info.whatToWatchOutFor}`);
          lines.push(
            `• **Dayanak & Mevzuat Çerçevesi:** Türk Gıda Kodeksi (TGK) Gıda Katkı Maddeleri Yönetmeliği (T.C. Tarım ve Orman Bakanlığı GKGM), AB (EC) No 1333/2008 Tüzüğü, EFSA ve JECFA standartları.`
          );
        } else {
          lines.push(`**${info.code} – ${info.name} (${meta.colorName} · ${meta.badgeLabel})**`);
          lines.push(`• **Renk Nedeni:** ${info.trafficLightReason}`);
          lines.push(`• **Ne İşe Yarar?** ${info.whatItDoes}`);
          lines.push(`• **Besinsel Etkisi:** ${info.nutritionalImpact}`);
          lines.push(`• **Nelere Dikkat Edilmeli?** ${info.whatToWatchOutFor}`);
          if (info.comparisonNote) {
            lines.push(`• **Karşılaştırma Notu:** ${info.comparisonNote}`);
          }
        }
      });
  } else if (product) {
    const overall = getBeverageOverallTrafficLight(product);
    const overallMeta = TRAFFIC_LIGHT_META[overall.level];

    if (resolvedMode === "expert") {
      lines.push(
        `**${product.name} | Bilimsel & Mevzuat Özeti (${product.verificationStatus})**`
      );
      lines.push(
        `• **Genel Renk Sınıfı (${overallMeta.colorName} · ${overallMeta.badgeLabel}):** ${overall.reason}`
      );
      lines.push(
        `• **Besin & Kimyasal Profil (${product.servingLabel}):** ${product.nutrition
          .map((n) => `${n.label}: ${n.value}`)
          .join(" | ")}`
      );
      const allProductECodes = Array.from(
        new Set([...product.eCodes, ...(product.additionalECodes || [])])
      );
      if (allProductECodes.length > 0) {
        lines.push(
          `• **Katkı Maddesi Mekanizmaları:**\n${allProductECodes
            .slice(0, 5)
            .map((c) => `  - **${c}:** ${getExpertMechanismNote(c)}`)
            .join("\n")}`
        );
      }
      lines.push(
        `• **Mevzuat & Doğrulama:** Değerlendirmeler Türk Gıda Kodeksi (TGK), T.C. Tarım ve Orman Bakanlığı GKGM, EFSA, JECFA ve AB (EC) No 1333/2008 çerçevesine dayanır. Durum: **${product.verificationStatus}**${
          product.verificationStatus === "Ambalaj Kontrolü Gerekli"
            ? " (üretim partisine göre farklılık ihtimali nedeniyle fiziksel ambalaj doğrulanmalıdır)."
            : "."
        }`
      );
    } else if (q.includes("fenil") || q.includes("pku")) {
      lines.push(
        `**Fenilketonüri (PKU) Uyarısı Ne Demek?**\nAspartam (E951) içeren ürünlerde bu uyarı yasal olarak yer alır. Aspartam sindirildiğinde fenilalanin adlı amino asidi açığa çıkarır. PKU adlı nadir kalıtsal metabolizma hastalığı olan kişiler fenilalanini parçalayamadığı için bu ürünleri tüketmemelidir; bu nedenle **Kırmızı (Özel Dikkat)** rengini alır.`
      );
    } else if (q.includes("ambalaj") || q.includes("kontrol") || q.includes("hacim") || q.includes("barkod")) {
      lines.push(
        `**Ambalaj, Barkod & Etiket Kontrolü**\n${product.name} için üretim partisi, şişe boyutu ve güncel reçeteye göre barkodlar veya E-kodları değişebildiğinden satın alınan ürünün fiziksel etiketi esas alınmalıdır.${
          product.packVariants && product.packVariants.length > 0
            ? `\n\n• **Kayıtlı Hacimler:** ${product.packVariants
                .map(
                  (v) =>
                    `${v.volume} (${
                      v.barcodes.length > 0
                        ? v.barcodes.join(" / ")
                        : "Bu listede barkodu bulunmuyor / Doğrulanmadı"
                    })`
                )
                .join(", ")}`
            : ""
        }${product.verificationNote ? `\n\n${product.verificationNote}` : ""}`
      );
    } else {
      lines.push(`**${product.name}** (${overallMeta.colorName} · ${overallMeta.badgeLabel}): ${overall.reason}`);
      lines.push(
        `**Besin Değerleri (${product.servingLabel}):**\n${product.nutrition
          .map((n) => `• **${n.label}:** ${n.value}`)
          .join("\n")}`
      );
      if (product.precautions.length > 0) {
        lines.push(`**Nelere Dikkat Edilmeli?**\n• ${product.precautions.join("\n• ")}`);
      }
      if (product.nutritionalBenefits) {
        lines.push(`**Besinsel Faydaları:** ${product.nutritionalBenefits}`);
      }
      if (product.verificationBreakdown) {
        lines.push(
          `**Etiket Doğrulama Ayrımı:**\n• **Doğrulanmış:** ${product.verificationBreakdown.verified}\n• **Çeşide Bağlı:** ${product.verificationBreakdown.variantDependent}\n• **Doğrulanmamış Olası:** ${product.verificationBreakdown.unverifiedPossible}`
        );
      }
      if (product.additionalNotes && product.additionalNotes.length > 0) {
        lines.push(`**Ek Etiket & Parti Notları:**\n• ${product.additionalNotes.join("\n• ")}`);
      }
    }
  } else if (customTitle) {
    if (resolvedMode === "expert") {
      lines.push(
        `**${customTitle} | Uzman Modu Özeti**\nKayıtlı içerik: ${customDesc || "Detaylı içindekiler metni girilmemiş."}`
      );
      lines.push(
        `• **Dayanak:** Türk Gıda Kodeksi (TGK) Gıda Katkı Maddeleri Yönetmeliği, T.C. Tarım ve Orman Bakanlığı GKGM, EFSA ve JECFA değerlendirmeleri kapsamında E-kodu veya bileşen adını belirttiğinizde ADI ve biyokimyasal mekanizma detayı sunulur.`
      );
    } else {
      lines.push(
        `**${customTitle}** için kayıtlı not: ${customDesc || "Detaylı içindekiler metni girilmemiş."}`
      );
      lines.push(
        `Bir E-kodunu (örneğin E330, E951, E407) veya renk rozetinin nedenini sorarsanız sade dille 3 adımda açıklayabilirim.`
      );
    }
  } else {
    const sampleNames = BEVERAGE_PRODUCTS.slice(0, 4)
      .map((p) => p.name)
      .join(", ");
    lines.push(
      resolvedMode === "expert"
        ? `**Uzman Modu:** Merak ettiğiniz bir E-kodunu (ör. **E951**, **E223**, **E338**, **E450**) veya ürünü (ör. ${sampleNames}) yazın; biyokimyasal mekanizma, EFSA/JECFA ADI yaklaşımı ve TGK / (EC) 1333/2008 mevzuat çerçevesiyle açıklayayım.`
        : `Bir E-kodunun adını (ör. **E330**, **E951**, **E407**, **E202**) veya merak ettiğiniz bir ürünü (ör. ${sampleNames}) yazabilirsiniz.`
    );
  }

  lines.push(
    `\n_Not: Çevrimdışı rehber verisiyle yanıtlandı. Kişisel alerji veya özel sağlık durumlarınız için her zaman fiziksel ambalaj etiketini kontrol ediniz._`
  );

  return lines.join("\n\n");
}
