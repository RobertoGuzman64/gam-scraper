import { isGamHttpsUrl } from "../../../../shared/gam-domain.js";
import { applyDocumentedTechnicalEvidence } from "../../../technical/evidence/documented-technical-evidence.js";
import type { ProductRecord, SpecsMap } from "../../../../contracts/catalog.js";
import type { TechnicalRecoveryObservation } from "../../../provenance/technical-recovery-observation.js";

type DocumentedUnit = {
  readonly fingerprint: string;
  readonly brand: string | null;
  readonly model: string | null;
  readonly categoryKey: string;
  readonly source: string;
  readonly specifications: Readonly<SpecsMap>;
};

const documentedUnits: Readonly<Record<string, DocumentedUnit>> = {
  "4029": {
    "fingerprint": "b22bd25dcc50956c9a805c52cf588effa8182e69cb43ce27013e03e36cb81199",
    "brand": "Tennant",
    "model": "BCS S16H Descarga alto",
    "categoryKey": "limpieza-barredoras",
    "source": "https://www.tennantco.com/content/dam/tennant/tennantco/products/machines/sweeper%20riders/s16/s16-specifications-en-emea.pdf",
    "specifications": {
      "Anchura del cepillo principal": "810 mm",
      "Anchura del cepillo lateral": "510 mm",
      "Capacidad de la tolva": "150 L",
      "Altura máxima de descarga de la tolva": "1570 mm"
    }
  },
  "3034": {
    "fingerprint": "d28725c8e266102a7e0e3abfd00a4327714aee6c7809af23ca982cc15cb3e1a8",
    "brand": "YALE",
    "model": "PLHP25",
    "categoryKey": "marcas-nuevas",
    "source": "https://www.briggsstore.co.uk/uploads/Yale_EN_PLHP25_standard_spec-sheet.pdf",
    "specifications": {
      "Centro de carga": "600 mm",
      "Elevación de las horquillas": "195 mm",
      "Peso de servicio": "60 kg"
    }
  },
  "171": {
    "fingerprint": "82b17db486c1984ff8479e84c8f14af6c7afdc9078701486e0655915d16ff96e",
    "brand": null,
    "model": "T16",
    "categoryKey": "limpieza-fregadoras",
    "source": "https://www.tennantco.com/en_eu/1/machines/scrubbers/product.t16.battery-ride-on-floor-scrubber.m-t16.html",
    "specifications": {
      "Depósito de agua limpia estándar": "190 L",
      "Depósito de recuperación": "225 L",
      "Anchura de la boquilla de aspiración": "1065 mm"
    }
  },
  "4683": {
    "fingerprint": "c9b2bb616eb4c196514091d592a6b5c516f75cd50e3a6c1c11b5f516cce5dc5a",
    "brand": "HELI",
    "model": "CPQYD25-RC1H",
    "categoryKey": "carretillas-nuevas",
    "source": "https://www.dlxforklift.com/wp-content/uploads/2025/12/DLX-Catalog-2024-Version-Gas-Forklift.pdf",
    "specifications": {
      "Centro de carga": "500 mm",
      "Distancia entre ejes": "1650 mm",
      "Anchura total del chasis": "1150 mm"
    }
  },
  "4691": {
    "fingerprint": "a5441782db6b322d1189e36185adb1ee464398a72656e96fa1be7e0aafecfed8",
    "brand": "HELI",
    "model": "CPQYD30-RC1H",
    "categoryKey": "carretillas-nuevas",
    "source": "https://www.dlxforklift.com/wp-content/uploads/2025/12/DLX-Catalog-2024-Version-Gas-Forklift.pdf",
    "specifications": {
      "Centro de carga": "500 mm",
      "Distancia entre ejes": "1700 mm",
      "Anchura total del chasis": "1225 mm"
    }
  },
  "6186": {
    "fingerprint": "cf6047d730f3b4b24f4e93c2a409adaf00646588168d526617a09783e069a5fb",
    "brand": null,
    "model": null,
    "categoryKey": "elevacion-nueva",
    "source": "https://ctelift.com/es/plataforma-montada-sobre-camion-dz24/",
    "specifications": {
      "Alcance lateral máximo": "12,70 m",
      "Altura máxima de cesta": "21,60 m",
      "Dimensiones de cesta": "1400 x 700 x 1100 mm"
    }
  },
  "6187": {
    "fingerprint": "2334916d57a27311e9c3741743df031641858d31f8bf497893c346f6d26998d4",
    "brand": null,
    "model": null,
    "categoryKey": "elevacion-nueva",
    "source": "https://ctelift.com/es/plataforma-montada-sobre-camion-b-lift18/",
    "specifications": {
      "Alcance lateral máximo": "10,50 m",
      "Altura máxima de cesta": "15,70 m",
      "Dimensiones de cesta": "1400 x 700 x 1100 mm"
    }
  },
  "6191": {
    "fingerprint": "07c01c8b4b181c3a351f4ba7a99cf290e54897fe99714e207cc5ce36ac239d21",
    "brand": null,
    "model": null,
    "categoryKey": "elevacion-nueva",
    "source": "https://ctelift.com/en/zed/",
    "specifications": {
      "Alcance lateral máximo": "10 m",
      "Altura aproximada de cesta": "19 m",
      "Dimensiones de cesta": "1400 x 700 x 1100 mm"
    }
  },
  "6192": {
    "fingerprint": "534531faec29fb27ad8f97f3f0f9a89b4836bfb2ab98828854675e81b0e827af",
    "brand": null,
    "model": null,
    "categoryKey": "elevacion-nueva",
    "source": "https://ctelift.com/en/zed/",
    "specifications": {
      "Alcance lateral máximo": "10 m",
      "Altura aproximada de cesta": "21 m",
      "Dimensiones de cesta": "1400 x 700 x 1100 mm"
    }
  },
  "6746": {
    "fingerprint": "9223ce4ddafa536c4cf3d72fcd4a9d52dbb4868853c6d679f45a0229c06f3786",
    "brand": null,
    "model": null,
    "categoryKey": "carretillas-nuevas",
    "source": "https://www.yale.com/es-es/emea/recogedoras-de-pedidos/mo10e-mo10-mo10s/",
    "specifications": {
      "Centro de carga": "600 mm",
      "Altura máxima de preparación": "4,8 m",
      "Accionamiento de traslación": "Eléctrico"
    }
  },
  "2365": {
    "fingerprint": "853af60e5dddbb17e5432fffb3dbf3344bb2be97fed086f856dd567fa4c210f2",
    "brand": "BRAVI",
    "model": "SOLO GYPS",
    "categoryKey": "marcas-nuevas",
    "source": "https://www.manualslib.com/manual/2589077/Bravi-Platforms-Solo-Gyps.html",
    "specifications": {
      "Capacidad del elevador de paneles": "40 kg",
      "Tamaño máximo del panel": "3,65 x 1,20 m"
    }
  },
  "6805": {
    "fingerprint": "0df9502c6f53dec19d1054a85587b8d81d78ae87c03687bb6908e86649c0c318",
    "brand": null,
    "model": null,
    "categoryKey": "maquinaria",
    "source": "https://www.lvnengebike.com/LX05.html",
    "specifications": {
      "Velocidad máxima": "45 km/h",
      "Tensión nominal de batería": "60 V",
      "Tipo de frenos": "Disco delantero y trasero",
      "Dimensiones exteriores": "1890 x 720 x 1110 mm"
    }
  }
};

export const recoverGamDocumentedIndustrialEquipmentSpecs = (record: ProductRecord, specs: SpecsMap, observe?: TechnicalRecoveryObservation): SpecsMap =>
  applyDocumentedTechnicalEvidence(record, specs, documentedUnits, { providerId: "gam", isEligible: (value) => isGamHttpsUrl(value.url) }, observe, "src/preparation/gam/technical/models/documented-industrial-equipment-specs.ts");
