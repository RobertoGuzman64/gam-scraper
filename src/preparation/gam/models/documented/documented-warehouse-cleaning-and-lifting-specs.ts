import { isGamSpanishUrl } from "../../../../shared/gam-domain.js";
import { createHash } from "node:crypto";
import type { ProductRecord, SpecsMap } from "../../../../contracts/catalog.js";
import type { TechnicalRecoveryObservation } from "../../../provenance/technical-recovery-observation.js";
import { observeDocumentedTechnicalAddition } from "../../../technical/evidence/documented-technical-evidence.js";

type DocumentedGamUnit = {
  readonly fingerprint: string;
  readonly brand: string | null;
  readonly model: string | null;
  readonly categoryKey: string;
  readonly source: string;
  readonly specifications: Readonly<SpecsMap>;
};

const documentedUnits: Readonly<Record<string, DocumentedGamUnit>> = {
  "1894": {
    "fingerprint": "3d08881089a8525480da5d6e2ec988c2adda4893661814346613246b8fc9f13e",
    "brand": "TECNA",
    "model": "VTA 450",
    "categoryKey": "otros-nuevos",
    "source": "https://online.gamrentals.com/es/tractores-electricos-de-arrastre-tecnacar/1894-tractor-electrico-de-arrastre-tecnacar-vta-450",
    "specifications": {
      "Control de tracción": "TCS",
      "Sistema antivuelco": "ACS"
    }
  },
  "2185": {
    "fingerprint": "93cbdea6ee04c019281b9211da4f83e129e861a76d967771eb3efa09ec6a3258",
    "brand": "HYSTER",
    "model": "LO1.2C",
    "categoryKey": "carretillas-nuevas",
    "source": "https://online.gamrentals.com/ma/preparateurs-de-commandes/2185-preparateur-de-commandes-a-contrepoids-lo12c",
    "specifications": {
      "Velocidad máxima de desplazamiento": "9,6 km/h",
      "Dirección": "Eléctrica"
    }
  },
  "2266": {
    "fingerprint": "9b02b1852f378c3aaa52860e199723f3264b6dc9de9cc63e9ebff7df66705fcc",
    "brand": "YALE",
    "model": "MTC15",
    "categoryKey": "carretillas-nuevas",
    "source": "https://www.yale.com/es-es/emea/carretillas-para-pasillos-muy-estrechos-vna/mtc10-15/",
    "specifications": {
      "Rotación del cabezal trilateral": "180°"
    }
  },
  "2738": {
    "fingerprint": "a4563b246b3ded80270bf75bf3d4ef91207774bfbe684fd5b017041f17a8d3af",
    "brand": null,
    "model": "TT30K",
    "categoryKey": "marcas-nuevas",
    "source": "https://online.gamrentals.com/es/bts/2738-trailercaddy-terminal-tractor",
    "specifications": {
      "Alimentación": "Batería"
    }
  },
  "171": {
    "fingerprint": "82b17db486c1984ff8479e84c8f14af6c7afdc9078701486e0655915d16ff96e",
    "brand": null,
    "model": "T16",
    "categoryKey": "limpieza-fregadoras",
    "source": "https://www.tennantco.com/en_eu/1/machines/scrubbers/product.m-t16.html",
    "specifications": {
      "Depósito de agua limpia estándar": "190 L",
      "Depósito de recuperación": "225 L",
      "Anchura de la boquilla de aspiración": "1065 mm"
    }
  },
  "4013": {
    "fingerprint": "9434f01e55890931cc9bc2f70c6b1bcd3deb4477f18c3e919c6f218df4d84703",
    "brand": "Tennant",
    "model": "FCS T16 D",
    "categoryKey": "limpieza-fregadoras",
    "source": "https://www.tennantco.com/en_eu/1/machines/scrubbers/product.m-t16.html",
    "specifications": {
      "Depósito de recuperación": "225 l",
      "Alimentación": "Batería"
    }
  },
  "4014": {
    "fingerprint": "adfd8459b887ee1820c7f4a8fb7f5b635f5fef7501611905e72484111159922e",
    "brand": "Tennant",
    "model": "FCS T16 C",
    "categoryKey": "limpieza-fregadoras",
    "source": "https://www.tennantco.com/en_eu/1/machines/scrubbers/product.m-t16.html",
    "specifications": {
      "Depósito de recuperación": "225 l",
      "Alimentación": "Batería"
    }
  },
  "4018": {
    "fingerprint": "5eb074c29d05b1c58e08a5dee71915007b2d2b0c602e7690f810fab66dd84c4b",
    "brand": "Tennant",
    "model": "T20",
    "categoryKey": "limpieza-fregadoras",
    "source": "https://www.tennantco.com/en_us/1/machines/scrubbers/product.t20.industrial-ride-on-floor-scrubber.2000072.html",
    "specifications": {
      "Depósito de solución": "303 l"
    }
  },
  "4028": {
    "fingerprint": "a5d1fca9d3edb839d8dce84854b352dee4560c1861c40036df98199df5b928a0",
    "brand": "Tennant",
    "model": "BCS 6100",
    "categoryKey": "limpieza-fregadoras",
    "source": "https://www.tennantco.com/en_us/1/machines/sweepers/product.6100.sweeper-rider-6100.2000076.html",
    "specifications": {
      "Capacidad volumétrica de tolva": "85 l",
      "Longitud del cepillo principal": "560 mm"
    }
  },
  "4657": {
    "fingerprint": "573711671af7bdf70dfc1376c1ba59a834573a54a7ac144d09734eca7ae22bff",
    "brand": "CTE",
    "model": "TRACCESS 170E",
    "categoryKey": "elevacion-nueva",
    "source": "https://cpslift.com/access-platforms/cte-traccess-platforms/traccess-170-e/",
    "specifications": {
      "Alcance horizontal": "7,5 m",
      "Rotación de torreta": "330°"
    }
  },
  "4659": {
    "fingerprint": "0a21b1be39b142003d1d93a461afc135496936e583a16b5470ab3ac4b00c37bb",
    "brand": "CTE",
    "model": "TRACCESS 230",
    "categoryKey": "elevacion-nueva",
    "source": "https://cpslift.com/access-platforms/cte-traccess-platforms/traccess-230/",
    "specifications": {
      "Alcance horizontal": "12 m",
      "Anchura en transporte": "780 mm"
    }
  },
  "4661": {
    "fingerprint": "c26bae8357aec38326e0cdd25582aa2e9fde3d501f328465d5e50b48ed243505",
    "brand": "CTE",
    "model": "ZED 21.3 JHV",
    "categoryKey": "elevacion-nueva",
    "source": "https://www.afi-rentals.co.uk/news/wilson-access-continues-fleet-investment-with-four-new-cte-zed-213-jhv-truck-mounts",
    "specifications": {
      "Alcance horizontal": "10 m"
    }
  },
  "4845": {
    "fingerprint": "1eda224b1c9a6dac8b602bf1645510e3df6efb020f9cbccb362e855130fdba24",
    "brand": "CTE",
    "model": "B-LIFT 18 HD FIB AIS",
    "categoryKey": "elevacion-nueva",
    "source": "https://online.gamrentals.com/es/cte/4845-b-lift-18-hd-fib-ais",
    "specifications": {
      "Alcance horizontal": "12,5 m",
      "Aislamiento eléctrico del brazo": "Hasta 1000 V"
    }
  },
  "6189": {
    "fingerprint": "36eea30a5b5647ddd20a21b72cf8f2c628b7625667af0007c8a3e979551064f5",
    "brand": null,
    "model": null,
    "categoryKey": "elevacion-nueva",
    "source": "https://ctelift.com/nuovi-prodotti-cte-2021/",
    "specifications": {
      "Altura sobre obstáculos": "10,5 m"
    }
  },
  "6190": {
    "fingerprint": "9151c7d4f0c74b2ed8c2459c7b4319e1d347ba4988c29385015065e4b1a087f5",
    "brand": null,
    "model": null,
    "categoryKey": "elevacion-nueva",
    "source": "https://www.ctelift.com/wp-content/uploads/2020/11/B-LIFT-27.2_2021-05_EN.pdf",
    "specifications": {
      "Altura de plataforma": "25 m"
    }
  },
  "6423": {
    "fingerprint": "b083cc43e05bf485f8c124979be8bf3b063f88c950c3258c7c24bb7f96b405b4",
    "brand": null,
    "model": "J3.0UTL",
    "categoryKey": "carretillas-nuevas",
    "source": "https://online.gamrentals.com/es/marcas/6423-carretilla-elevadora-electrica-hyster-j30utl",
    "specifications": {
      "Tecnología de batería": "Iones de litio"
    }
  },
  "6953": {
    "fingerprint": "96f1bf37a6c56e250fd862eb85b93636d7b54ecc0a45b3ccb537c790260df06e",
    "brand": "CTE",
    "model": "VJ12",
    "categoryKey": "elevacion-nueva",
    "source": "https://online.gamrentals.com/es/cte/6953-plataforma-sobre-furgon-cte-vj12",
    "specifications": {
      "Masa máxima autorizada del vehículo": "3500 kg"
    }
  },
  "6954": {
    "fingerprint": "f9c3dea6257da9e2a06270c1f21dd6b81ff524d565dc096335ac799b2fd12fb9",
    "brand": "CTE",
    "model": "VJ12 FIB",
    "categoryKey": "elevacion-nueva",
    "source": "https://online.gamrentals.com/es/cte/6954-plataforma-sobre-furgon-cte-vj12-fib",
    "specifications": {
      "Masa máxima autorizada del vehículo": "3500 kg",
      "Material de cesta": "Fibra"
    }
  },
  "72": {
    "fingerprint": "64c91d0dc6234b1196c06ee3f11ee19ec40e4bddf649e6e17b9b234150d5995e",
    "brand": "HYSTER",
    "model": "T7.0 HS3",
    "categoryKey": "marcas-nuevas",
    "source": "https://www.hyster.com/globalassets/coms/hyster/emea/documents/trucks-literature/tow-tractors/t7.0-8.0hs/t7.0-8.0-hs-a489-ss-02-2018-rev00-es.pdf",
    "specifications": {
      "Configuración de ruedas": "3 ruedas",
      "Tensión nominal de batería": "48 V",
      "Capacidad de arrastre": "7000 KG"
    }
  },
  "73": {
    "fingerprint": "fc9ee1f34dbc24da6445c2319c861da20d514f029c93e6f1a2fb9d2880759d1d",
    "brand": "HYSTER",
    "model": "T8.0HS4",
    "categoryKey": "marcas-nuevas",
    "source": "https://www.hyster.com/globalassets/coms/hyster/emea/documents/trucks-literature/tow-tractors/t7.0-8.0hs/t7.0-8.0-hs-a489-ss-02-2018-rev00-es.pdf",
    "specifications": {
      "Configuración de ruedas": "4 ruedas",
      "Tensión nominal de batería": "48 V",
      "Capacidad de arrastre": "8000 KG"
    }
  },
  "214": {
    "fingerprint": "b0b041574b7fc766546806f4a15b9f7efde23247c877bf639798b3561e29fb6b",
    "brand": "LOGITRANS",
    "model": "RR",
    "categoryKey": "otros-nuevos",
    "source": "https://logitrans.com/manual-reel-rotator/",
    "specifications": {
      "Diámetro admitido de bobina": "120–1270 mm",
      "Apertura máxima de brazos": "1300 mm",
      "Superficie de agarre": "Goma"
    }
  },
  "215": {
    "fingerprint": "7c738a1029ea5b906f6c8422492eedc4d4eb69ccadab5aa871ac714bdbdbb328",
    "brand": "LOGITRANS",
    "model": "RR S",
    "categoryKey": "otros-nuevos",
    "source": "https://logitrans.com/manual-reel-rotator/",
    "specifications": {
      "Diámetro admitido de bobina": "120–1270 mm",
      "Apertura máxima de brazos": "1300 mm",
      "Superficie de agarre": "Goma"
    }
  },
  "216": {
    "fingerprint": "edfaa91370f82da8710b48d4072e6492371eb80a38c6cffc0251a6d33ab73815",
    "brand": "LOGITRANS",
    "model": "RL 500",
    "categoryKey": "otros-nuevos",
    "source": "https://www.howardhandling.co.uk/logitrans-reel-loader-manual-reel-lifter-and-positioner-500kg-48",
    "specifications": {
      "Diámetro máximo de bobina": "1270 mm",
      "Anchura máxima de bobina": "520 mm",
      "Recorrido de elevación": "800 mm"
    }
  },
  "217": {
    "fingerprint": "75c46eb120ff4c4d0445f67f820faa9298e42f94bcf676fd212cee9b93efb799",
    "brand": "LOGITRANS",
    "model": "MDT",
    "categoryKey": "otros-nuevos",
    "source": "https://logitrans.com/multi-drum-turner/",
    "specifications": {
      "Rotación de bidón": "360°",
      "Diámetro admitido de bidón": "300–600 mm",
      "Material de bidón admitido": "Acero y plástico"
    }
  },
};

