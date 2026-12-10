/**
 * @file translations.ts
 * @description Diccionario completo bilingüe (Español / Inglés) para toda la interfaz,
 * catálogos, misiones, logros, duelos culinarios, notificaciones y diálogos del guía.
 */

import { getWorldCityByCode } from '../data/worldCities';
import {
  AchievementItem,
  AdRewardType,
  CityDuelConfig,
  CoreMovableId,
  FLOOR_ZONES_CATALOG,
  getBaseMovableId,
  getFloorStyleConfig,
  getMovableInstanceNumber,
  GoldenRewardId,
  getWallColorConfig,
  isShopItemId,
  MissionItem,
  MovableObjectId,
  NoticeSpec,
  ProductId,
  ShopItemId,
  StationId,
  UpgradeId,
} from '../types/bakery';
import { CoinPackId } from '../services/PaymentService';

export type Language = 'es' | 'en';

export const PRODUCTS_TRANSLATIONS: Record<
  Language,
  Record<ProductId, { name: string; shortName: string }>
> = {
  es: {
    baguette: { name: 'Baguette Clásica', shortName: 'Baguette' },
    croissant: { name: 'Croissant Mantequilla', shortName: 'Croissant' },
    hogaza: { name: 'Hogaza Masa Madre', shortName: 'Hogaza' },
    brioche: { name: 'Brioche Dorada', shortName: 'Brioche' },
    tarta: { name: 'Tarta de Frutas', shortName: 'Tarta' },
    canela: { name: 'Rol de Canela', shortName: 'Canela' },
    recipe_mx: { name: 'Concha de Vainilla', shortName: 'Concha' },
    recipe_fr: { name: 'Pain au Chocolat', shortName: 'Pain Chocolat' },
    recipe_jp: { name: 'Melonpan Dorado', shortName: 'Melonpan' },
    recipe_it: { name: 'Focaccia de Romero', shortName: 'Focaccia' },
    recipe_de: { name: 'Pretzel Bávaro', shortName: 'Pretzel' },
    recipe_ar: { name: 'Medialuna de Manteca', shortName: 'Medialuna' },
    recipe_br: { name: 'Pão de Queijo', shortName: 'Pão Queijo' },
    recipe_es: { name: 'Ensaimada Artesanal', shortName: 'Ensaimada' },
    recipe_ca: { name: 'Bagel de Arce', shortName: 'Bagel Arce' },
    recipe_kr: { name: 'Pan de Crema de Leche', shortName: 'Pan Crema' },
    recipe_tr: { name: 'Simit de Ajonjolí', shortName: 'Simit' },
    recipe_ma: { name: 'Khobz con Almendra', shortName: 'Khobz' },
    recipe_in: { name: 'Bollo de Azafrán', shortName: 'Azafrán' },
    recipe_au: { name: 'Tarta de Crema Costera', shortName: 'Tarta Crema' },
    recipe_gb: { name: 'Scone con Mermelada', shortName: 'Scone' },
    recipe_gr: { name: 'Tsoureki de Miel', shortName: 'Tsoureki' },
    recipe_th: { name: 'Bollo de Pandan', shortName: 'Pandan' },
    recipe_pt: { name: 'Pastel de Nata', shortName: 'Pastel Nata' },
    recipe_se: { name: 'Kanelbulle de Canela', shortName: 'Kanelbulle' },
    recipe_pe: { name: 'Pan Chuta Andino', shortName: 'Pan Chuta' },
    cafe_espresso: { name: 'Café Espresso', shortName: 'Espresso' },
    cappuccino: { name: 'Cappuccino Crema', shortName: 'Cappuccino' },
    matcha_latte: { name: 'Matcha Latte', shortName: 'Matcha' },
    pan_chocolate: { name: 'Pan de Chocolate', shortName: 'Chocolatín' },
    pretzel_artesanal: { name: 'Pretzel Salado', shortName: 'Pretzel' },
    league_masa_madre: { name: 'Pan de Masa Madre Rústico', shortName: 'Masa Madre' },
    league_croissant_oro: { name: 'Croissant de Mantequilla Dorada', shortName: 'Croissant Oro' },
    league_milhojas_vainilla: { name: 'Milhojas de Vainilla', shortName: 'Milhojas' },
    league_pastel_opera: { name: 'Pastel Ópera de Oro', shortName: 'Pastel Ópera' },
  },
  en: {
    baguette: { name: 'Classic Baguette', shortName: 'Baguette' },
    croissant: { name: 'Butter Croissant', shortName: 'Croissant' },
    hogaza: { name: 'Sourdough Loaf', shortName: 'Sourdough' },
    brioche: { name: 'Golden Brioche', shortName: 'Brioche' },
    tarta: { name: 'Fruit Tart', shortName: 'Tart' },
    canela: { name: 'Cinnamon Roll', shortName: 'Cinnamon' },
    recipe_mx: { name: 'Vanilla Concha', shortName: 'Concha' },
    recipe_fr: { name: 'Pain au Chocolat', shortName: 'Pain Chocolat' },
    recipe_jp: { name: 'Golden Melonpan', shortName: 'Melonpan' },
    recipe_it: { name: 'Rosemary Focaccia', shortName: 'Focaccia' },
    recipe_de: { name: 'Bavarian Pretzel', shortName: 'Pretzel' },
    recipe_ar: { name: 'Butter Medialuna', shortName: 'Medialuna' },
    recipe_br: { name: 'Cheese Pão de Queijo', shortName: 'Pão Queijo' },
    recipe_es: { name: 'Artisan Ensaimada', shortName: 'Ensaimada' },
    recipe_ca: { name: 'Maple Bagel', shortName: 'Maple Bagel' },
    recipe_kr: { name: 'Milk Cream Bun', shortName: 'Cream Bun' },
    recipe_tr: { name: 'Sesame Simit', shortName: 'Simit' },
    recipe_ma: { name: 'Almond Khobz', shortName: 'Khobz' },
    recipe_in: { name: 'Saffron Bun', shortName: 'Saffron Bun' },
    recipe_au: { name: 'Coastal Custard Tart', shortName: 'Custard Tart' },
    recipe_gb: { name: 'Jam & Cream Scone', shortName: 'Scone' },
    recipe_gr: { name: 'Honey Tsoureki', shortName: 'Tsoureki' },
    recipe_th: { name: 'Pandan Custard Bun', shortName: 'Pandan Bun' },
    recipe_pt: { name: 'Pastel de Nata', shortName: 'Pastel Nata' },
    recipe_se: { name: 'Swedish Kanelbulle', shortName: 'Kanelbulle' },
    recipe_pe: { name: 'Andean Pan Chuta', shortName: 'Pan Chuta' },
    cafe_espresso: { name: 'Espresso Coffee', shortName: 'Espresso' },
    cappuccino: { name: 'Cappuccino Cream', shortName: 'Cappuccino' },
    matcha_latte: { name: 'Matcha Latte', shortName: 'Matcha' },
    pan_chocolate: { name: 'Chocolate Bread', shortName: 'Chocolatine' },
    pretzel_artesanal: { name: 'Artisan Pretzel', shortName: 'Pretzel' },
    league_masa_madre: { name: 'Rustic Sourdough Boule', shortName: 'Rustic Sourdough' },
    league_croissant_oro: { name: 'Golden Butter Croissant', shortName: 'Golden Croissant' },
    league_milhojas_vainilla: { name: 'Vanilla Mille-Feuille', shortName: 'Mille-Feuille' },
    league_pastel_opera: { name: 'Golden Opera Cake', shortName: 'Opera Cake' },
  },
};

export const UPGRADES_TRANSLATIONS: Record<
  Language,
  Record<UpgradeId, { name: string; description: string }>
> = {
  es: {
    ovenSpeed: {
      name: 'Hornos de Convección',
      description: 'Hornea +5.6% más rápido por nivel y añade ranura extra en Niv. 3 y 5.',
    },
    displayCapacity: {
      name: 'Vitrinas Panorámicas',
      description: 'Amplía la vitrina +8 unidades por nivel y +5 kg de harina.',
    },
    bakerAssistant: {
      name: 'Maestro Panadero',
      description: 'Empleado 3D que hornea y repone vitrinas con ritmo progresivo (+6.4%/niv.).',
    },
    cashierBot: {
      name: 'Asistente PanBot',
      description: 'Acelera el cobro en caja +14.4% por nivel con atención dedicada en mostrador.',
    },
    autoRestock: {
      name: 'Suministro Automático',
      description: 'Compra harina al agotarse y activa auto-horneado por receta.',
    },
    tartaRecipe: {
      name: 'Recetario Gourmet',
      description: 'Desbloquea la Tarta de Frutas de alto margen en vitrina.',
    },
    cafeSeating: {
      name: 'Terraza y Mesas Café',
      description: 'Suma +1.2s de paciencia y +$0.44 de propina base en mesa por nivel.',
    },
    sanitationCare: {
      name: 'Higiene y Mantenimiento',
      description: 'Reduce 12.8% el ensuciado del local por nivel y aporta +2.4% propinas.',
    },
  },
  en: {
    ovenSpeed: {
      name: 'Convection Ovens',
      description: 'Bakes +5.6% faster per level and adds an extra slot at Lv. 3 & Lv. 5.',
    },
    displayCapacity: {
      name: 'Panoramic Displays',
      description: 'Expands display by +8 units per level and +5 kg flour storage.',
    },
    bakerAssistant: {
      name: 'Master Baker',
      description: '3D staff member who bakes and restocks steadily (+6.4% pace per level).',
    },
    cashierBot: {
      name: 'PanBot Assistant',
      description: 'Speeds up register checkout by +14.4% per level with dedicated counter service.',
    },
    autoRestock: {
      name: 'Auto Supply',
      description: 'Buys flour when low and enables auto-bake per recipe.',
    },
    tartaRecipe: {
      name: 'Gourmet Recipe Book',
      description: 'Unlocks the high-margin Fruit Tart in your display.',
    },
    cafeSeating: {
      name: 'Café Terrace & Tables',
      description: 'Adds +1.2s customer patience and +$0.44 base table tip per level.',
    },
    sanitationCare: {
      name: 'Sanitation & Upkeep',
      description: 'Slows store grime buildup by 12.8% per level and adds +2.4% tips.',
    },
  },
};

export const SHOP_ITEMS_TRANSLATIONS: Record<
  Language,
  Record<ShopItemId, { name: string; description: string }>
