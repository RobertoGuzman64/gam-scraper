import { isGamHttpsUrl } from "../../../../shared/gam-domain.js";
import { applyDocumentedTechnicalEvidence } from "../../../technical/evidence/documented-technical-evidence.js";
import type { ProductRecord, SpecsMap } from "../../../../contracts/catalog.js";
import type { TechnicalRecoveryObservation } from "../../../provenance/technical-recovery-observation.js";

type DocumentedGamUnit = {
  readonly fingerprint: string;
  readonly brand: string | null;
  readonly model: string | null;
  readonly categoryKey: string;
  readonly source: string;
  readonly specifications: Readonly<SpecsMap>;
};

const documentedUnits: Readonly<Record<string, DocumentedGamUnit>> = {
  "211": {
    "fingerprint": "b2836818c3f636d12aefe1cae90dbb0108df08203655efb4a78c8250cf7a4913",
    "brand": "LOGITRANS",
    "model": "ELFRA/SELFRA",
    "categoryKey": "otros-nuevos",
    "source": "https://logitrans.com/rotator-with-adjustable-box-holders/",
    "specifications": {
      "Anchura de caja admitida": "800–1200 mm",
      "Inclinación de cajas": "Hasta 180°",
      "Velocidad de volteo": "Regulable"
    }
  },
  "212": {
    "fingerprint": "e59607768ea700d0ceb4a25cc934a615e4b78b0eed3e1994dc7746fe794ac0aa",
    "brand": "LOGITRANS",
    "model": "ELFR/SELFR",
    "categoryKey": "otros-nuevos",
    "source": "https://logitrans.com/rotator-with-non-adjustable-box-holders/",
    "specifications": {
      "Inclinación de cajas": "Hasta 180°",
      "Soportes de caja": "Fijos, sin regulación de anchura",
      "Soportes necesarios para más de 500 kg": "Dos"
    }
  },
  "213": {
    "fingerprint": "8120fe449e4e42e1a39016672b247a59879116cf798174995a1dbdbbabf69981",
    "brand": "LOGITRANS",
    "model": "ELFR",
    "categoryKey": "otros-nuevos",
    "source": "https://online.gamrentals.com/es/volteadores-logitrans/213-volteador-multifuncion-logitrans-elfr",
    "specifications": {
      "Grado de inclinación": "Regulable",
      "Velocidad de volteo": "Regulable",
      "Control de aceleración y deceleración": "Progresivo",
      "Parada de inclinación": "Automática en posición neutra"
    }
  },
  "218": {
    "fingerprint": "ab41f11c03d85128a70c435b44ec13a3c8300d4929306933c294d1b89ace5f76",
    "brand": "LOGITRANS",
    "model": "Logiflex M",
    "categoryKey": "apiladores-nuevos",
    "source": "https://logitrans.com/manual-logiflex-stacker-lf/",
    "specifications": {
      "Propulsión": "Manual",
      "Accionamiento de elevación": "Hidráulico manual",
      "Freno de estacionamiento": "Incorporado"
    }
  },
  "219": {
    "fingerprint": "7b25363e6d2bc0c9fc352bbfd77828b6d8fffdf121f0bccdb58c5b898779b25c",
    "brand": "LOGITRANS",
    "model": "Logiflex MS",
    "categoryKey": "apiladores-nuevos",
    "source": "https://logitrans.com/US/manual-logiflex-stacker-with-straddle-legs-lfs/",
    "specifications": {
      "Propulsión": "Manual",
      "Accionamiento de elevación": "Hidráulico manual",
      "Patas envolventes": "Para palés cerrados"
    }
  },
  "235": {
    "fingerprint": "25e513603b77717dd4d2eed5cdc098fd2dce4757540f755f54e4f4c7d7b950c6",
    "brand": "LOGITRANS",
    "model": "Panther",
    "categoryKey": "marcas-nuevas",
    "source": "https://logitrans.com/panther-manual-pallet-truck/",
    "specifications": {
      "Propulsión": "Manual",
      "Descenso de carga": "Controlado",
      "Ensayo de durabilidad": "Hasta 46.000 elevaciones"
    }
  },
  "237": {
    "fingerprint": "a6bc248ebe267636c389795968267cb53f8da60fc427bea457cd75594a7d7883",
    "brand": "LOGITRANS",
    "model": "Panther Flex",
    "categoryKey": "marcas-nuevas",
    "source": "https://logitrans.com/panther-manual-pallet-truck/",
    "specifications": {
      "Propulsión": "Manual",
      "Elevación": "Hidráulica manual",
      "Descenso de carga": "Controlado"
    }
  },
  "239": {
    "fingerprint": "0061c74fc042246d5a25a0cb0bbd0fe6b87e20525ea368dd2afc5aab6367240a",
    "brand": "LOGITRANS",
    "model": "LogiQ 200/300",
    "categoryKey": "marcas-nuevas",
    "source": "https://logitrans.com/logiq-200-quarter-pallet-lifter/",
    "specifications": {
      "Longitud de horquillas": "600 mm",
      "Altura mínima de horquillas": "85 mm",
      "Propulsión": "Manual"
    }
  },
  "241": {
    "fingerprint": "7faf8231b080dc20dab2f877f2f05997519e7b596f1794732f64638dbfcb5ca1",
    "brand": "LOGITRANS",
    "model": "Panther Inox",
    "categoryKey": "marcas-nuevas",
    "source": "https://online.gamrentals.com/es/transpaletas-logitrans/241-transpaleta-manual-2000-kg-logitrans-panther-inoxidable-parcial",
    "specifications": {
      "Chasis": "Resistente a ácidos",
      "Timón y grupo de elevación": "Acero inoxidable",
      "Acabado de bomba": "Cromado"
    }
  },
  "242": {
    "fingerprint": "fdaf3c067f6754c1a4891a76a8c989073f094001c6bedc2666e80813666639ea",
    "brand": "LOGITRANS",
    "model": "Panther Inox Plus",
    "categoryKey": "marcas-nuevas",
    "source": "https://logitrans.com/panther-manual-pallet-truck-inox-plus-pip/",
    "specifications": {
      "Chasis": "Resistente a ácidos",
      "Timón y componentes de elevación": "Acero inoxidable",
      "Construcción de horquillas": "Cerradas"
    }
  },
  "243": {
    "fingerprint": "56b66df068fa6a9e6386dda9e4097442142fed8ec5403e6f043d7b3ce5b96c67",
    "brand": "LOGITRANS",
    "model": "HLI",
    "categoryKey": "marcas-nuevas",
    "source": "https://logitrans.com/stainless-steel-highlifters/",
    "specifications": {
      "Accionamiento de elevación": "Manual",
      "Timón y bomba de pistones": "Acero inoxidable",
      "Ruedas de carga": "Tándem"
    }
  },
  "244": {
    "fingerprint": "e6f5d4c9e36cb3b493d0654c151b1a9830f209a4de63a64eb9ac84c5cf40ba82",
    "brand": "LOGITRANS",
    "model": "HLI Plus",
    "categoryKey": "marcas-nuevas",
    "source": "https://logitrans.com/manual-highlifter-inox-plus-hlip/",
    "specifications": {
      "Accionamiento de elevación": "Manual",
      "Timón y bomba de pistones": "Acero inoxidable",
      "Restantes componentes exteriores": "Recubrimiento cromado"
    }
  },
  "297": {
    "fingerprint": "bfb50593f042d8d653fc8c45ef36079f4d75e8c7ac187891910e219181566d19",
    "brand": "TECNA",
    "model": "E-Frame Simple",
    "categoryKey": "marcas-nuevas",
    "source": "https://www.tecnacar.com/soluciones-logisticas",
    "specifications": {
      "Configuración de remolque": "Madre-hija",
      "Número de plataformas de carga": "1",
      "Transporte del carro": "Sin contacto con el suelo"
    }
  },
  "298": {
    "fingerprint": "ef65b185e615fcb20da387a59229622ecaacc78f7ca430e384cc33972367a265",
    "brand": "TECNA",
    "model": "E-Frame Doble",
    "categoryKey": "marcas-nuevas",
    "source": "https://www.tecnacar.com/soluciones-logisticas",
    "specifications": {
      "Configuración de remolque": "Madre-hija",
      "Plataformas de elevación": "2, hidráulicas",
      "Transporte de los carros": "Sin contacto con el suelo"
    }
  },
  "299": {
    "fingerprint": "a87b06d501c755a79972a9113b515ecf58ddfe56340f3dc28de6fd110f19f9a6",
    "brand": "TECNA",
    "model": "R-Portal",
    "categoryKey": "marcas-nuevas",
    "source": "https://www.tecnacar.com/soluciones-logisticas",
    "specifications": {
      "Carga y descarga": "Por ambos laterales",
      "Bloqueo del carro": "Integrado",
      "Transporte de plataforma rodante": "Sobre sus propias ruedas"
    }
  },
  "4814": {
    "fingerprint": "5a3a7cbe9b43ff651ea4303e83f5131905afec1d1f3dd3e017607061a457bbd3",
    "brand": "XCMG",
    "model": "XT3207KH",
    "categoryKey": "otros-nuevos",
    "source": "https://vertikal.net/en/pdf/78085/1beac504/ca_2025_8_p24-39.pdf",
    "specifications": {
      "Tracción": "4×4",
      "Tipo de motor": "Diésel"
    }
  },
  "4817": {
    "fingerprint": "2a48c87df954a18eb819a558d3408aebd2c853eafcd2e79631a40e9b689ff8f4",
    "brand": "XCMG",
    "model": "XT4014KH",
    "categoryKey": "otros-nuevos",
    "source": "https://xcmguk.com/product/xt4014kh15/",
    "specifications": {
      "Tracción": "4×4",
      "Potencia nominal del motor": "74 kW"
    }
  },
  "4819": {
    "fingerprint": "5048e45c9acfce3ca5fa5ee120e6508d4461ec82d02c023190b397ee9d4287ff",
    "brand": "XCMG",
    "model": "XT4018KH",
    "categoryKey": "otros-nuevos",
    "source": "https://targoncatrade.hu/uploads/products/xt4018kh-1738823693.pdf",
    "specifications": {
      "Tracción": "4×4",
      "Capacidad a máxima altura de elevación": "2500 kg"
    }
  },
  "4031": {
    "fingerprint": "c0207013b35a74be95e32057b16398ba23bb98d9b6b1b99fae24311913043a95",
    "brand": "Tennant",
    "model": "BCS S20 Batería",
    "categoryKey": "limpieza-barredoras",
    "source": "https://www.tennantco.com/content/dam/tennant/tennantco/products/machines/sweeper%20riders/S20/s20-specifications-battery-en-noam.pdf",
    "specifications": {
      "Capacidad de tolva": "310 l",
      "Longitud del cepillo principal": "910 mm"
    }
  },
  "4040": {
    "fingerprint": "7d5ac3789aedc2322c126dd825922e594a16ff33aaf0dc4aaea352c44eff8709",
    "brand": "Tennant",
    "model": "APL V-WD-72",
    "categoryKey": "marcas-nuevas",
    "source": "https://www.tennantco.com/es_es/1/machines/vacuums/product.v-wd-72.aspirador-h%C3%BAmedo-seco.1244340.html",
    "specifications": {
      "Capacidad del depósito": "72 l",
      "Longitud de cable de alimentación": "8,5 m",
      "Motores de aspiración": "3 independientes"
    }
  }
};

export const recoverGamDocumentedHandlingAndIndustrialSpecs = (record: ProductRecord, specs: SpecsMap, observe?: TechnicalRecoveryObservation): SpecsMap =>
  applyDocumentedTechnicalEvidence(record, specs, documentedUnits, { providerId: "gam", isEligible: (value) => isGamHttpsUrl(value.url), requiredCondition: "Nuevo" }, observe, "src/preparation/gam/technical/models/documented-handling-and-industrial-specs.ts");