export const recoverGamDocumentedWarehouseCleaningAndLiftingSpecs = (record: ProductRecord, specs: SpecsMap, observe?: TechnicalRecoveryObservation): SpecsMap => {
  if (record.providerId !== "gam" || record.condition !== "Nuevo" || !record.reference ||
    !isGamSpanishUrl(record.url) || !record.specs) return specs;
  const unit = documentedUnits[record.reference];
  if (!unit || record.categoryKey !== unit.categoryKey || record.brand !== unit.brand ||
    record.model !== unit.model || createHash("sha256").update(JSON.stringify(record)).digest("hex") !== unit.fingerprint ||
    Object.keys(unit.specifications).some((key) => key in specs)) return specs;
  if ("Capacidad de arrastre" in unit.specifications &&
    "Capacidad de carga (kg)" in specs && /\btractor de arrastre\b/iu.test(record.title ?? "")) {
    const { ["Capacidad de carga (kg)"]: _mislabelledLoad, ...remaining } = specs;
    const result = { ...remaining, ...unit.specifications };
    observeDocumentedTechnicalAddition(record, specs, result, unit.source,
      "src/preparation/gam/technical/models/documented-warehouse-cleaning-and-lifting-specs.ts", observe);
    return result;
  }
  const result = { ...specs, ...unit.specifications };
  observeDocumentedTechnicalAddition(record, specs, result, unit.source,
    "src/preparation/gam/technical/models/documented-warehouse-cleaning-and-lifting-specs.ts", observe);
  return result;
};