> = {
  es: {
    toolPrecisionScale: {
      name: 'Báscula de Precisión',
      description: 'Porciones exactas sin merma: +5% valor en todas las ventas.',
    },
    toolThermalPeels: {
      name: 'Palas Térmicas de Cedro',
      description: 'Carga y descarga ágil en el horno: +6% velocidad de horneado.',
    },
    toolFlourSieve: {
      name: 'Tamizador de Latón',
      description: 'Aprovecha cada grano: +6 kg extra por saco de harina y +15 kg almacén.',
    },
    toolArtisanMolds: {
      name: 'Moldes Artesanales de Cobre',
      description: 'Acabado de boutique: +5% tolerancia de precio y +1 pan extra en lotes grandes.',
    },
    ornamentBunting: {
      name: 'Guirnaldas Festivas',
      description: 'Adorno 3D sobre la fachada que aporta +4% popularidad y +5% propinas.',
    },
    ornamentChalkEasel: {
      name: 'Pizarra Caballete Exterior',
      description: 'Menú artesanal 3D en la acera que aumenta +6% el flujo de clientes.',
    },
    ornamentDeluxePlanters: {
      name: 'Jardineras Florales de Lujo',
      description: 'Macetas 3D junto a la entrada: +5% popularidad y +1.5s de paciencia.',
    },
    ornamentWallLanterns: {
      name: 'Faroles de Latón Cálido',
      description: 'Iluminación 3D elegante: +8% propinas en mesa y +4% probabilidad VIP.',
    },
    machArtisanOven: {
      name: 'Horno Artesanal',
      description: 'Horno de ladrillo y cobre movible: +1 ranura de horneado simultáneo (máx. 4 por nivel).',
    },
    machArtisanDisplay: {
      name: 'Vitrina Artesanal',
      description: 'Vitrina iluminada de pan movible: +8 uds de capacidad máxima de stock por receta (máx. 4).',
    },
    machineDoughMixer: {
      name: 'Amasadora Espiral Industrial',
      description: 'Máquina 3D en cocina: ahorra 1 kg de harina en recetas grandes y acelera +8% al panadero.',
    },
    machineCoolingRack: {
      name: 'Estante de Enfriamiento Rápido',
      description: 'Torre metálica 3D: añade +2 uds de capacidad por vitrina y +4% valor por frescura.',
    },
    machineConvectionOven: {
      name: 'Horno Industrial de Convección',
      description: 'Unidad 3D de acero: suma +1 ranura de horneado simultáneo y +8% velocidad.',
    },
    machineDoughSheeter: {
      name: 'Laminadora Industrial de Masa',
      description: 'Mesa laminadora 3D: hojaldre uniforme que da +7% valor de venta y +5% velocidad.',
    },
    objCafeTable: {
      name: 'Mesa de Café',
      description: 'Mesa clásica de café con silla y florero en salón: +2 pts Paciencia.',
    },
    objPaddedChair: {
      name: 'Silla Acolchada de Café',
      description: 'Asiento cómodo 3D para clientes: aporta +0.4s de paciencia al esperar.',
    },
    objOakBistroTable: {
      name: 'Mesa Bistró de Roble',
      description: 'Mesa cálida de madera 3D: +0.4s paciencia y +2% propinas en salón.',
    },
    objCopperBarStool: {
      name: 'Taburete Alto de Cobre',
      description: 'Asiento elegante de barra 3D: mejora el ambiente con +3% propinas.',
    },
    objRoundCafeTable: {
      name: 'Velador Redondo de Mármol',
      description: 'Mesa parisina 3D: suma +2% popularidad y +0.5s paciencia de clientes.',
    },
    objTuftedBench: {
      name: 'Banco Tapizado Boutique',
      description: 'Banca de espera confortable 3D: otorga +0.8s extra de paciencia.',
    },
    objTrayOrganizer: {
      name: 'Organizador de Bandejas',
      description: 'Torre de charolas 3D para horneado ágil: +3% velocidad de horneado.',
    },
    objSpiceCrateRack: {
      name: 'Estantería de Especias',
      description: 'Especiero de roble 3D con frascos aromáticos: +3% valor en cada venta.',
    },
    objCutleryCondimentBar: {
      name: 'Barra de Cubiertos y Azúcar',
      description: 'Estación de autoservicio 3D para café y pan: +4% propinas en mesa.',
    },
    objTastingBar: {
      name: 'Mostrador de Degustación',
      description: 'Isla de muestras frescas 3D: eleva +3% el valor percibido de tus panes.',
    },
    objMenuStandPodium: {
      name: 'Atril Menú Ilustrado',
      description: 'Pizarra en atril 3D junto al pasillo: atrae +2% flujo y +4% popularidad.',
    },
    objWickerBreadShelf: {
      name: 'Estante Panadero de Mimbre',
      description: 'Exhibidor artesanal 3D: impulsa +3% el flujo de clientes en la tienda.',
    },
    objFlourBinCart: {
      name: 'Carrito Tolva de Harina',
      description: 'Contenedor móvil 3D de acero: suma +10 kg de almacenamiento máximo de harina.',
    },
    objGlassPastryCase: {
      name: 'Vitrina Auxiliar de Cristal',
      description: 'Vitrina compacta 3D: añade +1 unidad extra de capacidad por receta.',
    },
    objPackagingStation: {
      name: 'Estación de Empaque Rápido',
      description: 'Mesa con cajas y lazos 3D: acelera +4% el cobro en caja registradora.',
    },
    objBoutiqueCheckoutDesk: {
      name: 'Mostrador Boutique de Mármol',
      description: 'Caja auxiliar de lujo 3D: aporta +5% valor de venta y +3% propinas.',
    },
    ornTerracottaOlivePot: {
      name: 'Maceta Terracota de Olivo',
      description: 'Árbol decorativo 3D en barro cocido: aporta +2% popularidad al local.',
    },
    ornWovenBreadBaskets: {
      name: 'Cestas Tejidas Decorativas',
      description: 'Conjunto rústico de mimbre 3D: atrae +2% flujo de clientes curiosos.',
    },
    ornLavenderPlanterBox: {
      name: 'Jardinera Aromática de Lavanda',
      description: 'Caja floral 3D relajante: suma +0.6s de paciencia a los comensales.',
    },
    ornBrassTableLamp: {
      name: 'Lámpara de Mesa en Latón',
      description: 'Luz cálida 3D sobre pedestal: aumenta +3% las propinas de mesa.',
    },
    ornArtisanPaintingFrame: {
      name: 'Cuadro Dorado de Panadería',
      description: 'Obra enmarcada sobre caballete 3D: añade +3% propinas por ambiente.',
    },
    ornMiniGarlandStand: {
      name: 'Arco Miniatura de Banderines',
      description: 'Soporte festivo 3D de pie: suma +3% popularidad al instante.',
    },
    ornVintageWallClock: {
      name: 'Reloj Clásico de Pedestal',
      description: 'Reloj artesanal 3D con péndulo: hace más amena la espera (+0.6s paciencia).',
    },
    ornGoldenWheatSheaf: {
      name: 'Gavilla Dorada de Trigo',
      description: 'Emblema tradicional panadero 3D: otorga +3% popularidad permanente.',
    },
    ornRoseVasePedestal: {
      name: 'Pedestal con Rosas Frescas',
      description: 'Columna floral de mármol 3D: atrae +3% más clientes VIP críticos.',
    },
    ornHangingHerbRack: {
      name: 'Colgador de Hierbas Frescas',
      description: 'Aros de romero y laurel 3D: mejora el aroma y da +2% tolerancia de precio.',
    },
    ornCeramicCookieJars: {
      name: 'Frascos Cerámicos de Galletas',
      description: 'Exhibición nostálgica 3D sobre cómoda: suma +4% propinas de clientes.',
    },
    ornNeonCroissantSign: {
      name: 'Letrero Luminoso Croissant',
      description: 'Tótem luminoso 3D muy llamativo: impulsa +5% el flujo de visitantes.',
    },
    ornParisianStreetLamp: {
      name: 'Farola Parisina Clásica',
      description: 'Poste de hierro forjado 3D: aumenta +4% probabilidad de clientes VIP.',
    },
    ornChocolateFountain: {
      name: 'Fuente de Chocolate Artesanal',
      description: 'Cascada dulce 3D en mármol: otorga +5% propinas y +3% clientes VIP.',
    },
    ornMasterTrophyCase: {
      name: 'Vitrina de Trofeos Maestros',
      description: 'Galardones dorados 3D: +5% popularidad y +4% probabilidad de clientes VIP.',
    },
    machChilledJuiceDispenser: {
      name: 'Dispensador de Jugos Fríos',
      description: 'Bebidas frescas 3D junto al café: +0.5s paciencia y +4% propinas.',
    },
    machGrainMill: {
      name: 'Molino Artesanal de Grano',
      description: 'Molino 3D de madera y acero: +4 kg extra por saco y +10 kg almacén.',
    },
    machBreadSlicer: {
      name: 'Rebanadora de Pan Clásica',
      description: 'Corte automático 3D de precisión: acelera +4% el despacho en caja.',
    },
    machPlanetaryBeatMixer: {
      name: 'Batidora Planetaria Profesional',
      description: 'Mezclado uniforme 3D: +4% velocidad de horneado y +2% valor de venta.',
    },
    machEspressoBarista: {
      name: 'Cafetera Espresso Barista',
      description: 'Estación italiana 3D de doble grupo: +3% valor de venta y +5% propinas.',
    },
    machCreamWhipper: {
      name: 'Montadora de Crema Fría',
      description: 'Acabados finos de repostería 3D: añade +3% tolerancia de precio.',
    },
    machGlazeWarmer: {
      name: 'Bañadora Térmica de Glaseado',
      description: 'Brillo perfecto en tartas y roles 3D: +4% valor en todas las ventas.',
    },
    machStoneDeckOven: {
      name: 'Horno Auxiliar de Piedra',
      description: 'Cámara refractaria 3D compacta: suma +5% velocidad de horneado.',
    },
    machPastryRollerMini: {
      name: 'Estiradora Compacta de Hojaldre',
      description: 'Rodillo continuo 3D: +4% valor de venta y +3% velocidad de horneado.',
    },
    machColdGelatoDisplay: {
      name: 'Módulo Refrigerado de Postres',
      description: 'Vitrina fría 3D: +1 capacidad por producto y +3% valor por frescura.',
    },
    machFermentationProofer: {
      name: 'Cámara de Fermentación Controlada',
      description: 'Cabina acristalada 3D con humedad ideal: +6% velocidad de horneado.',
    },
    machCocoaRoaster: {
      name: 'Tostador Aromático de Cacao',
      description: 'Tambor giratorio 3D: atrae +3% flujo de clientes y +5% probabilidad VIP.',
    },
    machCupcakeDepositor: {
      name: 'Dosificadora Automática de Masa',
      description: 'Tolva de precisión 3D: eleva +5% el valor artesanal de tus piezas.',
    },
    machSteamRotaryOven: {
      name: 'Horno Rotatorio a Vapor',
      description: 'Gran torre horneadora 3D: añade +8% velocidad total de horneado.',
    },
    machColdBlastChiller: {
      name: 'Abatidor de Frío Industrial',
      description: 'Conservación ultrarrápida 3D: +1 capacidad por vitrina y +5% valor de venta.',
    },
    machVendingSnacks: {
      name: 'Máquina Expendedora de Snacks',
      description: 'Máquina refrigerada 3D de refrescos, papitas y galletas: vende automáticamente snacks, genera ingresos extra y otorga +0.4s de paciencia a los clientes en fila (máx. 2 unidades).',
    },
    objWroughtIronChair: {
      name: 'Silla de Forja Artesanal',
      description: 'Asiento 3D de hierro forjado para interior o patio: +0.5s paciencia y +2% propinas.',
    },
    objVelvetBarStool: {
      name: 'Taburete de Terciopelo Real',
      description: 'Asiento alto 3D con cojín capitoné: +4% propinas de mesa y +0.4s paciencia.',
    },
    objRusticWoodenTable: {
      name: 'Mesa Rústica de Roble',
      description: 'Mesa doble 3D con dos bancos para sentarse a comer: +0.7s paciencia y +3% propinas.',
    },
    objCornerBench: {
      name: 'Banca Esquinera Acolchada',
      description: 'Asiento doble 3D de madera y lino: +1.0s paciencia de espera y +0.08⭐ reputación.',
    },
    objCushionedBooth: {
      name: 'Cabina Tapizada Boutique',
      description: 'Reservado doble 3D con mesa integrada: +1.2s paciencia, +5% propinas y +0.10⭐.',
    },
    objPastryDisplayIsland: {
      name: 'Isla Central de Pastelería',
      description: 'Expositor panorámico 3D: +2 capacidad de stock por pan y +4% flujo de clientes.',
    },
    ornVintagePendulumClock: {
      name: 'Reloj de Pared con Péndulo',
      description: 'Reloj clásico de latón 3D: ameniza la espera (+0.7s paciencia y +0.06⭐).',
    },
    ornFramedPastryArt: {
      name: 'Cuadro de Pastelería Dorada',
      description: 'Galería enmarcada 3D de bollería: +4% propinas de mesa y +0.06⭐ reputación.',
    },
    ornWoodenBakerySign: {
      name: 'Letrero Artesanal Tallado',
      description: 'Emblema de cedro y oro 3D: atrae +5% flujo de clientes y +0.07⭐ reputación.',
    },
    ornAromaticFlowerPlanter: {
      name: 'Jardinera Aromática Imperial',
      description: 'Macetero floral perfumado 3D: +0.9s paciencia a clientes y +0.08⭐ reputación.',
    },
    ornWarmPendantLamp: {
      name: 'Lámpara Colgante Ámbar',
      description: 'Luminaria cálida de cristal y cobre 3D: +6% propinas de mesa y +0.09⭐ reputación.',
    },
    ornMenuChalkboard: {
      name: 'Pizarra de Especialidades',
      description: 'Cartelera gourmet ilustrada 3D: +6% flujo de clientes y +3% valor de venta.',
    },
    wallRusticBlock: {
      name: 'Pared de Block Rústico',
      description: 'Muro estructural 3D en block de piedra porosa y mortero con remate de roble: +2 pts Capacidad/Estructura.',
    },
    wallArtisanBrick: {
      name: 'Ladrillo Artesanal',
      description: 'Pared 3D de ladrillo cocido al horno con zócalo crema y corona terracota: +4 pts Popularidad.',
    },
    wallWarmStucco: {
      name: 'Estuco Cálido',
      description: 'Muro 3D de estuco artesanal a la llana con lambrín de nogal tostado: +3 pts Paciencia/Confort.',
    },
    wallBakeryTile: {
      name: 'Azulejo / Cerámica de Panadería',
      description: 'Pared 3D de cerámica biselada esmaltada con cenefa terracota-turquesa: +4 pts Propinas/Higiene.',
    },
    wallWindowCounter: {
      name: 'Pared con Ventanal / Mostrador',
      description: 'Muro 3D con barra pasaplatos de mármol y ventanal acristalado de madera: +3 pts Valor de Venta.',
    },
    vipWallBlackMarbleGold: {
      name: 'Pared de Mármol Negro con Vetas de Oro',
      description: 'Muro VIP en mármol negro pulido con vetas doradas y moldura de latón (Exclusivo Boutique VIP).',
    },
    vipOvenCrystalCopper: {
      name: 'Horno de Cristal y Cobre Pulido',
      description: 'Horno decorativo VIP en cobre martillado, arcos de latón y cristal panorámico (Exclusivo Boutique VIP).',
    },
    vipGalaDisplayCase: {
      name: 'Vitrina Iluminada de Gala',
      description: 'Vitrina VIP de alta repostería con mármol negro, marco dorado y focos cálidos (Exclusivo Boutique VIP).',
    },
    vipNeonSign: {
      name: 'Letrero Neón VIP',
      description: 'Tótem luminoso VIP en nogal oscuro, latón y neón dorado artesanal (Exclusivo Boutique VIP).',
    },
  },
  en: {
    toolPrecisionScale: {
      name: 'Precision Scale',
      description: 'Exact portions with zero waste: +5% value on all bakery sales.',
    },
    toolThermalPeels: {
      name: 'Cedar Thermal Peels',
      description: 'Smooth loading & unloading at the hearth: +6% baking speed.',
    },
    toolFlourSieve: {
      name: 'Brass Flour Sieve',
      description: 'Stretch every grain: +6 kg extra per flour sack and +15 kg max storage.',
    },
    toolArtisanMolds: {
      name: 'Copper Artisan Molds',
      description: 'Boutique finish: +5% price tolerance and +1 bonus loaf on large recipes.',
    },
    ornamentBunting: {
      name: 'Festive Bunting Garlands',
      description: '3D storefront garland that grants +4% popularity and +5% table tips.',
    },
    ornamentChalkEasel: {
      name: 'Sidewalk Menu Easel',
      description: '3D artisan chalkboard outside that boosts customer foot traffic by +6%.',
    },
    ornamentDeluxePlanters: {
      name: 'Deluxe Floral Planters',
      description: '3D blooming urns flanking the door: +5% popularity and +1.5s patience.',
    },
    ornamentWallLanterns: {
      name: 'Warm Brass Wall Lanterns',
      description: '3D facade lighting: +8% table tips and +4% VIP arrival chance.',
    },
    machArtisanOven: {
      name: 'Artisan Oven',
      description: 'Freely placeable brick & copper oven: +1 simultaneous baking slot (max 4 by level).',
    },
    machArtisanDisplay: {
      name: 'Artisan Display Case',
      description: 'Freely placeable illuminated bread display: +8 max shelf stock per recipe (max 4).',
    },
    machineDoughMixer: {
      name: 'Industrial Spiral Mixer',
      description: '3D kitchen mixer: saves 1 kg flour on large recipes and speeds up baker +8%.',
    },
    machineCoolingRack: {
      name: 'Rapid Cooling Rack',
      description: '3D steel bakery tower: adds +2 display capacity per bread and +4% freshness value.',
    },
    machineConvectionOven: {
      name: 'Industrial Convection Oven',
      description: '3D stainless oven unit: grants +1 simultaneous oven slot and +8% bake speed.',
    },
    machineDoughSheeter: {
      name: 'Industrial Dough Sheeter',
      description: '3D pastry laminator table: flaky precision adding +7% sale value & +5% bake speed.',
    },
    objCafeTable: {
      name: 'Café Table',
      description: 'Classic café table with chair and flower vase: +2 Patience pts.',
    },
    objPaddedChair: {
      name: 'Padded Café Chair',
      description: 'Comfortable 3D guest seat: grants +0.4s customer patience while waiting.',
    },
    objOakBistroTable: {
      name: 'Oak Bistro Table',
      description: 'Warm 3D timber dining spot: +0.4s patience and +2% table tips.',
    },
    objCopperBarStool: {
      name: 'Copper Bar Stool',
      description: 'Sleek 3D counter stool: elevates ambiance with +3% extra tips.',
    },
    objRoundCafeTable: {
      name: 'Round Marble Café Table',
      description: 'Parisian 3D table: adds +2% popularity and +0.5s customer patience.',
    },
    objTuftedBench: {
      name: 'Tufted Boutique Bench',
      description: 'Plush 3D waiting bench: grants +0.8s extra customer patience.',
    },
    objTrayOrganizer: {
      name: 'Baking Tray Organizer',
      description: '3D rack for hot sheets: speeds up bakery turnaround by +3% bake speed.',
    },
    objSpiceCrateRack: {
      name: 'Artisan Spice Rack',
      description: '3D oak shelf with aromatic jars: +3% value across all bakery sales.',
    },
    objCutleryCondimentBar: {
      name: 'Cutlery & Condiment Bar',
      description: '3D self-serve café station: increases table tips by +4%.',
    },
    objTastingBar: {
      name: 'Fresh Tasting Bar',
      description: '3D sample stand: raises perceived quality for +3% higher sale value.',
    },
    objMenuStandPodium: {
      name: 'Menu Stand Podium',
      description: '3D illustrated menu lectern: draws +2% traffic and +4% popularity.',
    },
    objWickerBreadShelf: {
      name: 'Wicker Bread Shelf',
      description: '3D rustic display stand: boosts customer foot traffic by +3%.',
    },
    objFlourBinCart: {
      name: 'Rolling Flour Bin Cart',
      description: '3D stainless storage bin: adds +10 kg maximum flour capacity.',
    },
    objGlassPastryCase: {
      name: 'Aux Glass Pastry Case',
      description: 'Compact 3D glass display: adds +1 stock capacity per product.',
    },
    objPackagingStation: {
      name: 'Gift Packaging Station',
      description: '3D wrapping bench with ribbon boxes: speeds up checkout by +4%.',
    },
    objBoutiqueCheckoutDesk: {
      name: 'Marble Checkout Desk',
      description: '3D boutique service counter: grants +5% sale value and +3% table tips.',
    },
    ornTerracottaOlivePot: {
      name: 'Terracotta Olive Pot',
      description: '3D Mediterranean olive tree: adds +2% bakery popularity.',
    },
    ornWovenBreadBaskets: {
      name: 'Woven Bread Baskets',
      description: '3D rustic wicker basket trio: boosts customer foot traffic by +2%.',
    },
    ornLavenderPlanterBox: {
      name: 'Lavender Planter Box',
      description: '3D fragrant floral box: gives waiting guests +0.6s extra patience.',
    },
    ornBrassTableLamp: {
      name: 'Brass Table Lamp',
      description: '3D warm glow lamp stand: boosts table tips by +3%.',
    },
    ornArtisanPaintingFrame: {
      name: 'Framed Bakery Painting',
      description: '3D gilded artwork easel: adds +3% table tips from cozy atmosphere.',
    },
    ornMiniGarlandStand: {
      name: 'Mini Bunting Stand',
      description: '3D festive floor pennant post: immediately adds +3% popularity.',
    },
    ornVintageWallClock: {
      name: 'Vintage Pedestal Clock',
      description: '3D classic pendulum clock: keeps waiting pleasant (+0.6s patience).',
    },
    ornGoldenWheatSheaf: {
      name: 'Golden Wheat Sheaf',
      description: '3D harvest emblem on oak stand: grants +3% permanent popularity.',
    },
    ornRoseVasePedestal: {
      name: 'Rose Vase Pedestal',
      description: '3D marble floral column: increases VIP critic arrival chance by +3%.',
    },
    ornHangingHerbRack: {
      name: 'Hanging Herb Rack',
      description: '3D aromatic rosemary rings: adds +2% customer price tolerance.',
    },
    ornCeramicCookieJars: {
      name: 'Ceramic Cookie Jars',
      description: '3D nostalgic cookie jar cabinet: increases customer tips by +4%.',
    },
    ornNeonCroissantSign: {
      name: 'Illuminated Croissant Sign',
      description: '3D glowing bakery totem: boosts customer arrival traffic by +5%.',
    },
    ornParisianStreetLamp: {
      name: 'Parisian Street Lamp',
      description: '3D wrought-iron lamp post: raises VIP customer chance by +4%.',
    },
    ornChocolateFountain: {
      name: 'Artisan Chocolate Fountain',
      description: '3D tiered cocoa centerpiece: +5% table tips and +3% VIP arrival chance.',
    },
    ornMasterTrophyCase: {
      name: 'Master Trophy Case',
      description: '3D golden awards cabinet: +5% popularity and +4% VIP arrival chance.',
    },
    machChilledJuiceDispenser: {
      name: 'Chilled Juice Dispenser',
      description: '3D twin beverage cooler: +0.5s patience and +4% customer tips.',
    },
    machGrainMill: {
      name: 'Stone Grain Mill',
      description: '3D wooden flour mill: +4 kg extra per flour sack and +10 kg max storage.',
    },
    machBreadSlicer: {
      name: 'Classic Bread Slicer',
      description: '3D stainless loaf slicer: speeds up register service by +4%.',
    },
    machPlanetaryBeatMixer: {
      name: 'Planetary Stand Mixer',
      description: '3D heavy-duty mixer: +4% baking speed and +2% sale value.',
    },
    machEspressoBarista: {
      name: 'Barista Espresso Machine',
      description: '3D dual-group coffee station: +3% sale value and +5% table tips.',
    },
    machCreamWhipper: {
      name: 'Cold Cream Whipper',
      description: '3D patisserie finishing unit: adds +3% price tolerance.',
    },
    machGlazeWarmer: {
      name: 'Thermal Glaze Warmer',
      description: '3D glossy pastry finisher: +4% sale value across all products.',
    },
    machStoneDeckOven: {
      name: 'Aux Stone Deck Oven',
      description: '3D hearth deck unit: increases overall baking speed by +5%.',
    },
    machPastryRollerMini: {
      name: 'Compact Pastry Roller',
      description: '3D tabletop dough roller: +4% sale value and +3% baking speed.',
    },
    machColdGelatoDisplay: {
      name: 'Chilled Dessert Display',
      description: '3D refrigerated counter: +1 stock capacity per bread and +3% value.',
    },
    machFermentationProofer: {
      name: 'Climate Proofer Cabinet',
      description: '3D glass-front fermentation unit: +6% baking speed.',
    },
    machCocoaRoaster: {
      name: 'Aromatic Cocoa Roaster',
      description: '3D rotating roaster drum: +3% customer traffic and +5% VIP chance.',
    },
    machCupcakeDepositor: {
      name: 'Precision Batter Depositor',
      description: '3D automated pastry hopper: boosts sale value by +5%.',
    },
    machSteamRotaryOven: {
      name: 'Steam Rotary Tower Oven',
      description: '3D industrial rotary oven: grants +8% total baking speed.',
    },
    machColdBlastChiller: {
      name: 'Industrial Blast Chiller',
      description: '3D rapid chiller cabinet: +1 display capacity per bread and +5% sale value.',
    },
    machVendingSnacks: {
      name: 'Snacks Vending Machine',
      description: '3D refrigerated vending machine for cold drinks & snacks: automatically sells items for extra income and grants +0.4s queue patience (max 2 units).',
    },
    objWroughtIronChair: {
      name: 'Wrought-Iron Bistro Chair',
      description: '3D iron seat for indoor or patio guests: +0.5s patience and +2% table tips.',
    },
    objVelvetBarStool: {
      name: 'Royal Velvet Bar Stool',
      description: '3D plush counter stool for guests: +4% table tips and +0.4s customer patience.',
    },
    objRusticWoodenTable: {
      name: 'Rustic Oak Dining Table',
      description: '3D two-seat timber table for dining guests: +0.7s patience and +3% table tips.',
    },
    objCornerBench: {
      name: 'Cushioned Corner Bench',
      description: '3D two-seat oak & linen waiting bench: +1.0s patience and +0.08⭐ star rating.',
    },
    objCushionedBooth: {
      name: 'Boutique Cushioned Booth',
      description: '3D two-seat dining booth with table: +1.2s patience, +5% tips, and +0.10⭐.',
    },
    objPastryDisplayIsland: {
      name: 'Pastry Display Island',
      description: '3D center bakery island: +2 display capacity per bread and +4% foot traffic.',
    },
    ornVintagePendulumClock: {
      name: 'Vintage Wall Pendulum Clock',
      description: '3D brass bakery clock: keeps waiting pleasant (+0.7s patience and +0.06⭐).',
    },
    ornFramedPastryArt: {
      name: 'Framed Golden Pastry Art',
      description: '3D gilded patisserie canvas: boosts table tips by +4% and +0.06⭐ star rating.',
    },
    ornWoodenBakerySign: {
      name: 'Carved Wooden Bakery Sign',
      description: '3D cedar & gold emblem: draws +5% foot traffic and +0.07⭐ star rating.',
    },
    ornAromaticFlowerPlanter: {
      name: 'Aromatic Flower Planter',
      description: '3D fragrant floral planter box: grants +0.9s patience and +0.08⭐ star rating.',
    },
    ornWarmPendantLamp: {
      name: 'Warm Amber Pendant Lamp',
      description: '3D copper & warm glass luminaire: adds +6% table tips and +0.09⭐ star rating.',
    },
    ornMenuChalkboard: {
      name: 'Specialty Menu Chalkboard',
      description: '3D illustrated gourmet menu board: +6% foot traffic and +3% sale value.',
    },
    wallRusticBlock: {
      name: 'Rustic Block Wall',
      description: '3D structural porous stone block wall with mortar joints and oak cap: +2 Structure/Capacity pts.',
    },
    wallArtisanBrick: {
      name: 'Artisan Brick Wall',
      description: '3D kiln-fired terracotta brick wall with cream baseboard and crown: +4 Popularity pts.',
    },
    wallWarmStucco: {
      name: 'Warm Stucco Wall',
      description: '3D hand-troweled warm stucco wall with walnut wainscot paneling: +3 Patience/Comfort pts.',
    },
    wallBakeryTile: {
      name: 'Bakery Ceramic Tile Wall',
      description: '3D glazed beveled ceramic tile wall with terracotta-teal border: +4 Tips/Hygiene pts.',
    },
    wallWindowCounter: {
      name: 'Window & Counter Wall',
      description: '3D partition wall with marble pass-through counter and mullioned glass window: +3 Sale Value pts.',
    },
    vipWallBlackMarbleGold: {
      name: 'Black Marble & Gold Veins Wall',
      description: 'VIP architectural wall in polished obsidian marble with gold veining and brass trim (VIP Boutique Exclusive).',
    },
    vipOvenCrystalCopper: {
      name: 'Crystal & Polished Copper Oven',
      description: 'VIP centerpiece decorative oven crafted in mirror copper, brass arch, and panoramic glass (VIP Boutique Exclusive).',
    },
    vipGalaDisplayCase: {
      name: 'Illuminated Gala Display Case',
      description: 'VIP patisserie showcase with black marble plinth, brushed gold frame, and gallery spotlights (VIP Boutique Exclusive).',
    },
    vipNeonSign: {
      name: 'VIP Neon Sign',
      description: 'VIP walnut-and-brass floor marquee with crisp golden neon lettering (VIP Boutique Exclusive).',
    },
  },
};

export const COIN_PACKS_TRANSLATIONS: Record<
  Language,
  Record<CoinPackId, { name: string; subtitle: string }>
> = {
  es: {
    starter_coins: {
      name: 'Bolsa de Harina Dorada',
      subtitle: 'Impulso inicial para comprar equipo y mejoras.',
    },
    artisan_coins: {
      name: 'Cofre Artesanal',
      subtitle: 'Ideal para instalar adornos y subir tus hornos.',
    },
    master_coins: {
      name: 'Bóveda del Maestro',
      subtitle: 'Financia maquinaria industrial y duelos clave.',
    },
    imperial_coins: {
      name: 'Tesoro Imperial Panadero',
      subtitle: 'El paquete mayor para dominar todas las ciudades.',
    },
  },
  en: {
    starter_coins: {
      name: 'Golden Flour Pouch',
      subtitle: 'Starter boost for fresh tools and upgrades.',
    },
    artisan_coins: {
      name: 'Artisan Chest',
      subtitle: 'Great for 3D ornaments and oven upgrades.',
    },
    master_coins: {
      name: "Master's Vault",
      subtitle: 'Fund industrial machines and key city duels.',
    },
    imperial_coins: {
      name: 'Imperial Bakery Treasury',
      subtitle: 'Our largest pack to dominate every city.',
    },
  },
};

export const GOLDEN_SHOP_TRANSLATIONS: Record<
  Language,
  Record<GoldenRewardId, { name: string; description: string }>
> = {
  es: {
    doubleRevenueBoost: {
      name: 'Hora Dorada (2× Ganancias)',
      description: 'Duplica todos los ingresos por ventas durante 2 minutos.',
    },
    turboOvenBoost: {
      name: 'Fuego Maestro (2× Horneado)',
      description: 'Los hornos cocinan el doble de rápido durante 2 minutos.',
    },
    vipMagnetBoost: {
      name: 'Convocatoria Gourmet',
      description: 'Atrae más clientes y duplica la llegada de VIPs por 2 minutos.',
    },
    decorFloralArch: {
      name: 'Arco Floral de Entrada',
      description: 'Decora la fachada en 3D con flores cálidas (+5% popularidad base).',
    },
    decorBrassLamp: {
      name: 'Araña de Latón Artesanal',
      description: 'Ilumina el interior en 3D y aumenta +25% las propinas en mesa.',
    },
    decorGoldenMonument: {
      name: 'Escultura Croissant Dorado',
      description: 'Monumento exterior en 3D que aumenta la llegada de clientes VIP.',
    },
    perkBulkFlour: {
      name: 'Molino Exclusivo (+15kg)',
      description: 'Cada compra de harina entrega 40 kg en vez de 25 kg al mismo precio.',
    },
    perkSecretRecipe: {
      name: 'Receta Secreta del Abuelo',
      description: 'Los clientes toleran +20% más precio y los VIP dejan +30% propinas extra.',
    },
  },
  en: {
    doubleRevenueBoost: {
      name: 'Golden Hour (2× Revenue)',
      description: 'Doubles all sales revenue for 2 minutes.',
    },
    turboOvenBoost: {
      name: 'Master Flame (2× Baking)',
      description: 'Ovens bake twice as fast for 2 minutes.',
    },
    vipMagnetBoost: {
      name: 'Gourmet Gathering',
      description: 'Attracts more customers and doubles VIP arrivals for 2 minutes.',
    },
    decorFloralArch: {
      name: 'Floral Entrance Arch',
      description: 'Decorates the 3D storefront with warm flowers (+5% base popularity).',
    },
    decorBrassLamp: {
      name: 'Artisan Brass Chandelier',
      description: 'Lights up the 3D interior and boosts table tips by +25%.',
    },
    decorGoldenMonument: {
      name: 'Golden Croissant Sculpture',
      description: 'Outdoor 3D landmark that increases VIP customer visits.',
    },
    perkBulkFlour: {
      name: 'Exclusive Mill (+15kg)',
      description: 'Each flour purchase delivers 40 kg instead of 25 kg for the same price.',
    },
    perkSecretRecipe: {
      name: "Grandpa's Secret Recipe",
      description: 'Customers tolerate +20% higher prices and VIPs leave +30% extra cash tips.',
    },
  },
};

const STORY_MISSIONS_TRANSLATIONS: Record<
  Language,
  Record<string, { title: string; description: string }>
