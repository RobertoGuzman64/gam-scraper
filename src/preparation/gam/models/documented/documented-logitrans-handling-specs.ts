import { isGamSpanishUrl } from "../../../../shared/gam-domain.js";
import { createHash } from "node:crypto";
import type { ProductRecord, SpecsMap } from "../../../../contracts/catalog.js";
import type { TechnicalRecoveryObservation } from "../../../provenance/technical-recovery-observation.js";
import { observeDocumentedTechnicalAddition } from "../../../technical/evidence/documented-technical-evidence.js";

type DocumentedLogitransUnit = {
  readonly fingerprint: string;
  readonly brand: string;
  readonly model: string;
  readonly categoryKey: string;
  readonly source: string;
  readonly specifications: Readonly<SpecsMap>;
};

const documentedUnits: Readonly<Record<string, DocumentedLogitransUnit>> = {
  "220": {
    "fingerprint": "f720c0bf147da82b6db05163a42d8229c53333cb78a39420a51caa53a1931e05",
    "brand": "LOGITRANS",
    "model": "Logiflex SE",
    "categoryKey": "apiladores-nuevos",
    "source": "https://logitrans.com/electric-logiflex-stacker-elf/",
    "specifications": {
      "Propulsión": "Manual",
      "Dirección": "Asistida en ambas ruedas"
    }
  },
  "221": {
    "fingerprint": "802b474ccd5ad0f2762a10fc578e546b28e50f77ccf285d95a6c3e9bef75ccc0",
    "brand": "LOGITRANS",
    "model": "Logiflex SE-ARTICULADAS",
    "categoryKey": "apiladores-nuevos",
    "source": "https://logitrans.com/electric-logiflex-stacker-with-straddle-legs-elfs/",
    "specifications": {
      "Propulsión": "Manual",
      "Dirección": "Asistida en ambas ruedas"
    }
  },
  "222": {
    "fingerprint": "40b6ca7efc60c07b22526f5709049b82e0e20886827b815019d772ae2c015293",
    "brand": "LOGITRANS",
    "model": "Self Maxi",
    "categoryKey": "apiladores-nuevos",
    "source": "https://logitrans.com/fully-powered-logiflex-stacker-self-maxi/",
    "specifications": {
      "Controlador de tracción": "Curtis (CA)",
      "Conducción con timón vertical": "Permitida"
    }
  },
  "223": {
    "fingerprint": "5e42ffeea2180fa7d1ed3738935f8eaaa73df1ce804e8f498e367f89fd5a483d",
    "brand": "LOGITRANS",
    "model": "Self Maxi S",
    "categoryKey": "apiladores-nuevos",
    "source": "https://logitrans.com/fully-powered-logiflex-stacker-with-straddle-legs-selfs-maxi/",
    "specifications": {
      "Controlador de tracción": "Curtis (CA)",
      "Conducción con timón vertical": "Permitida"
    }
  },
  "224": {
    "fingerprint": "f74d4193d80af50ad243cc420e88afe8a52936707c6cdbc5782e7ad9fadfa64b",
    "brand": "LOGITRANS",
    "model": "Self Mini",
    "categoryKey": "apiladores-nuevos",
    "source": "https://logitrans.com/fully-powered-logiflex-stacker-mini-self-mini/",
    "specifications": {
      "Controlador de tracción": "Curtis (CA)",
      "Conducción con timón vertical": "Permitida"
    }
  },
  "225": {
    "fingerprint": "b032fbc2a12965b479659be57879556a1cb47f6bad6bffd33ec2f035985cb511",
    "brand": "LOGITRANS",
    "model": "Self Mini S",
    "categoryKey": "apiladores-nuevos",
    "source": "https://logitrans.com/fully-powered-logiflex-stacker-mini-self-mini/",
    "specifications": {
      "Controlador de tracción": "Curtis (CA)",
      "Conducción con timón vertical": "Permitida"
    }
  },
  "226": {
    "fingerprint": "c3c8e0d548f5345bed3c2edf8f606df0ee4ff5c1e3cab245c528ad750d2ad44d",
    "brand": "LOGITRANS",
    "model": "HSI HSSI",
    "categoryKey": "apiladores-nuevos",
    "source": "https://logitrans.com/manual-logiflex-stacker-inox-hsi-and-manual-logiflex-stacker-with-straddle-legs-inox-hssi/",
    "specifications": {
      "Material del chasis de horquillas": "Acero inoxidable AISI 316L",
      "Configuración de horquillas": "Cerradas",
      "Accionamiento de elevación": "Manual"
    }
  },
  "227": {
    "fingerprint": "4661df6e6b061ba8b5bddd7a45acfa26edc9caa03260672ea8a0bb40c92339c0",
    "brand": "LOGITRANS",
    "model": "EHSI",
    "categoryKey": "apiladores-nuevos",
    "source": "https://logitrans.com/electric-logiflex-stacker-inox-ehsi/",
    "specifications": {
      "Material del chasis de horquillas": "Acero inoxidable AISI 316L",
      "Configuración de horquillas": "Cerradas",
      "Accionamiento de elevación": "Eléctrico"
    }
  },
  "228": {
    "fingerprint": "b0d8fc7acd9fcba17b8b9fa58f72fbdb663510593b79613fdf02d0521645a924",
    "brand": "LOGITRANS",
    "model": "EHSS",
    "categoryKey": "apiladores-nuevos",
    "source": "https://logitrans.com/electric-logiflex-stacker-with-straddle-legs-inox-ehssi/",
    "specifications": {
      "Material del chasis de horquillas": "Acero inoxidable AISI 316L",
      "Configuración de horquillas": "Cerradas",
      "Accionamiento de elevación": "Eléctrico"
    }
  },
  "229": {
    "fingerprint": "e6cff00ae5afee4f14e6acf92212877f1623c2708412206992526daa105402e2",
    "brand": "LOGITRANS",
    "model": "HL",
    "categoryKey": "marcas-nuevas",
    "source": "https://logitrans.com/electric-highlifter-ehl/",
    "specifications": {
      "Altura máxima de elevación": "800 mm",
      "Capacidad de carga a más de 470 mm": "1000 kg",
      "Configuración de ruedas de carga": "Tándem"
    }
  },
  "230": {
    "fingerprint": "b8f0a9641b12f12e46ea59a40b69832a57b5f5ccec2d71de74f0261f07ce6a79",
    "brand": "LOGITRANS",
    "model": "EHL",
    "categoryKey": "marcas-nuevas",
    "source": "https://logitrans.com/electric-highlifter-ehl/",
    "specifications": {
      "Altura máxima de elevación": "800 mm",
      "Capacidad de carga a más de 470 mm": "1000 kg"
    }
  },
  "231": {
    "fingerprint": "2ad4f39f7b770a8abbf260d1c2cd80cd8818d67e1623934b06c6925d86eb448f",
    "brand": "LOGITRANS",
    "model": "Logitilt LT",
    "categoryKey": "marcas-nuevas",
    "source": "https://logitrans.com/electric-logitilt/",
    "specifications": {
      "Recorrido de elevación": "275 mm",
      "Altura de trabajo con caja inclinada": "750–950 mm"
    }
  },
  "232": {
    "fingerprint": "a3f99eecb17b4a5457bc1244a02efe1d87fad4f0838aca4f77b0c0749b4fbf51",
    "brand": "LOGITRANS",
    "model": "Logitilt LTS",
    "categoryKey": "marcas-nuevas",
    "source": "https://logitrans.com/electric-logitilt-with-straddle-legs/",
    "specifications": {
      "Recorrido de elevación": "275 mm",
      "Altura de trabajo con caja inclinada": "750–950 mm"
    }
  },
  "233": {
    "fingerprint": "a9e9efc20470513d52fe356091fb910370950e15fcc9e2fa5ba8ec123e489494",
    "brand": "LOGITRANS",
    "model": "Panther Maxi",
    "categoryKey": "marcas-nuevas",
    "source": "https://logitrans.com/solutions/pallet-tansportation/panther-maxi-fully-powered-pallet-truck/",
    "specifications": {
      "Controlador de tracción": "Curtis ACF2C",
      "Conducción con timón vertical": "Permitida"
    }
  },
  "234": {
    "fingerprint": "fe294bbab309b0dd09efd672f96cfdde4f1e6050355a1f57b12d12e484ec6d94",
    "brand": "LOGITRANS",
    "model": "Mover",
    "categoryKey": "marcas-nuevas",
    "source": "https://logitrans.com/media/3839/lm1500_us_72_v2.pdf",
    "specifications": {
      "Acceso del operador": "Mediante código PIN",
      "Panel de control": "Pantalla LCD con estado de batería"
    }
  },
  "236": {
    "fingerprint": "115d871d0a7d5c8487daefc373e1ef03b5d7206cfdf4f27f1adc918712432fd6",
    "brand": "LOGITRANS",
    "model": "Panther Silent",
    "categoryKey": "marcas-nuevas",
    "source": "https://logitrans.com/US/panther-silent-manual-pallet-truck/",
    "specifications": {
      "Nivel sonoro de desplazamiento": "Inferior a 60 dB(A)",
      "Material de ruedas": "Caucho blando",
      "Sistema de elevación": "Elevación rápida permanente"
    }
  },
  "238": {
    "fingerprint": "801521eb780b21b7af03def364f9785e349428897ee35382bee813f3eb14b1ff",
    "brand": "LOGITRANS",
    "model": "WSP 2200",
    "categoryKey": "marcas-nuevas",
    "source": "https://logitrans.com/US/weighing-scale-pallet-truck-wsp-2200/",
    "specifications": {
      "Precisión del sistema de pesaje": "99,95 %",
      "Células de pesaje": "4",
      "Protección de las células de carga": "IP68"
    }
  },
  "240": {
    "fingerprint": "105b8d423ea538ec88215c1b4c708df11a63e75f42209cf4931fc65e2db954f5",
    "brand": "LOGITRANS",
    "model": "Logitilt LTI",
    "categoryKey": "marcas-nuevas",
    "source": "https://logitrans.com/electric-logitilt-inox-lti/",
    "specifications": {
      "Recorrido de elevación": "275 mm",
      "Altura de trabajo con caja inclinada": "750–950 mm"
    }
  },
  "245": {
    "fingerprint": "d4c86325a1f2ed6e146367cae8685126c3da4abdb8be964ea564068d99119efa",
    "brand": "LOGITRANS",
    "model": "EHLI",
    "categoryKey": "marcas-nuevas",
    "source": "https://logitrans.com/media/6026/transpalette-haute-levee-inox-specs-et-key-sketches-umbraco.pdf",
    "specifications": {
      "Altura máxima de elevación": "800 mm",
      "Capacidad de carga a más de 470 mm": "1000 kg"
    }
  },
  "246": {
    "fingerprint": "93c962dc5b9091668f8bc50a6d351c0309118025354e9367f51dbfa709d82305",
    "brand": "LOGITRANS",
    "model": "EHLI Plus",
    "categoryKey": "marcas-nuevas",
    "source": "https://logitrans.com/media/6026/transpalette-haute-levee-inox-specs-et-key-sketches-umbraco.pdf",
    "specifications": {
      "Altura máxima de elevación": "800 mm",
      "Capacidad de carga a más de 470 mm": "1000 kg"
    }
  }
};

export const recoverGamDocumentedLogitransHandlingSpecs = (record: ProductRecord, specs: SpecsMap, observe?: TechnicalRecoveryObservation): SpecsMap => {
  if (record.providerId !== "gam" || record.condition !== "Nuevo" || !record.reference ||
    !isGamSpanishUrl(record.url) || !record.specs) return specs;
  const unit = documentedUnits[record.reference];
  if (!unit || record.categoryKey !== unit.categoryKey || record.brand !== unit.brand ||
    record.model !== unit.model || createHash("sha256").update(JSON.stringify(record)).digest("hex") !== unit.fingerprint ||
    Object.keys(unit.specifications).some((key) => key in specs)) return specs;
  const result = { ...specs, ...unit.specifications };
  observeDocumentedTechnicalAddition(record, specs, result, unit.source, "src/preparation/gam/technical/models/documented-logitrans-handling-specs.ts", observe);
  return result;
};
