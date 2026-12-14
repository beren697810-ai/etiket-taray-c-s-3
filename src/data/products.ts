import { ProductMap } from "../types";

export const STORAGE_KEY = "market_urunleri_v1";
export const MAX_DESC_CHARS = 1000;

export const DEFAULT_PRODUCTS: ProductMap = {
  "8690000000017": {
    title: "Örnek Zeytinyağı 1L",
    desc: "Sızma zeytinyağı; salata ve kızartma dışı kullanım için not alındı. Soğuk sıkım, serbest yağ asitliği oleik asit cinsinden en fazla %0,8. Serin ve karanlık ortamda saklayınız.",
  },
  "8690504012345": {
    title: "Bitter Çikolatalı Tam Buğdaylı Bisküvi 130g",
    desc: "İçindekiler: Tam buğday unu (%42), bitter çikolata (%24) [şeker, kakao kitlesi, kakao yağı, emülgatör (soya lesitini E322), aroma verici (vanilin)], bitkisel yağ (palm), şeker, glikoz-fruktoz şurubu, kabartıcılar (sodyum hidrojen karbonat E500, amonyum hidrojen karbonat E503), tuz. Eser miktarda süt ve fındık içerebilir.",
  },
  "8690777008901": {
    title: "Probiyotik Çilekli Yoğurt 125g",
    desc: "İçindekiler: Pastörize inek sütü, çilek preparatı (%14) [çilek, şeker, modifiye mısır nişastası, kıvam arttırıcı (pektin E440), renklendirici (antosiyaninler E163), asitlik düzenleyici (sitrik asit E330)], süt proteini, yoğurt kültürü ve probiyotik kültürler (Bifidobacterium animalis, Lactobacillus acidophilus).",
  },
  "8690632004567": {
    title: "Doğal Zengin Mineralli Maden Suyu 200ml",
    desc: "Bileşimi (mg/L): Bikarbonat (HCO3) 1820, Sodyum (Na) 495, Kalsiyum (Ca) 142, Magnezyum (Mg) 68, Klorür (Cl) 84, Sülfat (SO4) 36, Florür (F) 0.9. Doğal karbondioksit ile gazlandırılmıştır.",
  },
};

export function loadProducts(): ProductMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_PRODUCTS));
      return { ...DEFAULT_PRODUCTS };
    }
    const parsed = JSON.parse(raw) as ProductMap;
    if (!parsed || typeof parsed !== "object") {
      return { ...DEFAULT_PRODUCTS };
    }
    return parsed;
  } catch {
    return { ...DEFAULT_PRODUCTS };
  }
}

export function saveProducts(products: ProductMap): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(products));
  } catch {
    // Ignore quota errors gracefully
  }
}