> = {
  es: {
    story_sell_10: {
      title: 'Primeros Clientes',
      description: 'Vende 10 panes en el mostrador.',
    },
    story_upgrade_1: {
      title: 'Equipamiento Moderno',
      description: 'Compra 1 mejora para tu panadería.',
    },
    story_bake_8: {
      title: 'Horno en Marcha',
      description: 'Completa 8 hornadas de pan fresco.',
    },
    story_sell_30: {
      title: 'Favorita del Barrio',
      description: 'Alcanza 30 panes vendidos en total.',
    },
    story_vip_3: {
      title: 'Paladar Exigente',
      description: 'Atiende con éxito a 3 clientes VIP.',
    },
    story_level_4: {
      title: 'Maestría Artesanal',
      description: 'Alcanza el Nivel 4 de panadería.',
    },
  },
  en: {
    story_sell_10: {
      title: 'First Customers',
      description: 'Sell 10 baked goods at the counter.',
    },
    story_upgrade_1: {
      title: 'Modern Equipment',
      description: 'Buy 1 upgrade for your bakery.',
    },
    story_bake_8: {
      title: 'Ovens Firing',
      description: 'Complete 8 batches of fresh bread.',
    },
    story_sell_30: {
      title: 'Neighborhood Favorite',
      description: 'Reach 30 total baked goods sold.',
    },
    story_vip_3: {
      title: 'Refined Palate',
      description: 'Successfully serve 3 VIP customers.',
    },
    story_level_4: {
      title: 'Artisan Mastery',
      description: 'Reach bakery Level 4.',
    },
  },
};

const SIDE_MISSIONS_TRANSLATIONS: Record<
  Language,
  Record<string, { title: string; description: string }>
> = {
  es: {
    side_baguettes_18: {
      title: 'Maestro de la Baguette',
      description: 'Vende 18 Baguettes Clásicas en el mostrador.',
    },
    side_croissants_16: {
      title: 'Hojaldre de Oro',
      description: 'Vende 16 Croissants de Mantequilla.',
    },
    side_streak_12: {
      title: 'Servicio Impecable',
      description: 'Atiende una racha de 12 clientes felices seguidos.',
    },
    side_shop_items_2: {
      title: 'Equipando el Obrador',
      description: 'Compra 2 artículos en la Tienda (objetos, adornos o máquinas).',
    },
    side_ornaments_2: {
      title: 'Fachada con Encanto',
      description: 'Instala 2 adornos 3D en tu panadería.',
    },
    side_machine_1: {
      title: 'Salto Industrial',
      description: 'Adquiere tu primera máquina industrial en la Tienda.',
    },
  },
  en: {
    side_baguettes_18: {
      title: 'Baguette Artisan',
      description: 'Sell 18 Classic Baguettes at the counter.',
    },
    side_croissants_16: {
      title: 'Golden Pastry',
      description: 'Sell 16 Butter Croissants.',
    },
    side_streak_12: {
      title: 'Flawless Service',
      description: 'Serve a streak of 12 happy customers in a row.',
    },
    side_shop_items_2: {
      title: 'Stocking the Workshop',
      description: 'Purchase 2 items in the Shop (tools, ornaments, or machines).',
    },
    side_ornaments_2: {
      title: 'Charming Storefront',
      description: 'Install 2 3D ornaments in your bakery.',
    },
    side_machine_1: {
      title: 'Industrial Leap',
      description: 'Purchase your first industrial machine in the Shop.',
    },
  },
};

export const ACHIEVEMENTS_TRANSLATIONS: Record<
  Language,
  Record<string, { title: string; description: string }>
> = {
  es: {
    ach_bake_100: {
      title: 'Maestro del Horno',
      description: 'Hornea 100 panes en total.',
    },
    ach_patio_50: {
      title: 'Anfitrión de Terraza',
      description: 'Atiende a 50 clientes sentados en el patio o mesas.',
    },
    ach_deliveries_20: {
      title: 'Ruta de Reparto',
      description: 'Completa 20 entregas con repartidores.',
    },
    ach_cities_3: {
      title: 'Sabor Sin Fronteras',
      description: 'Desbloquea 3 ciudades en el mapa mundial.',
    },
    ach_sell_25: {
      title: 'Panadero Prometedor',
      description: 'Vende 25 panes en total.',
    },
    ach_sell_50: {
      title: 'Aroma de Barrio',
      description: 'Vende 50 panes en total.',
    },
    ach_sell_150: {
      title: 'Horno Incansable',
      description: 'Vende 150 panes en total.',
    },
    ach_level_3: {
      title: 'Prestigio Creciente',
      description: 'Alcanza el Nivel 3 de panadería.',
    },
    ach_level_5: {
      title: 'Maestro de la Ciudad',
      description: 'Alcanza el Nivel 5 de panadería.',
    },
    ach_upgrades_4: {
      title: 'Taller Moderno',
      description: 'Instala 4 mejoras de equipo o personal.',
    },
    ach_upgrades_8: {
      title: 'Panadería Automatizada',
      description: 'Instala 8 mejoras en total.',
    },
    ach_vip_5: {
      title: 'Favorito de la Crítica',
      description: 'Atiende con éxito a 5 clientes VIP.',
    },
    ach_revenue_1000: {
      title: 'Caja Fuerte Llena',
      description: 'Genera $1,000 en ingresos totales.',
    },
  },
  en: {
    ach_bake_100: {
      title: 'Oven Master',
      description: 'Bake 100 breads in total.',
    },
    ach_patio_50: {
      title: 'Patio Host',
      description: 'Serve 50 guests seated in the patio or tables.',
    },
    ach_deliveries_20: {
      title: 'Delivery Route',
      description: 'Complete 20 orders with delivery riders.',
    },
    ach_cities_3: {
      title: 'Flavor Without Borders',
      description: 'Unlock 3 cities on the world map.',
    },
    ach_sell_25: {
      title: 'Promising Baker',
      description: 'Sell 25 baked goods in total.',
    },
    ach_sell_50: {
      title: 'Neighborhood Aroma',
      description: 'Sell 50 baked goods in total.',
    },
    ach_sell_150: {
      title: 'Tireless Oven',
      description: 'Sell 150 baked goods in total.',
    },
    ach_level_3: {
      title: 'Rising Prestige',
      description: 'Reach bakery Level 3.',
    },
    ach_level_5: {
      title: 'Master of the City',
      description: 'Reach bakery Level 5.',
    },
    ach_upgrades_4: {
      title: 'Modern Workshop',
      description: 'Install 4 equipment or staff upgrades.',
    },
    ach_upgrades_8: {
      title: 'Automated Bakery',
      description: 'Install 8 upgrades in total.',
    },
    ach_vip_5: {
      title: "Critics' Darling",
      description: 'Successfully serve 5 VIP customers.',
    },
    ach_revenue_1000: {
      title: 'Full Vault',
      description: 'Generate $1,000 in total revenue.',
    },
  },
};

export const AD_PLACEMENTS_TRANSLATIONS: Record<
  Language,
  Record<
    AdRewardType,
    { title: string; sponsorName: string; sponsorTagline: string; rewardSummary: string }
  >
> = {
  es: {
    double_revenue: {
      title: 'Duplicar Ganancias (2× $)',
      sponsorName: 'Molinos del Valle Dorado',
      sponsorTagline: 'Harina artesanal molida en piedra para panaderías exigentes.',
      rewardSummary: '2× ganancias por ventas (2 min) + 3 a 5 Tickets',
    },
    free_tickets: {
      title: 'Tickets Gratis',
      sponsorName: 'Hornos Imperiales Sol',
      sponsorTagline: 'Calor envolvente y cocción uniforme para tu negocio.',
      rewardSummary: '+3 a +5 Tickets al instante (10,000 = $1.50 USD)',
    },
    offline_double: {
      title: 'Duplicar Ganancias Offline (×2)',
      sponsorName: 'Café & Granos del Sur',
      sponsorTagline: 'El mejor acompañante para el pan recién salido del horno.',
      rewardSummary: 'Duplica (×2) ganancias offline + 3 a 5 Tickets',
    },
    session_mission_double: {
      title: 'Duplicar Recompensa de Misión (×2)',
      sponsorName: 'Escuela Maestra de Panadería',
      sponsorTagline: 'Premiamos tu agilidad y buen ritmo en cada jornada.',
      rewardSummary: 'Duplica (×2) tu recompensa de misión + 3 a 5 Tickets',
    },
    bonus_flour: {
      title: 'Harina Artesanal Gratis (+20 kg)',
      sponsorName: 'Molinos del Valle Dorado',
      sponsorTagline: 'Saco extra de harina fina para que nunca se detengan tus hornos.',
      rewardSummary: '+20 kg de harina al instante + 3 a 5 Tickets',
    },
    duel_retry: {
      title: 'Revancha Rápida de Duelo',
      sponsorName: 'Copa Maestra Panadera',
      sponsorTagline: 'Vuelve al duelo culinario con energía renovada y tickets extra.',
      rewardSummary: 'Reintento inmediato del duelo + 3 a 5 Tickets',
    },
    end_of_day_double: {
      title: 'Duplicar Ganancia del Día (×2)',
      sponsorName: 'Caja Dorada Artesanal',
      sponsorTagline: 'Lleva el cierre de caja de tu jornada al doble al instante.',
      rewardSummary: 'Duplica (×2) tu ganancia de hoy + 3 a 5 Tickets',
    },
    rush_speed_boost: {
      title: 'Impulso Turbo y Clientes ×2',
      sponsorName: 'Aroma de Barrio Express',
      sponsorTagline: 'Hornos al doble de ritmo y fila llena de clientes con ganas de pan.',
      rewardSummary: 'Hornos 2× + Hora Pico de clientes (90s) + 3 a 5 Tickets',
    },
  },
  en: {
    double_revenue: {
      title: 'Double Revenue (2× $)',
      sponsorName: 'Golden Valley Mills',
      sponsorTagline: 'Stone-ground artisan flour for demanding bakeries.',
      rewardSummary: '2× sales revenue (2 min) + 3 to 5 Tickets',
    },
    free_tickets: {
      title: 'Free Tickets',
      sponsorName: 'Sol Imperial Ovens',
      sponsorTagline: 'Even heat and golden crusts for your bakery.',
      rewardSummary: '+3 to +5 Tickets instantly (10,000 = $1.50 USD)',
    },
    offline_double: {
      title: 'Double Offline Earnings (×2)',
      sponsorName: 'Southern Roast Coffee',
      sponsorTagline: 'The finest pairing for bread fresh out of the oven.',
      rewardSummary: 'Doubles (×2) offline earnings + 3 to 5 Tickets',
    },
    session_mission_double: {
      title: 'Double Mission Reward (×2)',
      sponsorName: 'Master Bakers Guild',
      sponsorTagline: 'Extra rewards for fast service and steady bakery rhythm.',
      rewardSummary: 'Doubles (×2) your mission reward + 3 to 5 Tickets',
    },
    bonus_flour: {
      title: 'Free Artisan Flour (+20 kg)',
      sponsorName: 'Golden Valley Mills',
      sponsorTagline: 'An extra sack of fine flour so your ovens never stop baking.',
      rewardSummary: '+20 kg flour instantly + 3 to 5 Tickets',
    },
    duel_retry: {
      title: 'Instant Duel Rematch',
      sponsorName: 'Master Baker Cup',
      sponsorTagline: 'Jump straight back into the culinary duel with bonus tickets.',
      rewardSummary: 'Immediate duel retry + 3 to 5 Tickets',
    },
    end_of_day_double: {
      title: "Double Today's Profit (2×)",
      sponsorName: 'Golden Register Guild',
      sponsorTagline: 'Multiply your daily register close in a single tap.',
      rewardSummary: "Doubles (2×) today's profit + 3 to 5 Tickets",
    },
    rush_speed_boost: {
      title: '2× Speed & Customer Rush',
      sponsorName: 'Neighborhood Aroma Express',
      sponsorTagline: 'Double-speed ovens and a lively crowd craving fresh bread.',
      rewardSummary: '2× Oven Speed + Customer Rush (90s) + 3 to 5 Tickets',
    },
  },
};

const CITY_DUELS_EN: Array<{
  cityName: string;
  rivalName: string;
  rivalTitle: string;
  rivalQuote: string;
  challengeTitle: string;
}> = [
  {
    cityName: 'Sunlit Quarter',
    rivalName: 'Chef Marcel Dupuis',
    rivalTitle: 'King of Sourdough',
    rivalQuote:
      "Let's see if that old oven of yours can handle a busy morning in the Sunlit Quarter.",
    challengeTitle: 'Neighborhood Oven Trial',
  },
  {
    cityName: 'Riverside District',
    rivalName: 'Master Lucía Valdés',
    rivalTitle: 'Virtuoso of Puff Pastry',
    rivalQuote:
      'In Riverside nobody forgives an underbaked croissant or a wrong order. Show your skill!',
    challengeTitle: 'Display & Timing Challenge',
  },
  {
    cityName: 'Central Avenue',
    rivalName: 'Master Lorenzo Bellini',
    rivalTitle: 'Sculptor of Brioche',
    rivalQuote:
      'Central Avenue demands pinpoint precision and master speed. Are you ready?',
    challengeTitle: 'High Demand Duel',
  },
  {
    cityName: 'Royal Boulevard',
    rivalName: 'Chef Camille Laurent',
    rivalTitle: 'Star of the City',
    rivalQuote:
      'Only the very best bakers in town shine under the lights of Royal Boulevard.',
    challengeTitle: 'Golden Pastry Cup',
  },
  {
    cityName: 'Culinary Capital',
    rivalName: 'Grand Master Henri Moreau',
    rivalTitle: 'Bakery Legend',
    rivalQuote:
      'You have reached the culinary elite. Beat my record to crown your bakery.',
    challengeTitle: 'Grand Masters Finale',
  },
];

export const STATION_TRANSLATIONS: Record<
  Language,
  Record<StationId, string>
> = {
  es: {
    oven: 'Hornos de Ladrillo',
    display: 'Vitrina de Panes',
    flour: 'Almacén de Harina',
    register: 'Caja y Atención',
    seating: 'Zona de Mesas Café',
  },
  en: {
    oven: 'Brick Ovens',
    display: 'Bread Display',
    flour: 'Flour Storage',
    register: 'Register & Counter',
    seating: 'Café Seating Area',
  },
};

export function getProductText(pid: ProductId, lang: Language) {
  return PRODUCTS_TRANSLATIONS[lang][pid];
}

export function getUpgradeText(uid: UpgradeId, lang: Language) {
  return UPGRADES_TRANSLATIONS[lang][uid];
}

export function getGoldenRewardText(rid: GoldenRewardId, lang: Language) {
  return GOLDEN_SHOP_TRANSLATIONS[lang][rid];
}

export function getShopItemText(itemId: ShopItemId, lang: Language) {
  const baseId = getBaseMovableId(itemId) as ShopItemId;
  const entry =
    SHOP_ITEMS_TRANSLATIONS[lang][baseId] ??
    SHOP_ITEMS_TRANSLATIONS[lang].toolPrecisionScale;
  const num = getMovableInstanceNumber(itemId);
  if (num > 1) {
    return {
      ...entry,
      name: `${entry.name} #${num}`,
    };
  }
  return entry;
}

const CORE_MOVABLE_NAMES: Record<Language, Record<CoreMovableId, string>> = {
  es: {
    station_oven_0: 'Horno Artesanal',
    station_oven_1: 'Horno Artesanal',
    station_display_0: 'Vitrina Artesanal',
    station_display_1: 'Vitrina Artesanal',
    station_register: 'Mostrador y Caja Registradora',
    station_flour: 'Estantería de Harina',
    station_table_0: 'Mesa de Café #1',
    station_table_1: 'Mesa de Café #2',
    station_table_2: 'Mesa de Café #3',
    station_plant_a: 'Maceta Floral (Fondo)',
    station_plant_b: 'Maceta Floral (Izq.)',
    station_plant_c: 'Maceta Floral (Der.)',
    decorFloralArch: 'Arco Floral de Entrada',
    decorBrassLamp: 'Araña de Latón Artesanal',
    decorGoldenMonument: 'Escultura Croissant Dorado',
    zone_coffee_bar: 'Barra de Café y Espresso',
    zone_cold_pastry_case: 'Vitrina de Pasteles Fríos',
    zone_vip_tables: 'Zona de Mesas VIP',
  },
  en: {
    station_oven_0: 'Artisan Oven',
    station_oven_1: 'Artisan Oven',
    station_display_0: 'Artisan Display Case',
    station_display_1: 'Artisan Display Case',
    station_register: 'Sales Counter & Register',
    station_flour: 'Flour Storage Rack',
    station_table_0: 'Café Table #1',
    station_table_1: 'Café Table #2',
    station_table_2: 'Café Table #3',
    station_plant_a: 'Floral Planter (Back)',
    station_plant_b: 'Floral Planter (Left)',
    station_plant_c: 'Floral Planter (Right)',
    decorFloralArch: 'Floral Entrance Arch',
    decorBrassLamp: 'Artisan Brass Chandelier',
    decorGoldenMonument: 'Golden Croissant Monument',
    zone_coffee_bar: 'Coffee & Espresso Bar',
    zone_cold_pastry_case: 'Cold Pastry Display',
    zone_vip_tables: 'VIP Lounge Tables',
  },
};

export function getMovableObjectName(id: MovableObjectId, lang: Language): string {
  if (isShopItemId(id)) {
    return getShopItemText(id, lang).name;
  }
  return CORE_MOVABLE_NAMES[lang][id] ?? id;
}

export function getCoinPackText(packId: CoinPackId, lang: Language) {
  return COIN_PACKS_TRANSLATIONS[lang][packId];
}

export function getMissionText(m: MissionItem, lang: Language): { title: string; description: string } {
  if (m.type === 'story') {
    const tr = STORY_MISSIONS_TRANSLATIONS[lang][m.id];
    if (tr) return tr;
  }
  if (m.type === 'side') {
    const tr = SIDE_MISSIONS_TRANSLATIONS[lang][m.id];
    if (tr) return tr;
  }

  if (m.type === 'daily') {
    const parts = m.id.split('_');
    const day = Number(parts[2] ?? 1) || 1;
    if (m.id.startsWith('daily_sell_')) {
      return lang === 'en'
        ? {
            title: `Day ${day} Goal: Sales`,
            description: `Sell ${m.target} baked goods today.`,
          }
        : {
            title: `Meta del Día ${day}: Ventas`,
            description: `Vende ${m.target} panes durante la jornada.`,
          };
    }
    if (m.id.startsWith('daily_bake_')) {
      return lang === 'en'
        ? {
            title: `Day ${day} Batches`,
            description: `Bake ${m.target} batches of bread today.`,
          }
        : {
            title: `Hornadas del Día ${day}`,
            description: `Hornea ${m.target} lotes de pan hoy.`,
          };
    }
    if (m.id.startsWith('daily_flour_')) {
      return lang === 'en'
        ? {
            title: `Pantry Ready (Day ${day})`,
            description: `Buy ${m.target} bags of fresh flour today.`,
          }
        : {
            title: `Despensa Lista (Día ${day})`,
            description: `Compra ${m.target} sacos de harina fresca hoy.`,
          };
    }
  }

  return { title: m.title, description: m.description };
}

export function getAchievementText(
  a: Pick<AchievementItem, 'id' | 'title' | 'description'>,
  lang: Language,
): { title: string; description: string } {
  return ACHIEVEMENTS_TRANSLATIONS[lang][a.id] ?? { title: a.title, description: a.description };
}

export function getCityDuelText(challenge: CityDuelConfig, lang: Language): {
  cityName: string;
  countryName: string;
  rivalName: string;
  rivalTitle: string;
  rivalQuote: string;
  challengeTitle: string;
} {
  const city = getWorldCityByCode(challenge.countryCode);
  if (lang === 'es') {
    return {
      cityName: city.cityEs,
      countryName: city.countryEs,
      rivalName: city.rivalName,
      rivalTitle: city.rivalTitleEs,
      rivalQuote: city.rivalQuoteEs,
      challengeTitle: city.challengeTitleEs,
    };
  }
  return {
    cityName: city.cityEn,
    countryName: city.countryEn,
    rivalName: city.rivalName,
    rivalTitle: city.rivalTitleEn,
    rivalQuote: city.rivalQuoteEn,
    challengeTitle: city.challengeTitleEn,
  };
}

export function formatNoticeSpec(spec: NoticeSpec | null, lang: Language): string | null {
  if (!spec) return null;
  const p = spec.params ?? {};

  if (lang === 'es') {
    switch (spec.key) {
      case 'duel_ready': {
        const city = getWorldCityByCode(String(p.countryCode ?? 'mx'));
        return `¡XP completa! ¡Desafío del Maestro Panadero en ${city.cityEs}, ${city.countryEs}!`;
      }
      case 'duel_win_unlocks': {
        const toCity = getWorldCityByCode(String(p.toCityCode ?? 'mx'));
        return `¡Victoria ante ${p.rivalName}! Nivel ${p.level} · Nueva sede: ${toCity.cityEs}, ${toCity.countryEs}. Desbloqueado: ${p.unlocked}.`;
      }
      case 'duel_win': {
        const toCity = getWorldCityByCode(String(p.toCityCode ?? 'mx'));
        const tks = Number(p.tickets ?? 0);
        return tks > 0
          ? `¡Victoria ante ${p.rivalName}! Nivel ${p.level} · Viajas a ${toCity.cityEs}, ${toCity.countryEs} (+$${p.money}, +${tks} Tickets).`
          : `¡Victoria ante ${p.rivalName}! Nivel ${p.level} · Viajas a ${toCity.cityEs}, ${toCity.countryEs} (+$${p.money}). ¡Prestigio en aumento!`;
      }
      case 'duel_win_stay': {
        const unlocks = String(p.unlocked ?? '').trim();
        return unlocks
          ? `¡Victoria ante ${p.rivalName}! Subiste al Nivel ${p.level} (+$${p.money}). Desbloqueado: ${unlocks}.`
          : `¡Victoria ante ${p.rivalName}! Subiste al Nivel ${p.level} (+$${p.money}). ¡Más cerca de la próxima ciudad!`;
      }
      case 'city_traveled': {
        const city = getWorldCityByCode(String(p.cityCode ?? 'mx'));
        return `Tu panadería ahora atiende desde ${city.cityEs}, ${city.countryEs}. ¡Todo tu progreso y muebles se conservan!`;
      }
      case 'city_locked': {
        const city = getWorldCityByCode(String(p.cityCode ?? 'mx'));
        return `${city.cityEs} se desbloquea al alcanzar el Nivel ${p.level}.`;
      }
      case 'duel_lost': {
        const city = getWorldCityByCode(String(p.countryCode ?? 'mx'));
        return `Perdiste el duelo en ${city.cityEs}. Tu XP bajó al 50%; junta XP para retar de nuevo a ${p.rivalName}.`;
      }
      case 'bakery_open':
        return '¡Ya abrimos! Ya están llegando clientes y pedidos.';
      case 'bakery_closed':
        return 'Puerta cerrada. Terminando de atender a quienes siguen adentro.';
      case 'flour_no_money':
        return 'No te alcanza el dinero para comprar harina.';
      case 'flour_full':
        return 'El almacén de harina ya está lleno.';
      case 'flour_bought':
        return `Compraste ${p.kg} kg de harina fresca.`;
      case 'ovens_busy':
        return 'Todos los hornos están ocupados ahorita.';
      case 'display_full':
        return `La vitrina de ${getProductText((p.productId as ProductId) || 'baguette', 'es').shortName} ya está llena.`;
      case 'need_flour':
        return 'Se acabó la harina. Compra un costal en el almacén.';
      case 'baking_started':
        return `Horneando charola de ${getProductText((p.productId as ProductId) || 'baguette', 'es').shortName}...`;
      case 'upgrade_locked':
        return `Requiere Nivel ${p.level} para desbloquear ${getUpgradeText((p.upgradeId as UpgradeId) || 'ovenSpeed', 'es').name}.`;
      case 'upgrade_no_money':
        return 'Saldo insuficiente para esta mejora.';
      case 'upgrade_bought':
        return `Mejora instalada: ${getUpgradeText((p.upgradeId as UpgradeId) || 'ovenSpeed', 'es').name} (Niv. ${p.level}).`;
      case 'new_day': {
        const featuredId = p.featuredId as ProductId | undefined;
        if (featuredId) {
          return `¡Comienza el Día ${p.day}! Especial del Día (+35%): ${getProductText(featuredId, 'es').shortName}.`;
        }
        return `¡Comienza el Día ${p.day}! Nuevas misiones diarias disponibles.`;
      }
      case 'tickets_not_enough':
        return 'No tienes suficientes Tickets.';
      case 'boost_activated':
        return `Potenciador activado: ${getGoldenRewardText((p.rewardId as GoldenRewardId) || 'doubleRevenueBoost', 'es').name}.`;
      case 'reward_unlocked':
        return `Recompensa desbloqueada: ${getGoldenRewardText((p.rewardId as GoldenRewardId) || 'decorFloralArch', 'es').name}.`;
      case 'vip_critic_ticket':
        return `¡Crítico satisfecho! Dejó +${p.tickets} Tickets.`;
      case 'vip_frequent_ticket':
        return `Cliente frecuente dejó +${p.tickets} Ticket${Number(p.tickets) > 1 ? 's' : ''}.`;
      case 'vip_critic_bonus':
        return `¡Crítico encantado! Dejó una propina especial de +$${p.amount}.`;
      case 'vip_frequent_bonus':
        return `Cliente frecuente VIP dejó +$${p.amount} de propina extra.`;
      case 'mission_claimed':
        return `Misión completada. ¡Recompensa reclamada!`;
      case 'achievement_claimed':
        return `Logro desbloqueado: ${ACHIEVEMENTS_TRANSLATIONS.es[String(p.achievementId)]?.title ?? ''}. ¡Recompensa reclamada!`;
      case 'ad_double_rev': {
        const tks = Number(p.tickets ?? 0);
        return tks > 0
          ? `Anuncio completado: ¡Ganancias 2× $ (2 min) y +${tks} Tickets!`
          : 'Anuncio completado: ¡Ganancias duplicadas (2× $) durante 2 minutos!';
      }
      case 'ad_free_tickets': {
        const tks = Number(p.tickets ?? 3);
        return `Anuncio completado: ¡Recibiste +${tks} Ticket${tks === 1 ? '' : 's'}!`;
      }
      case 'referral_tickets_credited': {
        const tks = Number(p.tickets ?? 1);
        return `¡Bono de referidos (+10%)! Acreditados +${tks} Ticket${tks === 1 ? '' : 's'} de tus invitados.`;
      }
      case 'paypal_payout_submitted': {
        const tks = Number(p.tickets ?? 0);
        return `Solicitud PayPal enviada (${tks.toLocaleString()} Tickets) · Estado: Pendiente / En revisión.`;
      }
      case 'item_placed':
        return `Objeto ubicado en el local: ${getMovableObjectName((p.itemId as MovableObjectId) || 'toolPrecisionScale', 'es')}.`;
      case 'placement_blocks_path':
        return 'No puedes colocar aquí: bloquea el paso entre la entrada y el mostrador.';
      case 'placement_requires_table':
        return 'Este objeto de sobremesa debe colocarse encima de una mesa o mostrador libre.';
      case 'offline_doubled':
        return `¡Ganancias offline duplicadas! Recibiste +$${p.amount}.`;
      case 'offline_claimed':
        return `Ganancias offline reclamadas: +$${p.amount}.`;
      case 'daily_streak_claimed': {
        const tks = Number(p.tickets ?? 0);
        return tks > 0
          ? `¡Regalo Diario (Día ${p.day})! +$${p.money} y +${tks} Ticket${tks > 1 ? 's' : ''}.`
          : `¡Regalo Diario (Día ${p.day})! +$${p.money}.`;
      }
      case 'save_loaded':
        return 'Progreso cargado automáticamente.';
      case 'shop_item_locked':
        return `Requiere Nivel ${p.level} para comprar ${getShopItemText((p.itemId as ShopItemId) || 'toolPrecisionScale', 'es').name}.`;
      case 'shop_item_bought':
        return `Artículo adquirido: ${getShopItemText((p.itemId as ShopItemId) || 'toolPrecisionScale', 'es').name}.`;
      case 'shop_item_bought_stored':
        return `Adquirido y guardado en almacén (local lleno): ${getShopItemText((p.itemId as ShopItemId) || 'toolPrecisionScale', 'es').name}.`;
      case 'item_stored':
        return `Almacenado en inventario (-$${p.cost ?? 49}, conserva su nivel): ${getMovableObjectName((p.itemId as MovableObjectId) || 'toolPrecisionScale', 'es')}.`;
      case 'store_no_money':
        return `Necesitas $${p.cost ?? 49} para almacenar este objeto en tu inventario.`;
      case 'item_level_upgraded':
        return `¡${getMovableObjectName((p.itemId as MovableObjectId) || 'toolPrecisionScale', 'es')} mejorado a Nivel ${p.level}/25 en esta ciudad!`;
      case 'item_max_level':
        return `Este objeto ya alcanzó el Nivel máximo (Nivel ${p.maxLevel ?? 25}) en esta ciudad.`;
      case 'shop_floor_full':
        return 'Sin espacio libre en el suelo. Retira otro objeto o amplía el local para colocarlo.';
      case 'coin_pack_credited': {
        const tks = Number(p.tickets ?? 0);
        return tks > 0
          ? `¡Transferencia confirmada (${p.ref})! +$${p.money} y +${tks} Tickets acreditados.`
          : `¡Transferencia confirmada (${p.ref})! +$${p.money} acreditados.`;
      }
      case 'rush_hour_start':
        return '¡Hora Pico activa (20s)! Llegan más clientes y todas las propinas valen el doble (×2).';
      case 'session_mission_claimed': {
        const doubled = Number(p.doubled ?? 0) === 1;
        const boostSec = Number(p.boostSeconds ?? 0);
        const boostKind = String(p.boostKind ?? '');
        const boostTxt =
          boostSec > 0
            ? boostKind === 'turbo_oven'
              ? ` + Turbo Horno ${boostSec}s`
              : ` + Ganancias 2× ${boostSec}s`
            : '';
        return `${doubled ? '¡Recompensa ×2 reclamada!' : '¡Misión completada!'} +$${p.money}${boostTxt}. Nueva misión lista.`;
      }
      case 'expansion_bought':
        return `¡Local ampliado a Etapa ${p.stage}! Ya puedes mover y colocar muebles en el nuevo espacio.`;
      case 'expansion_no_money':
        return 'Saldo insuficiente para ampliar el local.';
      case 'thief_alert':
        return '¡Aguas! Entró un ladrón a la panadería. ¡Tócalo para correrlo!';
      case 'thief_alert_expert':
        return '¡Aguas! Entró un ladrón nocturno. ¡Tócalo rápido antes de que escape!';
      case 'thief_caught':
        return `¡Atrapaste al ladrón! Recibiste +$${p.amount} de recompensa vecinal.`;
      case 'thief_caught_guard':
        return `¡Tu velador detuvo al ladrón! Recompensa: +$${p.amount}.`;
      case 'thief_escaped':
        return `El ladrón se llevó ${p.itemsLost} pieza(s). Mejora la seguridad del local.`;
      case 'thief_escaped_cash':
        return `El ladrón escapó con $${p.amount} de la caja. Refuerza tu seguridad.`;
      case 'security_upgraded': {
        const secNames: Record<string, string> = {
          alarm: 'Alarma',
          cameras: 'Cámaras',
          reinforced_locks: 'Chapas reforzadas',
          guard: 'Velador nocturno',
        };
        const label = secNames[String(p.upgradeId ?? '')] ?? 'Seguridad';
        return `¡${label} mejorado a nivel ${p.level ?? 1}!`;
      }
      case 'staff_hired':
        return `¡Nuevo integrante en el equipo: ${p.name}!`;
      case 'staff_trained':
        return `¡${p.name} subió a nivel ${p.level} y animó a todo el equipo!`;
      case 'staff_skill_no_money':
        return `Te faltan $${p.cost} para mejorar ${p.skill === 'speed' ? 'la rapidez' : 'la capacidad'}.`;
      case 'staff_skill_upgraded':
        return `¡${p.name} mejoró ${p.skill === 'speed' ? 'Rapidez' : 'Capacidad'} a nivel ${p.level}!`;
      case 'floor_zone_no_money': {
        const zone = FLOOR_ZONES_CATALOG.find((z) => z.id === p.zoneId);
        return `Necesitas $${p.cost} para abrir ${zone?.shortNameEs ?? 'esta área'}.`;
      }
      case 'floor_zone_unlocked': {
        const zone = FLOOR_ZONES_CATALOG.find((z) => z.id === p.zoneId);
        return `¡Listo! Ya abriste ${zone?.nameEs ?? 'una nueva área'}.`;
      }
      case 'wall_color_bought':
        return `Pintura aplicada: ${getWallColorConfig(String(p.colorId ?? '')).nameEs}.`;
      case 'wall_color_applied':
        return `Color de pared cambiado a ${getWallColorConfig(String(p.colorId ?? '')).nameEs}.`;
      case 'wall_color_no_money':
        return 'No te alcanza para este color de pared.';
      case 'patio_bought':
        return p.side === 'left'
          ? '¡Terraza izquierda abierta! Ya puedes poner mesas y sillas afuera.'
          : '¡Terraza derecha abierta! Ya puedes poner mesas y sillas afuera.';
      case 'patio_no_money':
        return 'No te alcanza para abrir la terraza.';
      case 'parking_bought':
        return '¡Zona de reparto lista! Ya llegan repartidores por pedidos.';
      case 'parking_no_money':
        return 'No te alcanza para habilitar la zona de reparto.';
      case 'takeaway_completed':
        return `¡Caja para llevar entregada (${p.count} piezas)! Cobraste +$${p.money} con bono.`;
      case 'layout_preset_saved':
        return `Acomodo guardado en Diseño ${p.slot}.`;
      case 'layout_preset_applied':
        return `Diseño ${p.slot} aplicado al local y terraza.`;
      case 'floor_style_bought':
        return `Nuevo piso instalado: ${getFloorStyleConfig(String(p.styleId ?? '')).nameEs}.`;
      case 'floor_style_applied':
        return `Piso cambiado a ${getFloorStyleConfig(String(p.styleId ?? '')).nameEs}.`;
      case 'floor_style_no_money':
        return `Necesitas $${p.cost ?? 0} para instalar el piso ${getFloorStyleConfig(String(p.styleId ?? '')).nameEs}.`;
      case 'bakery_cleaned':
        return `¡Local impecable al 100%! (+${p.xp ?? 2} XP · mejores propinas y reseñas).`;
      case 'golden_pull_bonus':
        return `¡Punto Dorado perfecto en ${getProductText((p.productId as ProductId) || 'baguette', 'es').shortName}! +${p.goldenUnits ?? 1} pzas doradas (+$${p.bonus ?? 0} propina calidad).`;
      case 'oven_overbaked_waste':
        return `¡Se pasó la charola de ${getProductText((p.productId as ProductId) || 'baguette', 'es').shortName}! Merma de ${p.waste ?? 1} pzas (-$${p.wasteCost ?? 0}).`;
      case 'table_cleaned':
        return 'Mesa y salón limpios · Reputación protegida.';
      case 'inspection_warning':
        return `¡Inspección sanitaria sorpresa en ${p.seconds ?? 15}s! Limpia pisos y mesas para evitar multa ($${p.fine ?? 0}).`;
      case 'inspection_passed':
        return `¡Inspección sanitaria aprobada! Salón impecable (+${p.xp ?? 6} XP · mejor reputación).`;
      case 'inspection_failed':
        return `Multa sanitaria (-$${p.fine ?? 0}) por falta de higiene en el salón.`;
      default:
        return null;
    }
  }

  switch (spec.key) {
    case 'duel_ready': {
      const city = getWorldCityByCode(String(p.countryCode ?? 'mx'));
      return `XP full! Master Baker Challenge in ${city.cityEn}, ${city.countryEn}!`;
    }
    case 'duel_win_unlocks': {
      const toCity = getWorldCityByCode(String(p.toCityCode ?? 'mx'));
      return `Victory over ${p.rivalName}! Level ${p.level} · Moved to ${toCity.cityEn}, ${toCity.countryEn}. Unlocked: ${p.unlockedEn ?? p.unlocked}.`;
    }
    case 'duel_win': {
      const toCity = getWorldCityByCode(String(p.toCityCode ?? 'mx'));
      const tks = Number(p.tickets ?? 0);
      return tks > 0
        ? `Victory over ${p.rivalName}! Level ${p.level} · Traveling to ${toCity.cityEn}, ${toCity.countryEn} (+$${p.money}, +${tks} Tickets).`
        : `Victory over ${p.rivalName}! Level ${p.level} · Traveling to ${toCity.cityEn}, ${toCity.countryEn} (+$${p.money}). Bakery prestige rising!`;
    }
    case 'duel_win_stay': {
      const unlocks = String(p.unlockedEn ?? p.unlocked ?? '').trim();
      return unlocks
        ? `Victory over ${p.rivalName}! Reached Level ${p.level} (+$${p.money}). Unlocked: ${unlocks}.`
        : `Victory over ${p.rivalName}! Reached Level ${p.level} (+$${p.money}). Getting closer to the next city!`;
    }
    case 'city_traveled': {
      const city = getWorldCityByCode(String(p.cityCode ?? 'mx'));
      return `Your bakery is now open in ${city.cityEn}, ${city.countryEn}. All progress and furniture preserved!`;
    }
    case 'city_locked': {
      const city = getWorldCityByCode(String(p.cityCode ?? 'mx'));
      return `${city.cityEn} unlocks once you reach Level ${p.level}.`;
    }
    case 'duel_lost': {
      const city = getWorldCityByCode(String(p.countryCode ?? 'mx'));
      return `Duel lost in ${city.cityEn}. Your XP dropped by 50%; earn XP again to rematch ${p.rivalName}.`;
    }
    case 'bakery_open':
      return 'Bakery is now open to customers.';
    case 'bakery_closed':
      return 'Doors closed. Finishing up with customers inside.';
    case 'flour_no_money':
      return 'Not enough funds to buy flour.';
    case 'flour_full':
      return 'Flour storage is full.';
    case 'flour_bought':
      return `Bought ${p.kg} kg of fresh flour.`;
    case 'ovens_busy':
      return 'All ovens are currently busy.';
    case 'display_full':
      return `${getProductText((p.productId as ProductId) || 'baguette', 'en').shortName} display is full.`;
    case 'need_flour':
      return 'Out of flour. Buy a bag in storage.';
    case 'baking_started':
      return `Baking a batch of ${getProductText((p.productId as ProductId) || 'baguette', 'en').shortName}...`;
    case 'upgrade_locked':
      return `Requires Level ${p.level} to unlock ${getUpgradeText((p.upgradeId as UpgradeId) || 'ovenSpeed', 'en').name}.`;
    case 'upgrade_no_money':
      return 'Not enough funds for this upgrade.';
    case 'upgrade_bought':
      return `Upgrade installed: ${getUpgradeText((p.upgradeId as UpgradeId) || 'ovenSpeed', 'en').name} (Lv. ${p.level}).`;
    case 'new_day': {
      const featuredId = p.featuredId as ProductId | undefined;
      if (featuredId) {
        return `Day ${p.day} begins! Today’s Special (+35%): ${getProductText(featuredId, 'en').shortName}.`;
      }
      return `Day ${p.day} begins! New daily missions available.`;
    }
    case 'tickets_not_enough':
      return 'Not enough Tickets.';
    case 'boost_activated':
      return `Boost activated: ${getGoldenRewardText((p.rewardId as GoldenRewardId) || 'doubleRevenueBoost', 'en').name}.`;
    case 'reward_unlocked':
      return `Reward unlocked: ${getGoldenRewardText((p.rewardId as GoldenRewardId) || 'decorFloralArch', 'en').name}.`;
    case 'vip_critic_ticket':
      return `Satisfied critic! Left +${p.tickets} Tickets.`;
    case 'vip_frequent_ticket':
      return `Regular VIP left +${p.tickets} Ticket${Number(p.tickets) > 1 ? 's' : ''}.`;
    case 'vip_critic_bonus':
      return `Delighted critic! Left a generous +$${p.amount} cash tip.`;
    case 'vip_frequent_bonus':
      return `Regular VIP left an extra +$${p.amount} tip.`;
    case 'mission_claimed':
      return 'Mission complete. Reward claimed!';
    case 'achievement_claimed':
      return `Achievement unlocked: ${ACHIEVEMENTS_TRANSLATIONS.en[String(p.achievementId)]?.title ?? ''}. Reward claimed!`;
    case 'ad_double_rev': {
      const tks = Number(p.tickets ?? 0);
      return tks > 0
        ? `Ad completed: 2× $ revenue (2 min) and +${tks} Tickets!`
        : 'Ad completed: Double revenue (2× $) active for 2 minutes!';
    }
    case 'ad_free_tickets': {
      const tks = Number(p.tickets ?? 3);
      return `Ad completed: Received +${tks} Ticket${tks === 1 ? '' : 's'}!`;
    }
    case 'referral_tickets_credited': {
      const tks = Number(p.tickets ?? 1);
      return `Referral bonus (+10%)! Credited +${tks} Ticket${tks === 1 ? '' : 's'} from your invitees.`;
    }
    case 'paypal_payout_submitted': {
      const tks = Number(p.tickets ?? 0);
      return `PayPal request submitted (${tks.toLocaleString()} Tickets) · Status: Pending / Under review.`;
    }
    case 'item_placed':
      return `Item positioned in bakery: ${getMovableObjectName((p.itemId as MovableObjectId) || 'toolPrecisionScale', 'en')}.`;
    case 'placement_blocks_path':
      return 'Cannot place here: blocks the walkway between entrance and counter.';
    case 'placement_requires_table':
      return 'This tabletop item must be placed on top of a free table or counter.';
    case 'offline_doubled':
      return `Offline earnings doubled! Received +$${p.amount}.`;
    case 'offline_claimed':
      return `Offline earnings claimed: +$${p.amount}.`;
    case 'daily_streak_claimed': {
      const tks = Number(p.tickets ?? 0);
      return tks > 0
        ? `Daily Gift (Day ${p.day})! +$${p.money} & +${tks} Ticket${tks > 1 ? 's' : ''}.`
        : `Daily Gift (Day ${p.day})! +$${p.money}.`;
    }
    case 'save_loaded':
      return 'Progress loaded automatically.';
    case 'shop_item_locked':
      return `Requires Level ${p.level} to buy ${getShopItemText((p.itemId as ShopItemId) || 'toolPrecisionScale', 'en').name}.`;
    case 'shop_item_bought':
      return `Item purchased: ${getShopItemText((p.itemId as ShopItemId) || 'toolPrecisionScale', 'en').name}.`;
    case 'shop_item_bought_stored':
      return `Purchased and kept in storage (floor full): ${getShopItemText((p.itemId as ShopItemId) || 'toolPrecisionScale', 'en').name}.`;
    case 'item_stored':
      return `Stored in inventory (-$${p.cost ?? 49}, level preserved): ${getMovableObjectName((p.itemId as MovableObjectId) || 'toolPrecisionScale', 'en')}.`;
    case 'store_no_money':
      return `You need $${p.cost ?? 49} to store this item in your inventory.`;
    case 'item_level_upgraded':
      return `${getMovableObjectName((p.itemId as MovableObjectId) || 'toolPrecisionScale', 'en')} upgraded to Level ${p.level}/25 in this city!`;
    case 'item_max_level':
      return `This item has already reached Max Level (Level ${p.maxLevel ?? 25}) in this city.`;
    case 'shop_floor_full':
      return 'No free floor tile right now. Store another item or expand your bakery first.';
    case 'coin_pack_credited': {
      const tks = Number(p.tickets ?? 0);
      return tks > 0
        ? `Transfer confirmed (${p.ref})! +$${p.money} & +${tks} Tickets credited.`
        : `Transfer confirmed (${p.ref})! +$${p.money} credited.`;
    }
    case 'rush_hour_start':
      return 'Rush Hour active (20s)! More customers arriving and all tips are doubled (2×).';
    case 'session_mission_claimed': {
      const doubled = Number(p.doubled ?? 0) === 1;
      const boostSec = Number(p.boostSeconds ?? 0);
      const boostKind = String(p.boostKind ?? '');
      const boostTxt =
        boostSec > 0
          ? boostKind === 'turbo_oven'
            ? ` + Turbo Oven ${boostSec}s`
            : ` + 2× Revenue ${boostSec}s`
          : '';
      return `${doubled ? '2× Reward claimed!' : 'Mission complete!'} +$${p.money}${boostTxt}. New objective ready.`;
    }
    case 'expansion_bought':
      return `Bakery expanded to Stage ${p.stage}! Place or move furniture into the new floor space.`;
    case 'expansion_no_money':
      return 'Not enough funds to expand the bakery.';
    case 'thief_alert':
      return 'Heads up! A thief snuck into the bakery — tap to stop them!';
    case 'thief_alert_expert':
      return 'Heads up! A night burglar snuck in — tap quickly before they escape!';
    case 'thief_caught':
      return `Thief caught! Earned a +$${p.amount} neighborhood reward.`;
    case 'thief_caught_guard':
      return `Your Night Guard stopped the thief! Reward: +$${p.amount}.`;
    case 'thief_escaped':
      return `The thief ran off with ${p.itemsLost} item(s). Upgrade your security!`;
    case 'thief_escaped_cash':
      return `The thief escaped with $${p.amount} from the register. Upgrade your security!`;
    case 'security_upgraded': {
      const secNames: Record<string, string> = {
        alarm: 'Alarm system',
        cameras: 'Security cameras',
        reinforced_locks: 'Reinforced locks',
        guard: 'Night Guard',
      };
      const label = secNames[String(p.upgradeId ?? '')] ?? 'Security';
      return `${label} upgraded to Level ${p.level ?? 1}!`;
    }
    case 'staff_hired':
      return `Welcome to the team, ${p.name}!`;
    case 'staff_trained':
      return `${p.name} reached Level ${p.level} and boosted team morale!`;
    case 'staff_skill_no_money':
      return `You need $${p.cost} to upgrade ${p.skill === 'speed' ? 'speed' : 'capacity'}.`;
    case 'staff_skill_upgraded':
      return `${p.name}'s ${p.skill === 'speed' ? 'Speed' : 'Capacity'} reached Level ${p.level}!`;
    case 'floor_zone_no_money': {
      const zone = FLOOR_ZONES_CATALOG.find((z) => z.id === p.zoneId);
      return `You need $${p.cost} to unlock ${zone?.shortNameEn ?? 'this area'}.`;
    }
    case 'floor_zone_unlocked': {
      const zone = FLOOR_ZONES_CATALOG.find((z) => z.id === p.zoneId);
      return `New area open: ${zone?.nameEn ?? 'Bakery expansion'}!`;
    }
    case 'wall_color_bought':
      return `Wall paint applied: ${getWallColorConfig(String(p.colorId ?? '')).nameEn}.`;
    case 'wall_color_applied':
      return `Wall color changed to ${getWallColorConfig(String(p.colorId ?? '')).nameEn}.`;
    case 'wall_color_no_money':
      return 'Not enough funds for this wall color.';
    case 'patio_bought':
      return p.side === 'left'
        ? 'Left outdoor patio unlocked! Place chairs and tables outside.'
        : 'Right outdoor patio unlocked! Place chairs and tables outside.';
    case 'patio_no_money':
      return 'Not enough cash to unlock the outdoor patio.';
    case 'parking_bought':
      return 'Delivery parking unlocked! Riders are arriving to pick up orders.';
    case 'parking_no_money':
      return 'Not enough cash to unlock the delivery parking bay.';
    case 'takeaway_completed':
      return `Takeaway combo packed (${p.count} items)! Earned +$${p.money} with bonus payout.`;
    case 'layout_preset_saved':
      return `Current furniture arrangement saved to Layout ${p.slot}.`;
    case 'layout_preset_applied':
      return `Layout ${p.slot} applied to shop and patio.`;
    case 'floor_style_bought':
      return `Floor installed: ${getFloorStyleConfig(String(p.styleId ?? '')).nameEn}.`;
    case 'floor_style_applied':
      return `Floor changed to ${getFloorStyleConfig(String(p.styleId ?? '')).nameEn}.`;
    case 'floor_style_no_money':
      return `Need $${p.cost ?? 0} for ${getFloorStyleConfig(String(p.styleId ?? '')).nameEn}.`;
    case 'bakery_cleaned':
      return `Bakery cleaned to 100%! (+${p.xp ?? 2} XP · happier reviews & tips).`;
    case 'golden_pull_bonus':
      return `Golden Bake perfection on ${getProductText((p.productId as ProductId) || 'baguette', 'en').shortName}! +${p.goldenUnits ?? 1} golden pieces (+$${p.bonus ?? 0} quality tip).`;
    case 'oven_overbaked_waste':
      return `${getProductText((p.productId as ProductId) || 'baguette', 'en').shortName} tray overbaked! ${p.waste ?? 1} wasted (-$${p.wasteCost ?? 0}).`;
    case 'table_cleaned':
      return 'Table and dining area spotless · Reputation protected.';
    case 'inspection_warning':
      return `Surprise health inspection in ${p.seconds ?? 15}s! Clean floors & tables to avoid a $${p.fine ?? 0} fine.`;
    case 'inspection_passed':
      return `Health inspection passed! Spotless bakery (+${p.xp ?? 6} XP · reputation boost).`;
    case 'inspection_failed':
      return `Health inspection fine (-$${p.fine ?? 0}) due to messy tables/floors.`;
    default:
      return null;
  }
}

export const UI_TEXT = {
  es: {
    documentTitle: 'Miga Mía — Simulador de Panadería 3D',
    langLabel: 'Idioma',
    common: {
      close: 'Cerrar',
      cancel: 'Cancelar',
      confirm: 'Confirmar',
      continue: 'Continuar',
      claim: 'Reclamar',
      claimed: 'Reclamada',
      completed: 'Completado',
      inProgress: 'En progreso',
      soundOn: 'Sonido',
      soundMuted: 'Silenciado',
      muteAria: 'Silenciar sonido',
      unmuteAria: 'Activar sonido',
      musicOn: 'Música',
      musicOff: 'Sin música',
      musicMuteAria: 'Silenciar música ambiental',
      musicUnmuteAria: 'Activar música ambiental',
      goldenTickets: 'Billetes Dorados',
      ticketSingular: 'Billete',
      ticketPlural: 'Billetes',
      level: 'Nivel',
      day: 'Día',
    },
    title: {
      gameName: 'Miga Mía',
      creatorCredit: 'Creado por Aleks Valenzuela',
      play: 'Jugar',
      continuePlay: 'Continuar',
      subtitle: 'Hornea, compite y conquista el mundo',
      connectedAs: 'Conectado como:',
      switchAccountBtn: 'Cambiar cuenta / Cerrar sesión',
      tabLogin: 'Iniciar sesión',
      tabRegister: 'Crear cuenta',
      tabGuest: 'Jugar como invitado',
      tabGuestShort: 'Invitado',
      nameLabel: 'Nombre o panadería',
      namePlaceholder: 'Ej. Ana o Panadería Sol',
      contactLabel: 'Correo o teléfono',
      contactPlaceholder: 'tu@correo.com o +52 55 1234 5678',
      passwordLabel: 'Contraseña',
      passwordPlaceholder: 'Mínimo 4 caracteres',
      showPassword: 'Mostrar contraseña',
      hidePassword: 'Ocultar contraseña',
      submitLogin: 'Entrar',
      submitRegister: 'Registrarme',
      orQuickAccess: 'o acceso rápido con',
      socialStepTitle: 'Acceso rápido con {provider}',
      socialInputLabel: 'Nombre o correo de tu perfil',
      socialInputPlaceholder: 'Ej. ana@gmail.com o Chef Sofía',
      socialSubmit: 'Entrar con {provider}',
      socialBack: 'Volver',
      registerNote: 'Crea tu perfil nuevo desde Nivel 1 con guardado independiente.',
      guestHeading: 'Modo Invitado',
      guestDescription:
        'Empieza al instante sin registrarte. Tu progreso se guarda solo en este dispositivo.',
      guestPlayBtn: 'Jugar como invitado',
      guestContinueBtn: 'Continuar como invitado',
      guestSavedLabel: 'Partida guardada:',
      savedResume: 'Retomar partida',
      countriesProgress: '{count}/{total} países',
      controlsHint:
        'Enter: Jugar · Arrastrar: Rotar cámara · Rueda: Zoom · Clic en equipo: Inspeccionar · H: Ocultar panel',
      controlsShort: 'Arrastrar: Rotar · Rueda: Zoom',
      errEmptyName: 'Escribe tu nombre o el de tu panadería (mín. 2 letras).',
      errInvalidContact: 'Ingresa un correo electrónico o teléfono válido (mín. 7 dígitos).',
      errShortPassword: 'La contraseña debe tener al menos 4 caracteres.',
      errDuplicate: 'Ya existe una cuenta registrada con ese correo o teléfono.',
      errNotFound: 'No encontramos una cuenta con ese correo o teléfono.',
      errWrongPassword: 'Contraseña incorrecta. Verifica e intenta de nuevo.',
      errSocialId: 'Escribe tu nombre o correo (mín. 2 caracteres).',
      errInvalidReferral:
        'Código de invitación no encontrado. Déjalo vacío o revisa el código.',
      errSelfReferral: 'No puedes usar tu propio código de invitación.',
      errGeneric: 'No se pudo completar el acceso. Intenta de nuevo.',
      referralCodeLabel: 'Código de invitación (opcional)',
      referralCodePlaceholder: 'Ej. PAN-ANA1A2B3',
      referralDetectedBadge: 'Invitado por {name}',
      copyInviteLink: 'Copiar enlace',
      linkCopied: '¡Copiado!',
      inviteesCountShort: '{count} invitados',
      guestName: 'Panadero Invitado',
      providerGuest: 'Invitado',
      lastProfilePrefix: 'Último perfil:',
      useLastProfile: 'Usar',
      dailyRewardReady: 'Recompensa diaria lista',
      lowPowerActive: 'Modo ligero activo',
      tapForMusicHint: 'Toca para activar música',
    },
    loading: {
      subtitle: 'Horneando tu experiencia...',
      initialRosterNote: '25 clientes y personajes variados se sumarán cada ciertos niveles',
      stageOven: 'Precalentando los hornos de piedra...',
      stageDisplay: 'Acomodando vitrinas y recetas...',
      stageNeighborhood: 'Abriendo las puertas al vecindario...',
      stageReady: '¡Pan recién salido del horno!',
      transitionTitle: 'Preparando escena...',
      transitionSubtitle: 'Acomodando tu panadería y el ritmo del servicio',
      transitionStage1: 'Ordenando bandejas y mostrador...',
      transitionStage2: 'Ajustando iluminación y ambiente...',
      transitionStage3: '¡Listo para continuar!',
      accountTitle: 'Entrando a tu cuenta',
      accountSubtitle: 'Cargando texturas y datos de cuenta...',
      accountStage1: 'Cargando datos de cuenta y progreso...',
      accountStage2: 'Preparando texturas y modelos del local...',
      accountStage3: 'Sincronizando inventario y recompensas...',
      accountStageReady: '¡Cuenta y texturas listas!',
      tipLabel: 'Consejo',
      tips: [
        'Atiende rápido a los clientes para encadenar combos ×1.5, ×2 y ×3 en propinas.',
        'Durante la Hora Pico llegan más vecinos y las propinas valen el doble.',
        'Puedes activar Calidad Baja y 30 FPS en Ajustes para ahorrar batería en cualquier celular.',
        'Completa misiones cortas y reclama tu racha diaria para sumar monedas y Tickets.',
      ],
    },
    intro: {
      closeTitle: 'Cerrar historia',
      skip: 'Omitir',
      back: 'Atrás',
      next: 'Siguiente',
      start: 'Comenzar',
      sceneTooltip: 'Ir a escena',
      scenes: [
        {
          chapter: 'Escena 1 de 4 · El Legado',
          title: 'Heredas una panadería de barrio',
          bodyPrefix: 'Bienvenido, ',
          bodyText:
            'Acabas de recibir las llaves de Miga Mía: un rincón cálido con años de historia y un enorme potencial por despertar.',
        },
        {
          chapter: 'Escena 2 de 4 · El Vecindario',
          title: 'Los vecinos esperan pan recién horneado',
          bodyPrefix: '',
          bodyText:
            'Cada mañana, transeúntes, trabajadores y familias pasan frente a tus vitrinas buscando el aroma irresistible de baguettes crujientes, croissants dorados y hogazas tibias.',
        },
        {
          chapter: 'Escena 3 de 4 · Tu Gestión',
          title: 'Administra harina, hornos y precios',
          bodyPrefix: '',
          bodyText:
            'No tendrás que correr de un lado a otro: dirige el negocio comprando harina fresca, programando hornadas, ajustando precios justos y contratando personal para atender la fila.',
        },
        {
          chapter: 'Escena 4 de 4 · La Meta',
          title: 'Convierte el local en referente de la ciudad',
          bodyPrefix: '',
          bodyText:
            'Invierte tus ganancias en hornos veloces, vitrinas amplias y asistentes autónomos. Conquista a los críticos VIP y transforma tu panadería en la más famosa de toda la ciudad.',
        },
      ],
    },
    guide: {
      button: 'Guía',
      buttonTitle: 'Llamar al panadero guía para repasar el tutorial',
      minimizeTitle: 'Minimizar guía',
      prev: 'Ant.',
      next: 'Siguiente',
      done: 'Entendido',
      stepTooltip: 'Paso',
      steps: [
        {
          kicker: 'Paso 1 de 3 · Horno',
          title: 'Saca tu primera charola',
          speech:
            '¡Bienvenid@! Compra harina y toca Hornear abajo para llenar tus vitrinas de pan calientito.',
          actionLabel: 'Hornear ahora',
        },
        {
          kicker: 'Paso 2 de 3 · Mostrador',
          title: 'Atiende y recoge la caja',
          speech:
            'Con el local abierto, los vecinos entran solos; toca las pilas de dinero o clientes en mesa para cobrar rápido.',
          actionLabel: '',
        },
        {
          kicker: 'Paso 3 de 3 · Crecimiento',
          title: 'Desbloquea zonas y mejoras',
          speech:
            'Toca las parcelas del piso para ampliar el local y cobra tus Misiones para ganar dinero extra y Billetes Dorados.',
          actionLabel: 'Ver Misiones',
        },
      ],
    },
    dialogue: {
      mentorName: 'Clara',
      mentorRole: 'Mentora Panadera',
      vipName: 'Don Aurelio',
      vipRole: 'Crítico Gastronómico VIP',
      replayBtn: 'Repetir',
      replayAria: 'Repetir frase con voz',
      voiceBlips: 'Voz juego',
      voiceSpeech: 'Narrada',
      toggleVoiceAria: 'Alternar entre voz de juego (blips) y voz narrada',
      skipBtn: 'Saltar',
      nextBtn: 'Siguiente',
      fastForwardBtn: 'Ver todo',
      finishBtn: '¡Continuar!',
      tapToContinue: 'Toca para continuar',
      tapToFastForward: 'Toca para acelerar',
      welcomeSceneTag: 'Bienvenida',
      welcomeStartBtn: '¡Abrir panadería!',
      welcomeLines: {
        line1Named:
          '¡Bienvenido, {name}! Qué alegría verte al frente de Miga Mía. ¡Hoy encendemos los hornos de tu gran sueño!',
        line1Anon:
          '¡Qué alegría verte al frente de Miga Mía! Soy Clara, tu mentora, y juntos encenderemos estos hornos.',
        line2Vip:
          '¿Huelo masa fresca? ¡Vaya sorpresa! Si logras hornear baguettes crujientes y croissants dorados, dejaré Billetes Dorados en tu caja.',
        line3Mentor:
          'Compra harina fresca, ajusta precios justos y mejora tu local. ¡Cuando llenes tu barra de XP, te retará el Maestro Panadero de la ciudad!',
        line4Mentor:
          '¡Vence a los campeones de cada ciudad para viajar por 20 países y conquistar el mundo con tus recetas! ¿Listo para hornear?',
      },
      preDuelTag: 'Antes del Duelo',
      preDuelBtn: 'Ver Desafío',
      preDuelMentorLine:
        '¡No te intimides frente a {rival}! Saca cada pan justo en la zona dorada y arma los pedidos VIP en orden exacto.',
      preDuelVipLine:
        '¡Esto se pone emocionante en {city}! Estaré evaluando cada corteza dorada. ¡Que gane el mejor horno!',
      postWinTag: '¡Victoria en {city}!',
      postWinBtn: '¡Reclamar y viajar!',
      postWinRivalLine:
        '¡Increíble aroma y precisión! Has superado mi horno en {city}. ¡Te ganaste con creces el respeto de toda la ciudad!',
      postWinVipLine:
        '¡Bravo, chef! Con esa puntuación de {score} pts y tu conquista en {country}, el mundo entero espera tu próxima sucursal.',
      postLoseTag: 'Tras el Duelo',
      postLoseBtn: 'Volver al horno',
      postLoseRivalLine:
        '¡Buen intento en {city}, pero mi título sigue en pie! Afina tu pulso en el horno y vuelve cuando estés listo para la revancha.',
      postLoseMentorLine:
        '¡Ánimo! Cada hornada te hace más rápido. Llena de nuevo tu barra de XP, mejora tus hornos y la próxima victoria será tuya.',
      arrivalTag: 'Nueva sede · {country}',
      arrivalBtn: '¡A hornear!',
      arrivalMentorLine:
        '¡Aterrizamos en {city}, {country}! Disfruta su clima ({climate}) y estrena tu nueva receta local: {recipe}.',
      arrivalMentorLineNoRecipe:
        '¡Aterrizamos en {city}, {country}! Disfruta su clima ({climate}) y conquista al vecindario con tu aroma recién horneado.',
      arrivalRivalLine:
        'Así que tú eres la nueva sensación que llegó a {city}. Aquí amamos {specialty}... ¡espero verte pronto en mi duelo!',
    },
    topBar: {
      cash: 'Caja',
      cashTitle: 'Caja actual',
      lvShort: 'Nv.',
      duelBtn: '¡Duelo!',
      duelTitle: '¡XP completa! Enfrenta al Maestro Panadero para subir de nivel',
      ticketsTitle: 'Tickets / Migas de Oro (clic para Especiales)',
      popShort: 'Pop.',
      popTitle: 'Popularidad',
      flourTitle: 'Harina en almacén',
      conqueredShort: 'países',
      countriesConqueredTitle: 'Países conquistados: {count} de {total}',
      dailyGiftBtn: 'Regalo',
      dailyGiftReady: 'Listo',
      dailyGiftTitle: 'Regalo Diario (Racha de 7 días)',
      comboLabel: 'Combo',
      comboTitle: 'Racha de entregas rápidas sin clientes molestos',
      rushHourTitle: '¡Hora Pico!',
      rushHourTips: 'Propinas ×2',
      rushHourCueSub: 'Llegan más vecinos · Propinas al doble',
      renameBakeryTitle: 'Cambiar nombre de la panadería',
      mapBtn: 'Mapa',
      mapOpenTitle: 'Abrir mapa mundial de ciudades',
      mapNewBadge: '¡Nueva!',
      mapNextShort: 'Próx. Nv.{lv}',
      mapRemainingShort: '-{rem} nv.',
      mapAllShort: '20/20',
      ratingTitle:
        'Calificación del local ({rating}★) · Bonos de tráfico pasivo: 3.5★ (+10%), 4.5★ (+18%), 5.0★ (+28%)',
      ratingBonusShort: '+{pct}%',
    },
    bottomBar: {
      speedAria: 'Velocidad del juego',
      pause: 'Pausa',
      pauseTitle: 'Pausar simulación (Espacio)',
      speedTitle: 'Velocidad',
      rotLeft: 'Rotar cámara izquierda (Q)',
      rotRight: 'Rotar cámara derecha (E)',
      zoomIn: 'Acercar vista',
      zoomOut: 'Alejar vista',
      resetCam: 'Centrar vista isométrica (R)',
      missions: 'Misiones y Logros',
      stats: 'Estadísticas del negocio',
      shop: 'Tienda de Billetes Dorados',
      rewards: 'Recompensas y Referidos',
      design: 'Ampliar y pintar local',
      openTitle: 'Panadería abierta (clic para cerrar)',
      closedTitle: 'Panadería cerrada (clic para abrir)',
      settings: 'Ajustes y guía',
      manage: 'Gestionar panadería',
      openDockTitle: 'Abrir panel de gestión (Tecla H)',
      hideDockTitle: 'Ocultar panel de gestión (Tecla H)',
    },
    dock: {
      tabBake: 'Hornear y Stock',
      tabUpgrades: 'Mejoras',
      tabFinances: 'Finanzas',
      tabAchievements: 'Logros',
      tabStaff: 'Personal y Seguridad',
      tabRecipes: 'Recetas y Bebidas',
      recipesTitle: 'Laboratorio de Recetas y Bebidas de Especialidad',
      recipesSubtitle: 'Investiga productos con $ y gana XP de Maestría (Nv. 1-5) para aumentar el precio de venta.',
      researchBtn: 'Investigar',
      researchedBadge: 'Desbloqueado',
      beverageBadge: 'Bebida',
      specialtyBadge: 'Especialidad',
      masteryLevel: 'Maestría Nv.',
      masteryBonus: '+3% valor de venta por nivel',
      cateringPill: 'Encargo',
      cateringDeliver: 'Entregar Pedido',
      staffTitle: 'Equipo de Personal y Seguridad Antirrobo',
      hireWaiter: 'Contratar Mesero',
      hireBaker: 'Contratar Chef Panadero',
      hireOperator: 'Contratar Operario',
      train: 'Entrenar',
      fire: 'Despedir',
      waiterRole: 'Mesero (Propinas y Servicio)',
      bakerRole: 'Chef (Velocidad de Horno)',
      operatorRole: 'Operario (Eficiencia)',
      securityTitle: 'Sistemas de Seguridad Antirrobo',
      alarm: 'Alarma antirrobo',
      cameras: 'Cámaras de vigilancia',
      locks: 'Cerraduras reforzadas',
      guard: 'Guardia de seguridad',
      securityDesc: 'Reduce drásticamente la frecuencia de robos durante el ciclo de 24 horas.',
      designBtn: 'Ampliar / Paredes',
      ovens: 'Hornos',
      adBoostBtn: '2× $ (Anuncio)',
      adBoostTitle: 'Ver anuncio de 5s para duplicar ganancias por 2 minutos',
      flourBtn: '+Harina',
      hide: 'Ocultar',
      hideTitle: 'Ocultar panel para ver el escenario 3D (Tecla H)',
      priceDeal: 'Oferta (+Pop)',
      priceFair: 'Precio justo',
      priceHigh: 'Margen alto',
      priceExpensive: 'Caro (Riesgo)',
      unlockLevelMsg: 'Se desbloquea automáticamente al alcanzar el Nivel {level} de panadería.',
      unlockTartaMsg: 'Desbloquea el Recetario Gourmet en Mejoras para hornear tartas.',
      goToUpgrades: 'Ir a Mejoras →',
      currentLevel: 'Nivel actual',
      uds: 'uds',
      baking: 'Horneando',
      priceDown: 'Bajar precio',
      priceUp: 'Subir precio',
      bakeBtn: 'Hornear',
      auto: 'Auto',
      autoTitle: 'Activar/desactivar auto-horneado por el Maestro Panadero',
      requiresLevel: 'Requiere Nivel',
      maxLevel: 'Nivel máximo',
      upgradeBtn: 'Mejorar',
      salesRevenue: 'Ingresos por ventas',
      customersServed: 'clientes atendidos',
      flourAndRent: 'Costos harina y renta',
      rentPerCycle: 'Renta/sueldos',
      perCycle: 'ciclo',
      netProfit: 'Beneficio neto',
      upgradesSpent: 'Mejoras invertidas',
      prodAndSat: 'Producción y Satisfacción',
      batches: 'lotes',
      lostCustomers: 'Clientes perdidos',
      adBonusesTitle: 'Bonificaciones rápidas (Anuncio de 5s):',
      adDoubleBtn: 'Ver anuncio para duplicar ganancias',
      adTicketsBtn: 'Ver anuncio para recibir Billetes Dorados gratis',
      buyCoinsBtn: 'Comprar Monedas',
      boost2xOven: '2× Horno',
      dailySpecialBadge: 'Especial del Día',
      dailySpecialBonus: '+35% $ y XP',
    },
    missions: {
      title: 'Misiones de la Panadería',
      subtitle:
        'Completa objetivos para ganar dinero, subir de nivel (XP) y conseguir Billetes Dorados.',
      dailyTab: 'Diarias',
      sideTab: 'Secundarias',
      storyTab: 'Historia',
      achievementsTab: 'Logros',
      rewardLabel: 'Recompensa:',
      dailyFoot: 'Las misiones diarias se renuevan al iniciar cada nuevo día.',
      sideFoot: 'Retos paralelos de oficio, decoración y racha con premios extra.',
      storyFoot: 'Completa los hitos de historia para hacer crecer tu legado.',
      achFoot: 'Los logros progresivos otorgan recompensas únicas al completar hitos.',
    },
    stats: {
      title: 'Estadísticas del Negocio',
      subtitle: 'Resumen histórico de ventas, costos, rentabilidad y clientela de tu panadería.',
      totalSold: 'Total panes vendidos',
      batchesBaked: 'lotes horneados',
      totalRevenue: 'Ingresos totales',
      popularity: 'Popularidad',
      ingredientSpend: 'Gastos en ingredientes',
      flourBought: 'sacos de harina comprados',
      netProfit: 'Ganancia neta',
      includesRent: 'Incluye ${amount} de renta y sueldos',
      vipServed: 'Clientes VIP atendidos',
      ticketsEarned: 'Billetes Dorados obtenidos',
      investment: 'Inversión y Servicio',
      upgradesAndLost: '{upgrades} mejoras · {lost} clientes perdidos',
      salesByBread: 'Ventas por tipo de pan',
      eachUnit: 'c/u',
      footer: 'Las cifras se guardan automáticamente con tu partida.',
    },
    shop: {
      title: 'Tienda de la Panadería',
      subtitle:
        'Objetos útiles, adornos 3D, maquinaria industrial, recompensas VIP y paquetes de monedas.',
      yourTickets: 'Billetes',
      yourCash: 'Tu Caja',
      tabTools: 'Objetos',
      tabOrnaments: 'Adornos',
      tabMachines: 'Máquinas',
      tabVip: 'VIP',
      tabPaypal: 'Canjear / PayPal',
      tabCoins: 'Monedas',
      moveItemBtn: 'Mover',
      storeItemBtn: 'Retirar',
      placeItemBtn: 'Colocar',
      storedTag: 'En almacén',
      toolsSection: 'Objetos y Herramientas Útiles',
      ornamentsCashSection: 'Adornos 3D de Fachada y Local ($)',
      machinesSection: 'Maquinaria Industrial 3D',
      coinsSection: 'Paquetes de Monedas',
      coinsSubtitle: 'Elige un paquete para continuar con tu recarga de monedas.',
      buyBtn: 'Comprar',
      ownedTag: 'Adquirido',
      requiresLv: 'Requiere Nv. {lv}',
      popularBadge: 'Popular',
      bestValueBadge: 'Mejor valor',
      selectPackBtn: 'Elegir paquete',
      transferTitle: 'Pago por Transferencia',
      transferSubtitle: 'Revisa los datos bancarios y confirma para acreditar tus monedas de forma segura.',
      transferBeneficiary: 'Beneficiario',
      transferBank: 'Banco',
      transferAccount: 'CLABE / IBAN',
      transferReference: 'Referencia única',
      transferAmount: 'Importe',
      transferIncludes: 'Incluye:',
      transferCopy: 'Copiar',
      transferCopied: 'Copiado',
      transferSimNote: 'La acreditación se confirma al instante y queda ligada a tu panadería.',
      transferConfirmBtn: 'Confirmar transferencia',
      transferProcessing: 'Verificando transferencia...',
      transferBackBtn: 'Volver a paquetes',
      transferSuccessTitle: '¡Transferencia acreditada!',
      transferSuccessBody: 'Se agregaron +${money} y +{tickets} Billetes (Ref. {ref}).',
      transferSuccessBodyCashOnly: 'Se agregaron +${money} a tu caja (Ref. {ref}).',
      transferErrMsg: 'No se pudo completar la transferencia. Intenta con otro paquete.',
      vipServed: 'Clientes VIP atendidos:',
      totalTicketsEarned: 'Billetes Dorados obtenidos en total:',
      adTitle: 'Bonificaciones por Anuncio (5s)',
      adDesc: 'Mira un anuncio breve para obtener Billetes Dorados gratis o duplicar tus ventas.',
      adTicketsBtn: 'Ver anuncio para recibir Billetes Dorados gratis',
      adDoubleBtn: 'Ver anuncio para duplicar ganancias',
      boostsSection: 'Potenciadores Temporales',
      decorSection: 'Decoraciones 3D Especiales (Billetes)',
      perksSection: 'Mejoras Exclusivas',
      active: 'Activo:',
      installed3D: 'Instalado en 3D',
      unlocked: 'Desbloqueado',
      duration2m: 'Duración: 2 min',
      permanent: 'Permanente',
      obtained: 'Obtenido',
      add2m: 'Sumar +2 min',
      redeem: 'Canjear',
      footerHint: 'Invierte en herramientas, adornos 3D y maquinaria para escalar tu panadería.',
      backToShop: 'Volver al negocio',
    },
    offline: {
      title: '¡Bienvenido de vuelta!',
      away: 'Fuera',
      max8h: '(máx. 8h)',
      generated: 'La panadería generó en tu ausencia:',
      subtitle: 'Incluye ventas automáticas netas según tu popularidad y mejoras.',
      doubleAd: 'Duplicar con anuncio (x2)',
      claimBtn: 'Reclamar',
    },
    ad: {
      header: 'Espacio Publicitario Recompensado',
      ready: 'Listo',
      sponsorPrefix: 'Espacio patrocinado',
      rewardPrefix: 'Recompensa:',
      completed: 'Anuncio completado',
      watching: 'Viendo anuncio...',
      claim: 'Reclamar recompensa',
      wait: 'Espera {s}s para reclamar',
    },
    challenge: {
      headerKicker: 'Nivel {lv} completado · 100% XP',
      title: '¡Desafío del Maestro Panadero!',
      champion: 'Campeón',
      goalBanner: 'Objetivo: alcanza {target} pts o vence a {rival} en {sec}s',
      duration: 'Duración',
      rivalGoal: 'Meta rival',
      promotion: 'Ascenso',
      rewardsTitle: 'Recompensas por superar el duelo',
      unlockLevel: 'Desbloqueo de Nivel {lv}',
      newContent: 'Nuevo contenido:',
      later: 'Más tarde',
      acceptDuel: '¡Aceptar Duelo!',
    },
    duel: {
      yourBakery: 'Tu Panadería',
      briefingBadge: 'Reto del Duelo',
      briefingGoal: 'Alcanza {target} pts o supera a {rival} antes de que acaben los {sec}s.',
      briefingOvenHint: 'Horno exacto: saca en la zona dorada',
      briefingComboHint: 'Pedido VIP: arma la bandeja en orden',
      briefingRewardLabel: 'Recompensa:',
      startDuelBtn: '¡Comenzar Duelo!',
      targetGoalTag: 'Meta: {target} pts',
      aheadTag: 'Arriba +{diff}',
      behindTag: 'Rival +{diff}',
      tiedTag: '¡Empate!',
      toGoalTag: 'A {gap} de la meta',
      goalReachedBadge: '¡Meta de {target} pts alcanzada con {sec}s de sobra!',
      timeUpVictoryBadge: '¡Superaste a {rival} al terminar el tiempo!',
      defeatGapBadge: 'Te faltaron {gap} pts frente a {rival}. Puedes reintentar ahora sin perder XP.',
      defeatLeaveHint: 'Si vuelves al local ahora, tu barra de XP bajará al 50%.',
      precisionKicker: 'Reto {n} · Horno de Precisión',
      precisionTitle: 'Saca el {dish} en la zona dorada',
      raw: 'Crudo',
      goldenZone: 'Dorada ({min}%–{max}%)',
      burn: '¡Quema!',
      pullOvenBtn: '¡Sacar del Horno!',
      comboKicker: 'Reto {n} · Pedido Combinado VIP',
      comboTitle: 'Arma la bandeja en orden exacto',
      burnedMsg: '¡Se quemó en el horno! +0 pts',
      perfectMsg: '¡Punto exacto! +{pts} pts',
      goldenMsg: '¡Horneado dorado! +{pts} pts',
      rawMsg: 'Un poco crudo (+{pts} pts)',
      overbakedMsg: '¡Pasado de cocción! (+{pts} pts)',
      comboCompleteMsg: '¡Pedido completo! +{pts} pts',
      comboWrongMsg: 'Orden incorrecto, intenta desde el primero',
      comboTimeoutMsg: '¡Se agotó el tiempo del pedido! +0 pts',
      victoryTitle: '¡Victoria sobre {rival}!',
      defeatTitle: '{rival} conservó el título',
      victoryBody:
        'Tu panadería conquista {city}, sube al Nivel {lv} y desbloquea su mudanza a un nuevo país.',
      defeatBody:
        'Terminaste {p} vs {r} pts en {city}. Reintenta el duelo al instante o vuelve a tu panadería.',
      defeatPenaltyBadge: 'Al salir al local: -50% XP acumulada · Reintentar aquí no resta XP',
      yourScore: 'Tu puntaje',
      rivalScore: 'Rival',
      roundsStreak: 'Retos / Racha',
      rewardUnlocked:
        'Premio desbloqueado: Nivel {lv} · +${money} · +{tickets} Tickets · +5% Popularidad',
      rewardUnlockedNoTickets:
        'Premio desbloqueado: Nivel {lv} · +${money} · +5% Popularidad · ¡Local ampliado!',
      claimAndLevelUp: 'Reclamar y Subir a Nivel {lv}',
      claimAndTravel: 'Nivel {lv} · ¡Viajar a Nuevo País!',
      backToBakery: 'Volver al Local',
      retryDuel: 'Reintentar Duelo',
      dishes: {
        baguette: 'Baguette',
        croissant: 'Croissant',
        hogaza: 'Hogaza',
        brioche: 'Brioche',
        tarta: 'Tarta',
        cafe: 'Café',
      },
    },
    travel: {
      kicker: 'Nivel {lv} · {count}/{total} países conquistados',
      title: '¡Mudanza Internacional Desbloqueada!',
      conqueredLabel: 'Conquistado',
      newDestination: 'Nueva sede',
      localPalette: 'Colores y clima del nuevo vecindario 3D',
      recipeUnlocked: 'Receta típica desbloqueada:',
      highMargin: 'Alto margen',
      openBakeryBtn: 'Abrir panadería en {city}',
    },
    worldMap: {
      title: 'Mapa de Ciudades',
      subtitle: 'Desbloqueo escalonado por nivel (+2, +4, +6...) · Viaja sin perder progreso.',
      citiesCount: '{unlocked}/{total} ciudades',
      castCount: '{unlocked}/{total} personajes',
      routeLabel: 'Ruta {num}',
      statusActive: 'Activa ahora',
      statusUnlocked: 'Desbloqueada',
      statusLocked: 'Bloqueada',
      stepStart: 'Ciudad inicial · Nv. 1',
      stepDelta: 'Nv. {lv} (+{delta} niveles)',
      activeHint: 'Tu panadería opera aquí. Puedes cambiar de ciudad en cualquier momento.',
      travelBtn: 'Viajar a {city}',
      lockedNeed: 'Requiere Nivel {lv} · Faltan {rem} niveles',
      lockedOne: 'Requiere Nivel {lv} · Falta 1 nivel',
      castSectionTitle: 'Personajes de esta etapa',
      castArriving: 'Ya visita tu local',
      castLockedAt: 'Llega en Nv. {lv}',
      nextUnlockBanner: 'Siguiente: {city} (Nv. {lv} · faltan {rem} nv.)',
      nextUnlockOne: 'Siguiente: {city} (Nv. {lv} · falta 1 nv.)',
      allUnlockedBanner: '¡Ruta completa! Todas las ciudades y personajes están disponibles.',
      newTag: 'Nueva',
      activeTag: 'Activa',
      legendActive: 'Actual',
      legendUnlocked: 'Libre',
      legendLocked: 'Bloqueada',
      backBtn: 'Volver al local',
    },
    dailyGift: {
      title: 'Regalo Diario',
      streakLabel: 'Racha diaria · Día {current} de {total}',
      subtitle: 'Entra cada día para recibir recompensas crecientes de dinero y Billetes Dorados.',
      grandReward: 'Gran Premio',
      readyTag: '¡Disponible!',
      todayHint: 'Tu recompensa de hoy está lista para reclamar.',
      comeBackTomorrow: 'Ya reclamaste hoy. Vuelve mañana para continuar tu racha.',
      claimBtn: 'Reclamar',
    },
    endOfDay: {
      title: 'Resumen del día · Día {day}',
      grossSales: 'Ventas brutas',
      staffWages: 'Sueldos de personal',
      theftLosses: 'Pérdidas por robo',
      ingredientCosts: 'Insumos y harina',
      netProfit: 'Ganancia neta',
      unitsSold: 'Panes vendidos',
      tipsEarned: 'Propinas ganadas',
      dailyGoals: 'Metas del día',
      securityStatus: 'Seguridad nocturna',
      nightSecuredLabel: 'Noche segura',
      thiefLossLabel: '{count} robo(s) frustrado(s)',
      securityBonus: 'Bono de seguridad',
      continue: 'Entendido',
    },
    settings: {
      title: 'Ajustes y Guía',
      session: 'Sesión:',
      quickGuide: 'Guía rápida',
      viewStory: 'Ver historia',
      guide1Title: '1. Insumos y Horneado:',
      guide1Body:
        'Compra sacos de harina y hornea Baguettes, Croissants, Hogazas, Brioche o Roles.',
      guide2Title: '2. Precios y Popularidad:',
      guide2Body:
        'Un precio justo sube tu reputación y atrae más clientes; precios altos aumentan margen pero pueden ahuyentar compradores.',
      guide3Title: '3. Automatización:',
      guide3Body:
        'Contrata al Maestro Panadero y a PanBot junto con Suministro Automático para operar de forma autónoma.',
      guide4Title: '4. Cámara:',
      guide4Body: 'Arrastra para rotar, rueda para zoom,',
      guide4Rotate: 'rotar,',
      guide4Center: 'centrar y',
      guide4Hide: 'ocultar panel.',
      generalAudio: 'Audio general',
      activated: 'Activado',
      muted: 'Silenciado',
      musicVolume: 'Volumen de Música',
      sfxVolume: 'Volumen de Efectos de Sonido (SFX)',
      autoSaveNote: 'Guardado automático activo en este navegador',
      resetProgress: 'Reiniciar progreso',
      goToTitle: 'Ir a portada',
    },
    referrals: {
      sectionTitle: 'Programa de Referidos',
      guestPrompt:
        'Inicia sesión o crea una cuenta para obtener tu enlace personal y ganar +10% en billetes de tus invitados.',
      yourCode: 'Tu código',
      yourLink: 'Tu enlace personal',
      copyLink: 'Copiar enlace',
      copied: '¡Enlace copiado!',
      invitedBy: 'Invitado por:',
      noInviter: 'Registro directo',
      inviteesLabel: 'Invitados',
      bonusTicketsLabel: 'Tickets por invitados (+10%)',
      progressToNext: 'Progreso al siguiente billete:',
      shareInfo:
        'Reparto 50% en recompensas base · +10% en Billetes Dorados por anuncios de tus invitados.',
      recentHistory: 'Historial de bonos',
      noHistoryYet: 'Comparte tu enlace para sumar +10% en billetes con tus invitados.',
      historyEntry: '{name} ganó +{earned} en anuncio → +{bonus}',
    },
    rewardsModal: {
      title: 'Recompensas y Referidos',
      referralSectionTitle: 'Invita y Gana',
      referralTangiblePerk: '+10% Tickets de invitados · +$35 al compartir',
      copyCode: 'Copiar código',
      copyShort: 'Copiar',
      copiedShort: '¡Copiado!',
      shareBtn: 'Compartir',
      shareMessage: '¡Ven a jugar Miga Mía! Usa mi código {code}:',
      shareBonusAvailable: 'Copia o comparte tu código/enlace hoy y recibe +$35 para tu panadería.',
      shareBonusDone: '¡Bono de +$35 acreditado! Cada invitado además te suma +10% en Tickets.',
      sharedFeedback: '¡Listo para compartir!',
      openPayPalBtn: 'Canjear Tickets en Especiales',
      adsSectionTitle: 'Anuncios Recompensados Opcionales',
      adsOptionalNote: '100% voluntario · nunca interrumpe la partida',
      adDoubleTitle: 'Impulso 2× Ganancias ($)',
      adDoubleDesc: 'Duplica todas tus ventas por 2 minutos y suma +{min} a +{max} Tickets.',
      adTicketsTitle: 'Tickets Dorados Gratis',
      adTicketsDesc: 'Recibe +{min} a +{max} Tickets al instante para canjear en Especiales.',
      activeLabel: 'Activo',
      watchAdBtn: 'Ver anuncio opcional',
    },
    paypal: {
      title: 'Especiales y Recompensas con Tickets',
      rateBadge: 'Bonos exclusivos del juego',
      earnRuleNote: 'Gana Tickets en partidas y anuncios opcionales para desbloquear potenciadores y artículos VIP.',
      balanceLabel: 'Saldo actual',
      usdValueLabel: 'Bonos VIP',
      referralBonusLabel: 'Referidos (+10%)',
      minProgressTitle: 'Progreso de Tickets',
      minProgressNeed: 'Faltan {need} Tickets',
      minReached: '¡Tickets listos para canjear en Especiales!',
      watchAdBtn: 'Ver anuncio (+3 a +5 Tickets)',
      formTitle: 'Canjear Tickets',
      emailLabel: 'Panadería',
      emailPlaceholder: 'Miga Mía',
      amountLabel: 'Tickets a usar',
      minBtn: 'Mín.',
      maxBtn: 'Máx.',
      submitBtn: 'Canjear en Especiales',
      guestLockedMsg: 'Acumula Tickets jugando para desbloquear recompensas especiales.',
      historyTitle: 'Historial de canjes',
      noHistory: 'Aún no tienes canjes registrados.',
      statusPending: 'Activo',
      errEmail: 'Dato no válido.',
      errMin: 'Necesitas más Tickets.',
      errBalance: 'No tienes suficientes Tickets disponibles.',
      errDuplicate: 'Espera un momento antes de realizar otro canje.',
      successMsg: 'Canje {id} aplicado ({tickets} Tickets).',
      openFromSettingsBtn: 'Ver Especiales con Tickets',
    },
    performance: {
      sectionTitle: 'Rendimiento Gráfico',
      qualityLabel: 'Calidad gráfica general',
      presetHint: 'Ajuste rápido',
      qualityLow: 'Baja',
      qualityMedium: 'Media',
      qualityHigh: 'Alta',
      resolutionLabel: 'Escala de resolución interna',
      shadowsLabel: 'Sombras',
      particlesLabel: 'Partículas / Efectos',
      fpsLabel: 'Límite de FPS',
      on: 'Activado',
      off: 'Desactivado',
      lowEndTip: 'Para Android de bajos recursos: Calidad Baja, 50% de resolución y 30 FPS.',
      titleSettingsBtn: 'Ajustes',
      titleSettingsModalTitle: 'Ajustes y Rendimiento',
      titleSettingsSubtitle: 'Los cambios se guardan al instante y se aplican al entrar a jugar.',
    },
    placement: {
      title: 'Modo Edición',
      editModeBtn: 'Mover',
      editModeActiveBtn: 'Listo',
      editModeIdleTitle: 'Modo Edición de Local',
      editModeIdleHint: 'Toca o arrastra cualquier estación, área desbloqueada, mesa o adorno para moverlo (con tarifa según tamaño)',
      hint: 'Arrastra o toca una celda verde para ubicar el objeto',
      blocksPathWarning: 'Bloquea el paso: deja libre el camino entre puerta, vitrinas y caja',
      requiresTableWarning: 'Objeto de sobremesa: colócalo encima de una mesa o mostrador libre',
      invalidSpaceWarning: 'Espacio ocupado, reservado para la puerta o fuera del local',
      tabletopBadge: 'Sobremesa',
      autoSavedBadge: 'Guardado ✓',
      rotateBtn: 'Rotar 90°',
      confirmBtn: 'Confirmar',
      cancelBtn: 'Cancelar',
      doneBtn: 'Salir',
      moveActionBtn: 'Mover / Reorganizar',
      storeActionBtn: 'Retirar',
      freeLegend: 'Libre',
      occupiedLegend: 'Bloqueada',
      viewBtnPrefix: 'Vista',
      viewTopLabel: 'Elevada',
      viewIsoLabel: 'Isométrica',
      viewSideLabel: 'Lateral',
      switchViewTitle: 'Cambiar ángulo de cámara para ver mejor los muebles',
      presetLabel: 'Diseños:',
      presetSlot: 'Diseño {n}',
      savePresetTitle: 'Guardar distribución actual en Diseño {n}',
      applyPresetTitle: 'Aplicar Diseño {n} en local y patio',
      saveShort: 'Guardar',
    },
    viewport: {
      contextLostTitle: 'Vista pausada',
      contextLostBody: 'Recuperando la panadería...',
      tip: 'Propina',
      fastTip: '¡Buen ritmo! +Propina',
      noStock: '¡Se acabó el pan!',
      tooExpensive: 'Muy caro',
      longWait: 'Mucha espera',
    },
    sessionMissions: {
      title: 'Objetivos',
      achievementsTab: 'Logros',
      readyTag: 'Listo',
      claimBtn: 'Reclamar',
      doubleAdBtn: '×2',
      doubleAdTitle: 'Ver anuncio voluntario para duplicar esta recompensa (×2)',
      turboShort: 'Turbo',
      revShort: '2× $',
      serve_orders: 'Entrega {target} pedidos',
      fast_orders: 'Atiende {target} pedidos rápidos',
      reach_combo: 'Alcanza Combo {mult}',
      bake_batches: 'Hornea {target} lotes',
      relocate_objects: 'Reubica {target} objeto(s) en el local',
      rush_orders: 'Atiende {target} en Hora Pico',
    },
    bakeryNaming: {
      onboardingTitle: 'Nombra tu panadería',
      onboardingSubtitle: 'Elige el nombre que lucirá en el letrero luminoso de tu local.',
      renameTitle: 'Renombrar panadería',
      renameSubtitle: 'El nuevo nombre se actualizará al instante en tu local.',
      inputLabel: 'Nombre de tu panadería',
      inputPlaceholder: 'Ej. Panadería Sol o La Espiga',
      suggestionsLabel: 'Ideas rápidas:',
      suggestions: ['Panadería Sol', 'La Espiga Dorada', 'El Horno Feliz'],
      confirmBtn: 'Confirmar nombre',
      saveBtn: 'Guardar cambios',
      errTooShort: 'Escribe al menos 2 caracteres para tu panadería.',
      errTooLong: 'Máximo 24 caracteres.',
      editBadgeAria: 'Editar nombre de la panadería',
      settingsLabel: 'Nombre del local',
      editBtn: 'Cambiar',
    },
    design: {
      title: 'Ampliación y Pintura del Local',
      cashLabel: 'Tu Caja',
      expansionTitle: 'Ampliación del local',
      stageLabel: 'Etapa',
      cellsLabel: 'celdas',
      maxStageTitle: 'Local ampliado al máximo',
      maxStageDesc: 'Disfrutas la capacidad completa de espacio y distribución para todos tus muebles.',
      expandBtn: 'Ampliar',
      wallsTitle: 'Colores de pared (15 tonos)',
      wallsHint: 'Toca un color para comprarlo o aplicarlo al instante.',
      floorsTitle: 'Estilos y colores de suelo',
      floorsHint: 'Renueva el piso de tu local y cambia su ambiente al instante.',
      inUse: 'En uso',
      owned: 'Tuyo',
      free: 'Gratis',
      footerTip: 'Coloca o mueve cualquier mueble hacia el nuevo espacio sin perder tu diseño actual.',
      moveFurnitureBtn: 'Mover muebles',
      outdoorsTitle: 'Patios contiguos y Estacionamiento',
      patioLeftLabel: 'Patio Izquierdo',
      patioRightLabel: 'Patio Derecho',
      parkingLabel: 'Estacionamiento',
      patioDesc: 'Sillas y mesas afuera',
      parkingDesc: 'Llegan repartidores',
      unlockedTag: 'Activo',
    },
    vipReview: {
      criticRole: 'Crítico Gastronómico',
      vipRole: 'Cliente VIP',
      tipPrefix: 'Propina',
      popPrefix: 'Rep.',
      quotes: [
        '«{bread}» con corteza crujiente y aroma inolvidable.',
        'Calidad artesanal impecable: el «{bread}» destaca.',
        'Atención puntual y «{bread}» recién salido del horno.',
        'Sabor sobresaliente; volveré pronto por otro «{bread}».',
      ],
    },
    customerReview: {
      title: 'Reseña en vivo',
      reasons: {
        fast_fresh: '«{bread}» recién horneado y servicio exprés.',
        spotless: 'Local impecable y «{bread}» delicioso.',
        tasty: 'Muy buen sabor en «{bread}»; recomendado.',
        slow_wait: '«{bread}» rico, aunque tardó un poco en fila.',
        no_stock: 'Faltaba «{bread}» en vitrina cuando llegué.',
        messy: 'El «{bread}» está bien, pero falta limpiar el salón.',
        sweet_craving: '¡Justo el antojo de «{bread}» recién salidito que traía!',
        birthday: '¡Qué detallazo para mi cumple! El «{bread}» nos encantó.',
        generous_tip: '¡Excelente trato y riquísimo el «{bread}»! Ahí les dejo propina.',
        coffee_lover: '¡Ese cafecito calientito con «{bread}» me alegró el día!',
        spoilage_high: 'Noté piezas de «{bread}» pasadas en vitrina; conviene hornear fresco.',
        thief_escaped: 'Preocupante ver un descuido en caja; cuiden la seguridad del local.',
        queue_abandoned: 'La fila avanzó muy lento y tuve que irme sin mi «{bread}».',
        hygiene_inspection_pass: '¡Se nota la limpieza impecable del salón y las mesas! Confianza total en su «{bread}».',
        hygiene_inspection_fail: 'Había suciedad en mesas y piso durante la revisión; urge cuidar la higiene.',
      },
    },
    takeawayBox: {
      title: 'Para llevar',
      packBtn: 'Entregar',
      bakeHint: 'Toca un pan faltante para hornearlo',
      readyHint: '¡Combo listo para entregar!',
      touchDone: 'Toque especial listo',
      touchKinds: {
        glaze: 'Agregar glaseado',
        coffee_pairing: 'Sumar bebida',
        cinnamon_dust: 'Espolvorear canela',
        espresso_shot: 'Acompañar café',
      },
    },
  },

  en: {
    documentTitle: 'Miga Mía — 3D Bakery Tycoon',
    langLabel: 'Language',
    common: {
      close: 'Close',
      cancel: 'Cancel',
      confirm: 'Confirm',
      continue: 'Continue',
      claim: 'Claim',
      claimed: 'Claimed',
      completed: 'Completed',
      inProgress: 'In progress',
      soundOn: 'Sound',
      soundMuted: 'Muted',
      muteAria: 'Mute sound',
      unmuteAria: 'Unmute sound',
      musicOn: 'Music',
      musicOff: 'Music off',
      musicMuteAria: 'Mute ambient music',
      musicUnmuteAria: 'Unmute ambient music',
      goldenTickets: 'Golden Tickets',
      ticketSingular: 'Ticket',
      ticketPlural: 'Tickets',
      level: 'Level',
      day: 'Day',
    },
    title: {
      gameName: 'Miga Mía',
      creatorCredit: 'Created by Aleks Valenzuela',
      play: 'Play',
      continuePlay: 'Continue',
      subtitle: 'Bake, compete, and conquer the world',
      connectedAs: 'Signed in as:',
      switchAccountBtn: 'Switch account / Sign out',
      tabLogin: 'Sign in',
      tabRegister: 'Create account',
      tabGuest: 'Play as guest',
      tabGuestShort: 'Guest',
      nameLabel: 'Name or bakery',
      namePlaceholder: 'e.g. Anna or Sunny Bakery',
      contactLabel: 'Email or phone',
      contactPlaceholder: 'you@email.com or +1 555 123 4567',
      passwordLabel: 'Password',
      passwordPlaceholder: 'At least 4 characters',
      showPassword: 'Show password',
      hidePassword: 'Hide password',
      submitLogin: 'Sign in',
      submitRegister: 'Sign up',
      orQuickAccess: 'or quick sign-in with',
      socialStepTitle: 'Quick access with {provider}',
      socialInputLabel: 'Profile name or email',
      socialInputPlaceholder: 'e.g. anna@gmail.com or Chef Sofia',
      socialSubmit: 'Continue with {provider}',
      socialBack: 'Back',
      registerNote: 'Creates a fresh Level 1 bakery with its own separate save.',
      guestHeading: 'Guest Mode',
      guestDescription:
        'Jump straight in without signing up. Progress is saved locally on this device.',
      guestPlayBtn: 'Play as guest',
      guestContinueBtn: 'Continue as guest',
      guestSavedLabel: 'Saved game:',
      savedResume: 'Resume saved game',
      countriesProgress: '{count}/{total} countries',
      controlsHint:
        'Enter: Play · Drag: Rotate camera · Scroll: Zoom · Click equipment: Inspect · H: Toggle panel',
      controlsShort: 'Drag: Rotate · Scroll: Zoom',
      errEmptyName: 'Enter your name or bakery name (min. 2 characters).',
      errInvalidContact: 'Enter a valid email address or phone number (min. 7 digits).',
      errShortPassword: 'Password must be at least 4 characters.',
      errDuplicate: 'An account with that email or phone is already registered.',
      errNotFound: 'No account found with that email or phone.',
      errWrongPassword: 'Incorrect password. Please check and try again.',
      errSocialId: 'Enter your name or email (min. 2 characters).',
      errInvalidReferral: 'Invite code not found. Leave it blank or double-check the code.',
      errSelfReferral: 'You cannot use your own invite code.',
      errGeneric: 'Could not complete sign-in. Please try again.',
      referralCodeLabel: 'Invite code (optional)',
      referralCodePlaceholder: 'e.g. PAN-ANA1A2B3',
      referralDetectedBadge: 'Invited by {name}',
      copyInviteLink: 'Copy link',
      linkCopied: 'Copied!',
      inviteesCountShort: '{count} invitees',
      guestName: 'Guest Baker',
      providerGuest: 'Guest',
      lastProfilePrefix: 'Last profile:',
      useLastProfile: 'Fill',
      dailyRewardReady: 'Daily reward ready',
      lowPowerActive: 'Lite mode on',
      tapForMusicHint: 'Tap for music',
    },
    loading: {
      subtitle: 'Warming up your bakery...',
      initialRosterNote: '25 unique customers & VIPs join your shop every few levels',
      stageOven: 'Preheating the stone ovens...',
      stageDisplay: 'Stocking displays and recipes...',
      stageNeighborhood: 'Opening the neighborhood doors...',
      stageReady: 'Fresh bread ready to serve!',
      transitionTitle: 'Preparing scene...',
      transitionSubtitle: 'Setting up your bakery floor and fresh orders',
      transitionStage1: 'Arranging trays and counters...',
      transitionStage2: 'Warming up lights and ambience...',
      transitionStage3: 'Ready to serve!',
      accountTitle: 'Signing into your account',
      accountSubtitle: 'Loading 3D textures and account data...',
      accountStage1: 'Loading account data and progress...',
      accountStage2: 'Preparing shop textures and 3D props...',
      accountStage3: 'Syncing inventory and rewards...',
      accountStageReady: 'Account and textures ready!',
      tipLabel: 'Tip',
      tips: [
        'Serve customers quickly to build ×1.5, ×2, and ×3 tip combos.',
        'During Rush Hour more neighbors visit and tips pay double.',
        'Switch to Low quality & 30 FPS in Settings anytime to save battery on mobile.',
        'Finish short session missions and claim your daily streak for coins and Tickets.',
      ],
    },
    intro: {
      closeTitle: 'Close story',
      skip: 'Skip',
      back: 'Back',
      next: 'Next',
      start: 'Start',
      sceneTooltip: 'Go to scene',
      scenes: [
        {
          chapter: 'Scene 1 of 4 · The Legacy',
          title: 'You inherit a neighborhood bakery',
          bodyPrefix: 'Welcome, ',
          bodyText:
            'You have just been handed the keys to Miga Mía—a cozy corner shop full of charm and untapped potential.',
        },
        {
          chapter: 'Scene 2 of 4 · The Neighborhood',
          title: 'Neighbors crave fresh-baked bread',
          bodyPrefix: '',
          bodyText:
            'Every morning, commuters, locals, and families stroll past your window looking for the warm aroma of crisp baguettes, flaky croissants, and sourdough loaves.',
        },
        {
          chapter: 'Scene 3 of 4 · Your Management',
          title: 'Manage flour, ovens, and prices',
          bodyPrefix: '',
          bodyText:
            'No frantic running around: run the business by stocking fresh flour, scheduling batches, setting fair prices, and hiring staff to serve the line.',
        },
        {
          chapter: 'Scene 4 of 4 · The Goal',
          title: 'Become the city’s landmark bakery',
          bodyPrefix: '',
          bodyText:
            'Reinvest your profits into fast ovens, panoramic displays, and automated helpers. Impress VIP food critics and turn your shop into the talk of the city.',
        },
      ],
    },
    guide: {
      button: 'Guide',
      buttonTitle: 'Call the guide baker to review the tutorial',
      minimizeTitle: 'Minimize guide',
      prev: 'Prev.',
      next: 'Next',
      done: 'Got it',
      stepTooltip: 'Step',
      steps: [
        {
          kicker: 'Step 1 of 3 · Oven',
          title: 'Bake your first tray',
          speech:
            'Welcome! Grab flour and tap Bake below to fill your display with warm fresh bread.',
          actionLabel: 'Bake now',
        },
        {
          kicker: 'Step 2 of 3 · Counter',
          title: 'Serve guests & grab cash',
          speech:
            'While Open, neighbors walk right in—tap cash stacks or seated guests to collect and serve fast.',
          actionLabel: '',
        },
        {
          kicker: 'Step 3 of 3 · Expansion',
          title: 'Unlock plots & upgrades',
          speech:
            'Tap floor plots to expand your shop and claim Missions for bonus cash and Golden Tickets.',
          actionLabel: 'View Missions',
        },
      ],
    },
    dialogue: {
      mentorName: 'Clara',
      mentorRole: 'Bakery Mentor',
      vipName: 'Sir Aurelio',
      vipRole: 'VIP Food Critic',
      replayBtn: 'Replay',
      replayAria: 'Replay voice line',
      voiceBlips: 'Game blips',
      voiceSpeech: 'Narrated',
      toggleVoiceAria: 'Switch between game voice blips and narrated speech',
      skipBtn: 'Skip',
      nextBtn: 'Next',
      fastForwardBtn: 'Reveal',
      finishBtn: 'Continue!',
      tapToContinue: 'Tap to continue',
      tapToFastForward: 'Tap to speed up',
      welcomeSceneTag: 'Welcome',
      welcomeStartBtn: 'Open Bakery!',
      welcomeLines: {
        line1Named:
          'Welcome, {name}! I am Clara, your mentor, and I am thrilled to hand you the keys to Miga Mía. Let us fire up the ovens!',
        line1Anon:
          'Welcome to Miga Mía! I am Clara, your bakery mentor, and together we are going to fire up these warm ovens.',
        line2Vip:
          'Do I smell fresh sourdough? What a delightful surprise! Bake crisp baguettes and golden croissants, and I will tip you in Golden Tickets.',
        line3Mentor:
          'Stock fresh flour, set fair prices, and upgrade your gear. Once your XP bar hits 100%, the city’s Master Baker will challenge you!',
        line4Mentor:
          'Defeat rival champions to travel across 20 countries and conquer the world with your recipes! Ready to start baking?',
      },
      preDuelTag: 'Before the Duel',
      preDuelBtn: 'See Challenge',
      preDuelMentorLine:
        'Don’t let {rival} rattle you! Pull each bake right inside the golden zone and assemble VIP trays in exact order.',
      preDuelVipLine:
        'Things are heating up in {city}! I will be judging every golden crust personally. May the finest oven win!',
      postWinTag: 'Victory in {city}!',
      postWinBtn: 'Claim & Travel!',
      postWinRivalLine:
        'Unbelievable aroma and timing! You bested my oven right here in {city}. You have truly earned this city’s respect!',
      postWinVipLine:
        'Bravo, chef! With {score} pts and your triumph in {country}, the whole world is eager for your next bakery.',
      postLoseTag: 'After the Duel',
      postLoseBtn: 'Back to Ovens',
      postLoseRivalLine:
        'A spirited effort in {city}, yet my crown stands! Sharpen your oven timing and come back when you are ready for a rematch.',
      postLoseMentorLine:
        'Chin up! Every batch makes you faster. Refill your XP bar, upgrade your ovens, and the next victory will be yours.',
      arrivalTag: 'New Shop · {country}',
      arrivalBtn: 'Start Baking!',
      arrivalMentorLine:
        'We have landed in {city}, {country}! Soak in the {climate} and debut your new local specialty: {recipe}.',
      arrivalMentorLineNoRecipe:
        'We have landed in {city}, {country}! Enjoy the {climate} and charm the neighborhood with warm fresh bread.',
      arrivalRivalLine:
        'So you are the rising star who just arrived in {city}. Locals here adore {specialty}... I expect to see you in my duel soon!',
    },
    topBar: {
      cash: 'Cash',
      cashTitle: 'Current balance',
      lvShort: 'Lv.',
      duelBtn: 'Duel!',
      duelTitle: 'XP full! Challenge the Master Baker to level up',
      ticketsTitle: 'Tickets / Golden Crumbs (click for Specials)',
      popShort: 'Pop.',
      popTitle: 'Popularity',
      flourTitle: 'Flour in storage',
      conqueredShort: 'countries',
      countriesConqueredTitle: 'Countries conquered: {count} of {total}',
      dailyGiftBtn: 'Daily Gift',
      dailyGiftReady: 'Ready',
      dailyGiftTitle: 'Daily Gift (7-Day Streak)',
      comboLabel: 'Combo',
      comboTitle: 'Fast-service streak with zero angry customers',
      rushHourTitle: 'Rush Hour!',
      rushHourTips: '2× Tips',
      rushHourCueSub: 'More visitors arriving · Double tips',
      renameBakeryTitle: 'Rename your bakery',
      mapBtn: 'Map',
      mapOpenTitle: 'Open world cities map',
      mapNewBadge: 'New!',
      mapNextShort: 'Next Lv.{lv}',
      mapRemainingShort: '-{rem} lv',
      mapAllShort: '20/20',
      ratingTitle:
        'Bakery Star Rating ({rating}★) · Passive traffic bonuses: 3.5★ (+10%), 4.5★ (+18%), 5.0★ (+28%)',
      ratingBonusShort: '+{pct}%',
    },
    bottomBar: {
      speedAria: 'Game speed',
      pause: 'Pause',
      pauseTitle: 'Pause simulation (Space)',
      speedTitle: 'Speed',
      rotLeft: 'Rotate camera left (Q)',
      rotRight: 'Rotate camera right (E)',
      zoomIn: 'Zoom in',
      zoomOut: 'Zoom out',
      resetCam: 'Reset isometric view (R)',
      missions: 'Missions & Achievements',
      stats: 'Business Statistics',
      shop: 'Golden Ticket Shop',
      rewards: 'Rewards & Referrals',
      design: 'Expand & paint bakery',
      openTitle: 'Bakery open (click to close)',
      closedTitle: 'Bakery closed (click to open)',
      settings: 'Settings & guide',
      manage: 'Manage Bakery',
      openDockTitle: 'Open management panel (Key H)',
      hideDockTitle: 'Hide management panel (Key H)',
    },
    dock: {
      tabBake: 'Bake & Stock',
      tabUpgrades: 'Upgrades',
      tabFinances: 'Finances',
      tabAchievements: 'Achievements',
      tabStaff: 'Staff & Security',
      tabRecipes: 'Recipes & Drinks',
      recipesTitle: 'Specialty Recipes & Beverage Research',
      recipesSubtitle: 'Research products with $ and earn Mastery XP (Lv. 1-5) to boost selling prices.',
      researchBtn: 'Research',
      researchedBadge: 'Unlocked',
      beverageBadge: 'Beverage',
      specialtyBadge: 'Specialty',
      masteryLevel: 'Mastery Lv.',
      masteryBonus: '+3% sale value per level',
      cateringPill: 'Catering',
      cateringDeliver: 'Deliver Order',
      staffTitle: 'Staff Team & Anti-Theft Security',
      hireWaiter: 'Hire Waiter',
      hireBaker: 'Hire Baker',
      hireOperator: 'Hire Operator',
      train: 'Train',
      fire: 'Fire',
      waiterRole: 'Waiter (Tips & Service)',
      bakerRole: 'Baker (Oven Speed)',
      operatorRole: 'Operator (Efficiency)',
      securityTitle: 'Anti-Theft Security Systems',
      alarm: 'Security Alarm',
      cameras: 'Surveillance Cameras',
      locks: 'Reinforced Locks',
      guard: 'Security Guard',
      securityDesc: 'Drastically lowers theft frequency across the 24-hour cycle.',
      designBtn: 'Expand / Walls',
      ovens: 'Ovens',
      adBoostBtn: '2× $ (Ad)',
      adBoostTitle: 'Watch a 5s ad to double sales revenue for 2 minutes',
      flourBtn: '+Flour',
      hide: 'Hide',
      hideTitle: 'Hide panel to view the 3D bakery (Key H)',
      priceDeal: 'Deal (+Pop)',
      priceFair: 'Fair price',
      priceHigh: 'High margin',
      priceExpensive: 'Pricey (Risk)',
      unlockLevelMsg: 'Unlocks automatically when your bakery reaches Level {level}.',
      unlockTartaMsg: 'Unlock the Gourmet Recipe Book in Upgrades to bake tarts.',
      goToUpgrades: 'Go to Upgrades →',
      currentLevel: 'Current level',
      uds: 'pcs',
      baking: 'Baking',
      priceDown: 'Lower price',
      priceUp: 'Raise price',
      bakeBtn: 'Bake',
      auto: 'Auto',
      autoTitle: 'Toggle auto-baking by the Master Baker',
      requiresLevel: 'Requires Level',
      maxLevel: 'Max level',
      upgradeBtn: 'Upgrade',
      salesRevenue: 'Sales revenue',
      customersServed: 'customers served',
      flourAndRent: 'Flour & rent costs',
      rentPerCycle: 'Rent/wages',
      perCycle: 'cycle',
      netProfit: 'Net profit',
      upgradesSpent: 'Spent on upgrades',
      prodAndSat: 'Production & Service',
      batches: 'batches',
      lostCustomers: 'Lost customers',
      adBonusesTitle: 'Quick Bonuses (5s Ad):',
      adDoubleBtn: 'Watch ad to double revenue',
      adTicketsBtn: 'Watch ad for free Golden Tickets',
      buyCoinsBtn: 'Buy Coins',
      boost2xOven: '2× Oven',
      dailySpecialBadge: 'Today’s Special',
      dailySpecialBonus: '+35% $ & XP',
    },
    missions: {
      title: 'Bakery Missions',
      subtitle: 'Complete goals to earn cash, level up (XP), and collect Golden Tickets.',
      dailyTab: 'Daily',
      sideTab: 'Side',
      storyTab: 'Story',
      achievementsTab: 'Achievements',
      rewardLabel: 'Reward:',
      dailyFoot: 'Daily missions refresh at the start of each new day.',
      sideFoot: 'Parallel craft, decor, and streak challenges with bonus rewards.',
      storyFoot: 'Complete story milestones to grow your bakery legacy.',
      achFoot: 'Progressive achievements grant one-time rewards for milestones.',
    },
    stats: {
      title: 'Business Statistics',
      subtitle: 'Lifetime overview of sales, expenses, profit, and customers.',
      totalSold: 'Total items sold',
      batchesBaked: 'batches baked',
      totalRevenue: 'Total revenue',
      popularity: 'Popularity',
      ingredientSpend: 'Ingredient expenses',
      flourBought: 'flour sacks purchased',
      netProfit: 'Net profit',
      includesRent: 'Includes ${amount} in rent & wages',
      vipServed: 'VIP customers served',
      ticketsEarned: 'Golden Tickets earned',
      investment: 'Upgrades & Service',
      upgradesAndLost: '{upgrades} upgrades · {lost} lost customers',
      salesByBread: 'Sales by recipe',
      eachUnit: 'ea.',
      footer: 'All statistics save automatically with your game.',
    },
    shop: {
      title: 'Bakery Shop',
      subtitle:
        'Useful tools, 3D ornaments, industrial machines, VIP rewards, and coin packs.',
      yourTickets: 'Tickets',
      yourCash: 'Your Cash',
      tabTools: 'Tools',
      tabOrnaments: 'Ornaments',
      tabMachines: 'Machines',
      tabVip: 'VIP',
      tabPaypal: 'Redeem / PayPal',
      tabCoins: 'Coins',
      moveItemBtn: 'Move',
      storeItemBtn: 'Store',
      placeItemBtn: 'Place',
      storedTag: 'In storage',
      toolsSection: 'Useful Tools & Supplies',
      ornamentsCashSection: '3D Storefront & Shop Ornaments ($)',
      machinesSection: '3D Industrial Machinery',
      coinsSection: 'Coin Packs',
      coinsSubtitle: 'Pick a pack to top up your bakery coins.',
      buyBtn: 'Buy',
      ownedTag: 'Owned',
      requiresLv: 'Requires Lv. {lv}',
      popularBadge: 'Popular',
      bestValueBadge: 'Best value',
      selectPackBtn: 'Select pack',
      transferTitle: 'Bank Transfer Payment',
      transferSubtitle: 'Review transfer details and confirm to safely credit your coins.',
      transferBeneficiary: 'Beneficiary',
      transferBank: 'Bank',
      transferAccount: 'IBAN / Account',
      transferReference: 'Unique reference',
      transferAmount: 'Amount',
      transferIncludes: 'Includes:',
      transferCopy: 'Copy',
      transferCopied: 'Copied',
      transferSimNote: 'Credits are applied right away and saved to your bakery.',
      transferConfirmBtn: 'Confirm transfer',
      transferProcessing: 'Verifying transfer...',
      transferBackBtn: 'Back to packs',
      transferSuccessTitle: 'Transfer credited!',
      transferSuccessBody: 'Added +${money} and +{tickets} Tickets (Ref. {ref}).',
      transferSuccessBodyCashOnly: 'Added +${money} to your register (Ref. {ref}).',
      transferErrMsg: 'Could not complete the transfer. Please try another pack.',
      vipServed: 'VIP customers served:',
      totalTicketsEarned: 'Total Golden Tickets earned:',
      adTitle: 'Rewarded Ad Bonuses (5s)',
      adDesc: 'Watch a short ad to get free Golden Tickets or double your sales.',
      adTicketsBtn: 'Watch ad for free Golden Tickets',
      adDoubleBtn: 'Watch ad to double revenue',
      boostsSection: 'Temporary Boosts',
      decorSection: 'Special 3D Decorations (Tickets)',
      perksSection: 'Exclusive Perks',
      active: 'Active:',
      installed3D: 'Installed in 3D',
      unlocked: 'Unlocked',
      duration2m: 'Duration: 2 min',
      permanent: 'Permanent',
      obtained: 'Owned',
      add2m: 'Add +2 min',
      redeem: 'Redeem',
      footerHint: 'Invest in tools, 3D ornaments, and industrial machinery to grow your bakery.',
      backToShop: 'Back to bakery',
    },
    offline: {
      title: 'Welcome back!',
      away: 'Away',
      max8h: '(max. 8h)',
      generated: 'Your bakery earned while you were away:',
      subtitle: 'Includes net automated sales based on your popularity and upgrades.',
      doubleAd: 'Double with ad (x2)',
      claimBtn: 'Claim',
    },
    ad: {
      header: 'Rewarded Ad Break',
      ready: 'Ready',
      sponsorPrefix: 'Featured sponsor',
      rewardPrefix: 'Reward:',
      completed: 'Ad completed',
      watching: 'Watching ad...',
      claim: 'Claim reward',
      wait: 'Wait {s}s to claim',
    },
    challenge: {
      headerKicker: 'Level {lv} complete · 100% XP',
      title: 'Master Baker Challenge!',
      champion: 'Champion',
      goalBanner: 'Goal: reach {target} pts or beat {rival} in {sec}s',
      duration: 'Duration',
      rivalGoal: 'Rival target',
      promotion: 'Promotion',
      rewardsTitle: 'Rewards for winning the duel',
      unlockLevel: 'Unlock Level {lv}',
      newContent: 'New content:',
      later: 'Later',
      acceptDuel: 'Accept Duel!',
    },
    duel: {
      yourBakery: 'Your Bakery',
      briefingBadge: 'Duel Challenge',
      briefingGoal: 'Reach {target} pts or outscore {rival} before {sec}s run out.',
      briefingOvenHint: 'Precision oven: pull in the golden zone',
      briefingComboHint: 'VIP order: assemble the tray in exact order',
      briefingRewardLabel: 'Reward:',
      startDuelBtn: 'Start Duel!',
      targetGoalTag: 'Goal: {target} pts',
      aheadTag: 'Ahead +{diff}',
      behindTag: 'Rival +{diff}',
      tiedTag: 'Tied!',
      toGoalTag: '{gap} pts to goal',
      goalReachedBadge: 'Goal of {target} pts reached with {sec}s left!',
      timeUpVictoryBadge: 'You beat {rival} when time ran out!',
      defeatGapBadge: 'You finished {gap} pts behind {rival}. Retry now with no XP loss.',
      defeatLeaveHint: 'Returning to the bakery now reduces your XP bar to 50%.',
      precisionKicker: 'Round {n} · Precision Oven',
      precisionTitle: 'Pull {dish} in the golden zone',
      raw: 'Raw',
      goldenZone: 'Golden ({min}%–{max}%)',
      burn: 'Burn!',
      pullOvenBtn: 'Pull from Oven!',
      comboKicker: 'Round {n} · VIP Combo Order',
      comboTitle: 'Assemble the tray in exact order',
      burnedMsg: 'Burned in the oven! +0 pts',
      perfectMsg: 'Perfect bake! +{pts} pts',
      goldenMsg: 'Golden bake! +{pts} pts',
      rawMsg: 'A bit raw (+{pts} pts)',
      overbakedMsg: 'Overbaked! (+{pts} pts)',
      comboCompleteMsg: 'Order complete! +{pts} pts',
      comboWrongMsg: 'Wrong order, start from #1',
      comboTimeoutMsg: 'Order time ran out! +0 pts',
      victoryTitle: 'Victory over {rival}!',
      defeatTitle: '{rival} kept the title',
      victoryBody:
        'Your bakery conquers {city}, rises to Level {lv}, and unlocks a move to a brand-new country.',
      defeatBody:
        'You finished {p} vs {r} pts in {city}. Retry immediately or return to your bakery.',
      defeatPenaltyBadge: 'Leaving to bakery: -50% accumulated XP · Instant retry keeps your XP',
      yourScore: 'Your score',
      rivalScore: 'Rival',
      roundsStreak: 'Wins / Streak',
      rewardUnlocked:
        'Reward unlocked: Level {lv} · +${money} · +{tickets} Tickets · +5% Popularity',
      rewardUnlockedNoTickets:
        'Reward unlocked: Level {lv} · +${money} · +5% Popularity · Bakery expanded!',
      claimAndLevelUp: 'Claim & Reach Level {lv}',
      claimAndTravel: 'Level {lv} · Travel to New Country!',
      backToBakery: 'Back to Bakery',
      retryDuel: 'Retry Duel',
      dishes: {
        baguette: 'Baguette',
        croissant: 'Croissant',
        hogaza: 'Sourdough',
        brioche: 'Brioche',
        tarta: 'Tart',
        cafe: 'Coffee',
      },
    },
    travel: {
      kicker: 'Level {lv} · {count}/{total} countries conquered',
      title: 'World Bakery Move Unlocked!',
      conqueredLabel: 'Conquered',
      newDestination: 'New location',
      localPalette: 'New neighborhood colors & climate',
      recipeUnlocked: 'Signature recipe unlocked:',
      highMargin: 'High margin',
      openBakeryBtn: 'Open bakery in {city}',
    },
    worldMap: {
      title: 'World Cities Map',
      subtitle: 'Stepped level unlocks (+2, +4, +6...) · Travel without losing progress.',
      citiesCount: '{unlocked}/{total} cities',
      castCount: '{unlocked}/{total} characters',
      routeLabel: 'Route {num}',
      statusActive: 'Active now',
      statusUnlocked: 'Unlocked',
      statusLocked: 'Locked',
      stepStart: 'Starting city · Lv. 1',
      stepDelta: 'Lv. {lv} (+{delta} levels)',
      activeHint: 'Your bakery is open here. Switch between unlocked cities anytime.',
      travelBtn: 'Travel to {city}',
      lockedNeed: 'Requires Level {lv} · {rem} levels to go',
      lockedOne: 'Requires Level {lv} · 1 level to go',
      castSectionTitle: 'Characters in this stage',
      castArriving: 'Visits your shop',
      castLockedAt: 'Arrives at Lv. {lv}',
      nextUnlockBanner: 'Next: {city} (Lv. {lv} · {rem} lv to go)',
      nextUnlockOne: 'Next: {city} (Lv. {lv} · 1 lv to go)',
      allUnlockedBanner: 'Full route cleared! All cities and cast members unlocked.',
      newTag: 'New',
      activeTag: 'Active',
      legendActive: 'Current',
      legendUnlocked: 'Open',
      legendLocked: 'Locked',
      backBtn: 'Back to bakery',
    },
    dailyGift: {
      title: 'Daily Gift',
      streakLabel: 'Daily streak · Day {current} of {total}',
      subtitle: 'Check in each day for escalating cash bonuses and Golden Tickets.',
      grandReward: 'Grand Reward',
      readyTag: 'Ready!',
      todayHint: "Today's reward is ready to claim.",
      comeBackTomorrow: 'Claimed today. Come back tomorrow to keep your streak.',
      claimBtn: 'Claim',
    },
    endOfDay: {
      title: 'End-of-Day Summary · Day {day}',
      grossSales: 'Gross sales',
      staffWages: 'Staff wages',
      theftLosses: 'Theft losses',
      ingredientCosts: 'Supplies & flour',
      netProfit: 'Net profit',
      unitsSold: 'Loaves sold',
      tipsEarned: 'Tips earned',
      dailyGoals: 'Daily goals',
      securityStatus: 'Night security',
      nightSecuredLabel: 'Safe night',
      thiefLossLabel: '{count} thief/thieves foiled',
      securityBonus: 'Security bonus',
      continue: 'Got it',
    },
    settings: {
      title: 'Settings & Guide',
      session: 'Session:',
      quickGuide: 'Quick guide',
      viewStory: 'View story',
      guide1Title: '1. Supplies & Baking:',
      guide1Body:
        'Buy flour sacks and bake Baguettes, Croissants, Sourdough, Brioche, or Cinnamon Rolls.',
      guide2Title: '2. Prices & Popularity:',
      guide2Body:
        'Fair prices raise your reputation and bring more visitors; high prices boost margin but may turn buyers away.',
      guide3Title: '3. Automation:',
      guide3Body:
        'Hire the Master Baker and PanBot along with Auto Supply to run the shop autonomously.',
      guide4Title: '4. Camera:',
      guide4Body: 'Drag to orbit, scroll to zoom,',
      guide4Rotate: 'rotate,',
      guide4Center: 'reset view, and',
      guide4Hide: 'toggle panel.',
      generalAudio: 'Master audio',
      activated: 'On',
      muted: 'Muted',
      musicVolume: 'Music Volume',
      sfxVolume: 'Sound Effects Volume (SFX)',
      autoSaveNote: 'Auto-save enabled in this browser',
      resetProgress: 'Reset progress',
      goToTitle: 'Title screen',
    },
    referrals: {
      sectionTitle: 'Referral Program',
      guestPrompt:
        'Sign in or create an account to get your personal link and earn +10% tickets from invitees.',
      yourCode: 'Your code',
      yourLink: 'Your personal link',
      copyLink: 'Copy link',
      copied: 'Link copied!',
      invitedBy: 'Invited by:',
      noInviter: 'Direct signup',
      inviteesLabel: 'Invitees',
      bonusTicketsLabel: 'Tickets from invitees (+10%)',
      progressToNext: 'Progress to next ticket:',
      shareInfo:
        '50% share on base ad rewards · +10% Golden Tickets from invitees’ rewarded ads.',
      recentHistory: 'Bonus history',
      noHistoryYet: 'Share your link to earn +10% tickets from your invitees.',
      historyEntry: '{name} earned +{earned} from ad → +{bonus}',
    },
    rewardsModal: {
      title: 'Rewards & Referrals',
      referralSectionTitle: 'Invite & Earn',
      referralTangiblePerk: '+10% Invitee Tickets · +$35 on share',
      copyCode: 'Copy code',
      copyShort: 'Copy',
      copiedShort: 'Copied!',
      shareBtn: 'Share',
      shareMessage: 'Come play Miga Mía! Use my code {code}:',
      shareBonusAvailable: 'Copy or share your code/link today to receive +$35 for your bakery.',
      shareBonusDone: '+$35 share bonus claimed! Every invitee also gives you +10% Tickets.',
      sharedFeedback: 'Ready to share!',
      openPayPalBtn: 'Redeem Tickets in Specials',
      adsSectionTitle: 'Optional Rewarded Ads',
      adsOptionalNote: '100% voluntary · never interrupts gameplay',
      adDoubleTitle: '2× Revenue Boost ($)',
      adDoubleDesc: 'Double all sales for 2 minutes plus +{min} to +{max} Tickets.',
      adTicketsTitle: 'Free Golden Tickets',
      adTicketsDesc: 'Receive +{min} to +{max} Tickets instantly to redeem in Specials.',
      activeLabel: 'Active',
      watchAdBtn: 'Watch optional ad',
    },
    paypal: {
      title: 'Specials & Ticket Rewards',
      rateBadge: 'In-game exclusive bonuses',
      earnRuleNote: 'Earn Tickets in gameplay and optional ads to unlock boosts and VIP items.',
      balanceLabel: 'Current balance',
      usdValueLabel: 'VIP Perks',
      referralBonusLabel: 'Referrals (+10%)',
      minProgressTitle: 'Ticket Progress',
      minProgressNeed: '{need} more Tickets needed',
      minReached: 'Tickets ready to redeem in Specials!',
      watchAdBtn: 'Watch ad (+3 to +5 Tickets)',
      formTitle: 'Redeem Tickets',
      emailLabel: 'Bakery',
      emailPlaceholder: 'Miga Mía',
      amountLabel: 'Tickets to use',
      minBtn: 'Min',
      maxBtn: 'Max',
      submitBtn: 'Redeem in Specials',
      guestLockedMsg: 'Collect Tickets while playing to unlock special rewards.',
      historyTitle: 'Redemption history',
      noHistory: 'No special rewards redeemed yet.',
      statusPending: 'Active',
      errEmail: 'Invalid input.',
      errMin: 'Not enough Tickets.',
      errBalance: 'You do not have enough Tickets.',
      errDuplicate: 'Please wait a moment before redeeming again.',
      successMsg: 'Redemption {id} applied ({tickets} Tickets).',
      openFromSettingsBtn: 'View Ticket Specials',
    },
    performance: {
      sectionTitle: 'Graphics & Performance',
      qualityLabel: 'Overall graphics quality',
      presetHint: 'Quick preset',
      qualityLow: 'Low',
      qualityMedium: 'Medium',
      qualityHigh: 'High',
      resolutionLabel: 'Internal resolution scale',
      shadowsLabel: 'Shadows',
      particlesLabel: 'Particles / Effects',
      fpsLabel: 'FPS limit',
      on: 'On',
      off: 'Off',
      lowEndTip: 'Best for low-end Android phones: Low quality, 50% resolution, and 30 FPS.',
      titleSettingsBtn: 'Settings',
      titleSettingsModalTitle: 'Settings & Performance',
      titleSettingsSubtitle: 'Saved instantly and applied automatically when entering gameplay.',
    },
    placement: {
      title: 'Edit Mode',
      editModeBtn: 'Move',
      editModeActiveBtn: 'Done',
      editModeIdleTitle: 'Bakery Layout Editor',
      editModeIdleHint: 'Tap or drag any workstation, unlocked zone, table, or decor to move it (fee varies by size)',
      hint: 'Drag or tap a green cell to place the object',
      blocksPathWarning: 'Blocks walkway: keep a clear path between door, displays, and counter',
      requiresTableWarning: 'Tabletop item: place it on top of a free table or counter',
      invalidSpaceWarning: 'Space is occupied, reserved for the doorway, or out of bounds',
      tabletopBadge: 'Tabletop',
      autoSavedBadge: 'Saved ✓',
      rotateBtn: 'Rotate 90°',
      confirmBtn: 'Confirm',
      cancelBtn: 'Cancel',
      doneBtn: 'Done',
      moveActionBtn: 'Move / Rearrange',
      storeActionBtn: 'Store',
      freeLegend: 'Free',
      occupiedLegend: 'Blocked',
      viewBtnPrefix: 'View',
      viewTopLabel: 'Top-Down',
      viewIsoLabel: 'Isometric',
      viewSideLabel: 'Side',
      switchViewTitle: 'Switch camera angle for a clearer furniture view',
      presetLabel: 'Layouts:',
      presetSlot: 'Layout {n}',
      savePresetTitle: 'Save current furniture arrangement to Layout {n}',
      applyPresetTitle: 'Apply Layout {n} to shop and patio',
      saveShort: 'Save',
    },
    viewport: {
      contextLostTitle: 'View paused',
      contextLostBody: 'Restoring the bakery scene...',
      tip: 'Tip',
      fastTip: 'Quick service! +Tip',
      noStock: 'Sold out!',
      tooExpensive: 'Too pricey',
      longWait: 'Long wait',
    },
    sessionMissions: {
      title: 'Goals',
      achievementsTab: 'Achievements',
      readyTag: 'Ready',
      claimBtn: 'Claim',
      doubleAdBtn: '2×',
      doubleAdTitle: 'Optional rewarded ad to double this mission reward (2×)',
      turboShort: 'Turbo',
      revShort: '2× $',
      serve_orders: 'Deliver {target} orders',
      fast_orders: 'Serve {target} fast orders',
      reach_combo: 'Reach {mult} Combo',
      bake_batches: 'Bake {target} batches',
      relocate_objects: 'Move {target} bakery object(s)',
      rush_orders: 'Serve {target} during Rush Hour',
    },
    bakeryNaming: {
      onboardingTitle: 'Name your bakery',
      onboardingSubtitle: 'Choose the name that will shine on your glowing storefront sign.',
      renameTitle: 'Rename bakery',
      renameSubtitle: 'The new name updates live on your storefront sign.',
      inputLabel: 'Bakery name',
      inputPlaceholder: 'e.g. Sunny Bakery or Golden Crust',
      suggestionsLabel: 'Quick ideas:',
      suggestions: ['Sunny Bakery', 'Golden Crust', 'Warm Hearth'],
      confirmBtn: 'Confirm name',
      saveBtn: 'Save changes',
      errTooShort: 'Please enter at least 2 characters for your bakery.',
      errTooLong: 'Maximum 24 characters.',
      editBadgeAria: 'Edit bakery name',
      settingsLabel: 'Bakery name',
      editBtn: 'Rename',
    },
    design: {
      title: 'Shop Expansion & Wall Paint',
      cashLabel: 'Your Cash',
      expansionTitle: 'Bakery floor expansion',
      stageLabel: 'Stage',
      cellsLabel: 'tiles',
      maxStageTitle: 'Maximum expansion reached',
      maxStageDesc: 'Your bakery has full floor capacity for all counters, ovens, and seating.',
      expandBtn: 'Expand',
      wallsTitle: 'Wall paint colors (15 shades)',
      wallsHint: 'Tap a swatch to buy or apply immediately.',
      floorsTitle: 'Floor colors & styles',
      floorsHint: 'Upgrade your bakery flooring and switch styles anytime.',
      inUse: 'Active',
      owned: 'Owned',
      free: 'Free',
      footerTip: 'Move or place any furniture into the new area without losing existing items.',
      moveFurnitureBtn: 'Move furniture',
      outdoorsTitle: 'Outdoor Patios & Delivery Bay',
      patioLeftLabel: 'Left Patio',
      patioRightLabel: 'Right Patio',
      parkingLabel: 'Delivery Parking',
      patioDesc: 'Tables & chairs outside',
      parkingDesc: 'Spawns delivery riders',
      unlockedTag: 'Active',
    },
    vipReview: {
      criticRole: 'Food Critic',
      vipRole: 'VIP Guest',
      tipPrefix: 'Tip',
      popPrefix: 'Rep.',
      quotes: [
        '"{bread}" had an unforgettable golden crust and aroma.',
        'Standout artisan craft — that "{bread}" is a real gem.',
        'Prompt service and fresh-baked "{bread}" straight from the oven.',
        'Top-notch quality; I will gladly return for "{bread}".',
      ],
    },
    customerReview: {
      title: 'Live Review',
      reasons: {
        fast_fresh: 'Fresh-baked "{bread}" with lightning service!',
        spotless: 'Spotless bakery and delicious "{bread}".',
        tasty: 'Lovely flavor on the "{bread}" — would buy again.',
        slow_wait: 'Good "{bread}", though the queue felt slow.',
        no_stock: '"{bread}" was out of stock when I arrived.',
        messy: 'Nice "{bread}", but the shop needs a quick clean.',
        sweet_craving: 'Just the warm "{bread}" I was craving!',
        birthday: 'The sweetest birthday treat! Everyone loved the "{bread}".',
        generous_tip: 'Warm hospitality and amazing "{bread}" — enjoy the extra tip!',
        coffee_lover: 'Fresh coffee paired with "{bread}" totally made my day!',
        spoilage_high: 'Spotted stale "{bread}" on display — fresher batches would help.',
        thief_escaped: 'Saw an unstopped theft at the register — tighter security needed.',
        queue_abandoned: 'The line stalled too long and I left without my "{bread}".',
        hygiene_inspection_pass: 'Spotless tables and dining floor — full confidence in your "{bread}"!',
        hygiene_inspection_fail: 'Spotted messy tables and floors during the check — hygiene needs work.',
      },
    },
    takeawayBox: {
      title: 'Takeaway Box',
      packBtn: 'Deliver',
      bakeHint: 'Tap a missing bread to bake it',
      readyHint: 'Combo ready to deliver!',
      touchDone: 'Special touch added',
      touchKinds: {
        glaze: 'Add glaze',
        coffee_pairing: 'Pair drink',
        cinnamon_dust: 'Dust cinnamon',
        espresso_shot: 'Add espresso',
      },
    },
  },
} as const;
