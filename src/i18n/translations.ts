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
  GoldenRewardId,
  MissionItem,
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
  },
};

export const UPGRADES_TRANSLATIONS: Record<
  Language,
  Record<UpgradeId, { name: string; description: string }>
> = {
  es: {
    ovenSpeed: {
      name: 'Hornos de Convección',
      description: 'Hornea +7% más rápido por nivel y añade ranura extra en Niv. 3 y 5.',
    },
    displayCapacity: {
      name: 'Vitrinas Panorámicas',
      description: 'Amplía la vitrina +1 unidad por nivel (+2 en Niv. 5) y +6 kg de harina.',
    },
    bakerAssistant: {
      name: 'Maestro Panadero',
      description: 'Empleado 3D que hornea y repone vitrinas con ritmo progresivo (+8%/niv.).',
    },
    cashierBot: {
      name: 'Asistente PanBot',
      description: 'Acelera el cobro en caja +18% por nivel y recoge propinas de mesa.',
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
      description: 'Suma +1.5s de paciencia y +€0.35 de propina base en mesa por nivel.',
    },
  },
  en: {
    ovenSpeed: {
      name: 'Convection Ovens',
      description: 'Bakes +7% faster per level and adds an extra slot at Lv. 3 & Lv. 5.',
    },
    displayCapacity: {
      name: 'Panoramic Displays',
      description: 'Expands display by +1 unit per level (+2 at Lv. 5) and +6 kg flour storage.',
    },
    bakerAssistant: {
      name: 'Master Baker',
      description: '3D staff member who bakes and restocks steadily (+8% pace per level).',
    },
    cashierBot: {
      name: 'PanBot Assistant',
      description: 'Speeds up register checkout by +18% per level and collects table tips.',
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
      description: 'Adds +1.5s customer patience and +€0.35 base table tip per level.',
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
      description: 'Genera €1,000 en ingresos totales.',
    },
  },
  en: {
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
      description: 'Generate €1,000 in total revenue.',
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
      title: 'Duplicar Ganancias (2× €)',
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
  },
  en: {
    double_revenue: {
      title: 'Double Revenue (2× €)',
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
  return SHOP_ITEMS_TRANSLATIONS[lang][itemId];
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
          ? `¡Victoria ante ${p.rivalName}! Nivel ${p.level} · Viajas a ${toCity.cityEs}, ${toCity.countryEs} (+€${p.money}, +${tks} Tickets).`
          : `¡Victoria ante ${p.rivalName}! Nivel ${p.level} · Viajas a ${toCity.cityEs}, ${toCity.countryEs} (+€${p.money}). ¡Tu local creció!`;
      }
      case 'duel_lost': {
        const city = getWorldCityByCode(String(p.countryCode ?? 'mx'));
        return `Perdiste el duelo en ${city.cityEs}. Tu XP bajó al 50%; junta XP para retar de nuevo a ${p.rivalName}.`;
      }
      case 'bakery_open':
        return 'Panadería abierta al público.';
      case 'bakery_closed':
        return 'Puerta cerrada. Terminando de atender clientes dentro.';
      case 'flour_no_money':
        return 'Saldo insuficiente para comprar harina.';
      case 'flour_full':
        return 'Almacén de harina completo.';
      case 'flour_bought':
        return `Compraste ${p.kg} kg de harina fresca.`;
      case 'ovens_busy':
        return 'Todos los hornos están ocupados.';
      case 'display_full':
        return `Vitrina de ${getProductText((p.productId as ProductId) || 'baguette', 'es').shortName} llena.`;
      case 'need_flour':
        return 'Falta harina. Compra un saco en el almacén.';
      case 'baking_started':
        return `Horneando lote de ${getProductText((p.productId as ProductId) || 'baguette', 'es').shortName}...`;
      case 'upgrade_locked':
        return `Requiere Nivel ${p.level} para desbloquear ${getUpgradeText((p.upgradeId as UpgradeId) || 'ovenSpeed', 'es').name}.`;
      case 'upgrade_no_money':
        return 'Saldo insuficiente para esta mejora.';
      case 'upgrade_bought':
        return `Mejora instalada: ${getUpgradeText((p.upgradeId as UpgradeId) || 'ovenSpeed', 'es').name} (Niv. ${p.level}).`;
      case 'new_day':
        return `¡Comienza el Día ${p.day}! Nuevas misiones diarias disponibles.`;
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
        return `¡Crítico encantado! Dejó una propina especial de +€${p.amount}.`;
      case 'vip_frequent_bonus':
        return `Cliente frecuente VIP dejó +€${p.amount} de propina extra.`;
      case 'mission_claimed':
        return `Misión completada. ¡Recompensa reclamada!`;
      case 'achievement_claimed':
        return `Logro desbloqueado: ${ACHIEVEMENTS_TRANSLATIONS.es[String(p.achievementId)]?.title ?? ''}. ¡Recompensa reclamada!`;
      case 'ad_double_rev': {
        const tks = Number(p.tickets ?? 0);
        return tks > 0
          ? `Anuncio completado: ¡Ganancias 2× € (2 min) y +${tks} Tickets!`
          : 'Anuncio completado: ¡Ganancias duplicadas (2× €) durante 2 minutos!';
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
        return `Objeto ubicado en el local: ${getShopItemText((p.itemId as ShopItemId) || 'toolPrecisionScale', 'es').name}.`;
      case 'placement_blocks_path':
        return 'No puedes colocar aquí: bloquea el paso entre la entrada y el mostrador.';
      case 'offline_doubled':
        return `¡Ganancias offline duplicadas! Recibiste +€${p.amount}.`;
      case 'offline_claimed':
        return `Ganancias offline reclamadas: +€${p.amount}.`;
      case 'daily_streak_claimed': {
        const tks = Number(p.tickets ?? 0);
        return tks > 0
          ? `¡Regalo Diario (Día ${p.day})! +€${p.money} y +${tks} Ticket${tks > 1 ? 's' : ''}.`
          : `¡Regalo Diario (Día ${p.day})! +€${p.money}.`;
      }
      case 'save_loaded':
        return 'Progreso cargado automáticamente.';
      case 'shop_item_locked':
        return `Requiere Nivel ${p.level} para comprar ${getShopItemText((p.itemId as ShopItemId) || 'toolPrecisionScale', 'es').name}.`;
      case 'shop_item_bought':
        return `Artículo adquirido: ${getShopItemText((p.itemId as ShopItemId) || 'toolPrecisionScale', 'es').name}.`;
      case 'coin_pack_credited': {
        const tks = Number(p.tickets ?? 0);
        return tks > 0
          ? `¡Transferencia confirmada (${p.ref})! +€${p.money} y +${tks} Tickets acreditados.`
          : `¡Transferencia confirmada (${p.ref})! +€${p.money} acreditados.`;
      }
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
        ? `Victory over ${p.rivalName}! Level ${p.level} · Traveling to ${toCity.cityEn}, ${toCity.countryEn} (+€${p.money}, +${tks} Tickets).`
        : `Victory over ${p.rivalName}! Level ${p.level} · Traveling to ${toCity.cityEn}, ${toCity.countryEn} (+€${p.money}). Your shop expanded!`;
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
    case 'new_day':
      return `Day ${p.day} begins! New daily missions available.`;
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
      return `Delighted critic! Left a generous +€${p.amount} cash tip.`;
    case 'vip_frequent_bonus':
      return `Regular VIP left an extra +€${p.amount} tip.`;
    case 'mission_claimed':
      return 'Mission complete. Reward claimed!';
    case 'achievement_claimed':
      return `Achievement unlocked: ${ACHIEVEMENTS_TRANSLATIONS.en[String(p.achievementId)]?.title ?? ''}. Reward claimed!`;
    case 'ad_double_rev': {
      const tks = Number(p.tickets ?? 0);
      return tks > 0
        ? `Ad completed: 2× € revenue (2 min) and +${tks} Tickets!`
        : 'Ad completed: Double revenue (2× €) active for 2 minutes!';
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
      return `Item positioned in bakery: ${getShopItemText((p.itemId as ShopItemId) || 'toolPrecisionScale', 'en').name}.`;
    case 'placement_blocks_path':
      return 'Cannot place here: blocks the walkway between entrance and counter.';
    case 'offline_doubled':
      return `Offline earnings doubled! Received +€${p.amount}.`;
    case 'offline_claimed':
      return `Offline earnings claimed: +€${p.amount}.`;
    case 'daily_streak_claimed': {
      const tks = Number(p.tickets ?? 0);
      return tks > 0
        ? `Daily Gift (Day ${p.day})! +€${p.money} & +${tks} Ticket${tks > 1 ? 's' : ''}.`
        : `Daily Gift (Day ${p.day})! +€${p.money}.`;
    }
    case 'save_loaded':
      return 'Progress loaded automatically.';
    case 'shop_item_locked':
      return `Requires Level ${p.level} to buy ${getShopItemText((p.itemId as ShopItemId) || 'toolPrecisionScale', 'en').name}.`;
    case 'shop_item_bought':
      return `Item purchased: ${getShopItemText((p.itemId as ShopItemId) || 'toolPrecisionScale', 'en').name}.`;
    case 'coin_pack_credited': {
      const tks = Number(p.tickets ?? 0);
      return tks > 0
        ? `Transfer confirmed (${p.ref})! +€${p.money} & +${tks} Tickets credited.`
        : `Transfer confirmed (${p.ref})! +€${p.money} credited.`;
    }
    default:
      return null;
  }
}

export const UI_TEXT = {
  es: {
    documentTitle: 'Mi Pequeña Panadería — Simulador de Panadería 3D',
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
      goldenTickets: 'Billetes Dorados',
      ticketSingular: 'Billete',
      ticketPlural: 'Billetes',
      level: 'Nivel',
      day: 'Día',
    },
    title: {
      gameName: 'Mi Pequeña Panadería',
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
      socialInputLabel: 'Nombre o correo único de prueba',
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
      errSocialId: 'Escribe un nombre o correo único de prueba (mín. 2 caracteres).',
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
            'Acabas de recibir las llaves de Mi Pequeña Panadería: un rincón cálido con años de historia y un enorme potencial por despertar.',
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
          kicker: 'Paso 1 de 3 · Insumos y Horno',
          title: 'Compra harina y hornea lotes',
          speech:
            '¡Hola! Soy Clara, tu mentora panadera. Pulsa "Gestionar panadería" abajo para abrir la cocina: compra sacos con +Harina y elige Hornear en cualquier pan para llenar tus vitrinas.',
          actionLabel: 'Ir a Hornear y Stock',
        },
        {
          kicker: 'Paso 2 de 3 · Atención y Caja',
          title: 'Atiende clientes y cobra ventas',
          speech:
            'Cuando la puerta está Abierta, los vecinos entran solos, eligen pan y pagan en caja. Mantén precios justos para subir la Popularidad y atraer clientes VIP con Billetes Dorados.',
          actionLabel: '',
        },
        {
          kicker: 'Paso 3 de 3 · Progreso y Premios',
          title: 'Mejora tu equipo y reclama misiones',
          speech:
            'Reinvierte tus ganancias en Mejoras (hornos veloces, PanBot y Maestro Panadero automático) y revisa Misiones y Logros para ganar dinero extra, XP y Billetes Dorados.',
          actionLabel: 'Ver Misiones y Logros',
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
          '¡Bienvenido, {name}! Qué alegría verte al frente de Mi Pequeña Panadería. ¡Hoy encendemos los hornos de tu gran sueño!',
        line1Anon:
          '¡Qué alegría verte al frente de Mi Pequeña Panadería! Soy Clara, tu mentora, y juntos encenderemos estos hornos.',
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
      ticketsTitle: 'Tickets (clic para Canjear / PayPal)',
      popShort: 'Pop.',
      popTitle: 'Popularidad',
      flourTitle: 'Harina en almacén',
      conqueredShort: 'países',
      countriesConqueredTitle: 'Países conquistados: {count} de {total}',
      dailyGiftBtn: 'Regalo',
      dailyGiftReady: 'Listo',
      dailyGiftTitle: 'Regalo Diario (Racha de 7 días)',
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
      ovens: 'Hornos',
      adBoostBtn: '2× € (Anuncio)',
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
      includesRent: 'Incluye €{amount} de renta y sueldos',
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
      toolsSection: 'Objetos y Herramientas Útiles',
      ornamentsCashSection: 'Adornos 3D de Fachada y Local (€)',
      machinesSection: 'Maquinaria Industrial 3D',
      coinsSection: 'Paquetes de Monedas',
      coinsSubtitle: 'Elige un paquete para continuar con Pago por Transferencia (simulado en web, listo para Android).',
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
      transferSimNote: 'Modo prueba web: la confirmación acredita al instante. Listo para conectar con Google Play / pasarela real en Android.',
      transferConfirmBtn: 'Confirmar transferencia',
      transferProcessing: 'Verificando transferencia...',
      transferBackBtn: 'Volver a paquetes',
      transferSuccessTitle: '¡Transferencia acreditada!',
      transferSuccessBody: 'Se agregaron +€{money} y +{tickets} Billetes (Ref. {ref}).',
      transferSuccessBodyCashOnly: 'Se agregaron +€{money} a tu caja (Ref. {ref}).',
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
      sponsorPrefix: 'Patrocinador simulado',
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
      victoryTitle: '¡Victoria sobre {rival}!',
      defeatTitle: '{rival} conservó el título',
      victoryBody:
        'Tu panadería conquista {city}, sube al Nivel {lv} y desbloquea su mudanza a un nuevo país.',
      defeatBody:
        'Quedaste en {p} vs {r} pts. Sigues en {city} y tu XP bajó a la mitad: vuelve a llenar la barra para retarlo de nuevo.',
      defeatPenaltyBadge: 'Penalización: -50% XP acumulada · Sin cambio de ciudad',
      yourScore: 'Tu puntaje',
      rivalScore: 'Rival',
      roundsStreak: 'Retos / Racha',
      rewardUnlocked:
        'Premio desbloqueado: Nivel {lv} · +€{money} · +{tickets} Tickets · +5% Popularidad',
      rewardUnlockedNoTickets:
        'Premio desbloqueado: Nivel {lv} · +€{money} · +5% Popularidad · ¡Local ampliado!',
      claimAndLevelUp: 'Reclamar y Subir a Nivel {lv}',
      claimAndTravel: 'Nivel {lv} · ¡Viajar a Nuevo País!',
      backToBakery: 'Volver a la Panadería',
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
    paypal: {
      title: 'Canjear Tickets por PayPal',
      rateBadge: '10,000 Tickets = $1.50 USD · 1 Ticket = $0.00015 USD',
      earnRuleNote: 'Gana +3 a +5 Tickets únicamente por cada anuncio recompensado completado (+10% por invitados).',
      balanceLabel: 'Saldo actual',
      usdValueLabel: 'Equivalente exacto',
      referralBonusLabel: 'Referidos (+10%)',
      minProgressTitle: 'Progreso hacia el retiro mínimo ($5.00 USD = 33,334 Tickets)',
      minProgressNeed: 'Faltan {need} Tickets para desbloquear el retiro',
      minReached: '¡Mínimo alcanzado! Ya puedes solicitar tu retiro PayPal',
      watchAdBtn: 'Ver anuncio (+3 a +5 Tickets)',
      formTitle: 'Solicitar retiro a PayPal',
      emailLabel: 'Correo de PayPal',
      emailPlaceholder: 'tu-cuenta@paypal.com',
      amountLabel: 'Cantidad de Tickets a retirar',
      minBtn: 'Mín. (33,334)',
      maxBtn: 'Máx.',
      submitBtn: 'Solicitar retiro PayPal',
      guestLockedMsg: 'Crea o inicia sesión en una cuenta para solicitar retiros a PayPal y guardar tu historial.',
      historyTitle: 'Historial de solicitudes de retiro',
      noHistory: 'Aún no tienes solicitudes de retiro en esta cuenta.',
      statusPending: 'Pendiente / En revisión',
      errEmail: 'Ingresa un correo electrónico de PayPal válido.',
      errMin: 'El retiro mínimo es de $5.00 USD (33,334 Tickets).',
      errBalance: 'No tienes suficientes Tickets disponibles para ese monto.',
      errDuplicate: 'Espera un momento antes de enviar otra solicitud.',
      successMsg: 'Solicitud {id} registrada por ${usd} USD ({tickets} Tickets) · Pendiente / En revisión.',
      openFromSettingsBtn: 'Canjear Tickets / PayPal',
    },
    placement: {
      title: 'Modo Colocación',
      hint: 'Toca una celda verde para ubicar el objeto en tu local',
      blocksPathWarning: 'Pasillo bloqueado: deja libre el paso entre la entrada y el mostrador',
      rotateBtn: 'Rotar 90°',
      confirmBtn: 'Confirmar',
      cancelBtn: 'Cancelar',
      moveActionBtn: 'Mover / Reorganizar',
      freeLegend: 'Libre',
      occupiedLegend: 'Ocupada',
    },
    viewport: {
      contextLostTitle: 'Contexto 3D suspendido',
      contextLostBody: 'Restaurando la vista de la panadería...',
      tip: 'Propina',
      noStock: 'Sin stock',
      tooExpensive: 'Muy caro',
      longWait: 'Mucha espera',
    },
  },

  en: {
    documentTitle: 'My Little Bakery — 3D Bakery Tycoon',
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
      goldenTickets: 'Golden Tickets',
      ticketSingular: 'Ticket',
      ticketPlural: 'Tickets',
      level: 'Level',
      day: 'Day',
    },
    title: {
      gameName: 'My Little Bakery',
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
      socialInputLabel: 'Unique test name or email',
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
      errSocialId: 'Enter a unique test name or email (min. 2 characters).',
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
            'You have just been handed the keys to My Little Bakery—a cozy corner shop full of charm and untapped potential.',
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
          kicker: 'Step 1 of 3 · Supplies & Oven',
          title: 'Buy flour and bake batches',
          speech:
            'Hi! I’m Clara, your bakery mentor. Tap "Manage Bakery" below to open the kitchen: buy sacks with +Flour and click Bake on any pastry to fill your displays.',
          actionLabel: 'Go to Bake & Stock',
        },
        {
          kicker: 'Step 2 of 3 · Counter & Sales',
          title: 'Serve customers and collect cash',
          speech:
            'While the door is Open, neighbors walk in, pick their bread, and pay at the register. Keep prices fair to raise Popularity and attract VIPs with Golden Tickets.',
          actionLabel: '',
        },
        {
          kicker: 'Step 3 of 3 · Growth & Rewards',
          title: 'Upgrade gear and claim missions',
          speech:
            'Reinvest earnings into Upgrades (faster ovens, PanBot, and an automated Master Baker) and check Missions & Achievements for bonus cash, XP, and Golden Tickets.',
          actionLabel: 'View Missions & Achievements',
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
          'Welcome, {name}! I am Clara, your mentor, and I am thrilled to hand you the keys to My Little Bakery. Let us fire up the ovens!',
        line1Anon:
          'Welcome to My Little Bakery! I am Clara, your bakery mentor, and together we are going to fire up these warm ovens.',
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
      ticketsTitle: 'Tickets (click to Redeem / PayPal)',
      popShort: 'Pop.',
      popTitle: 'Popularity',
      flourTitle: 'Flour in storage',
      conqueredShort: 'countries',
      countriesConqueredTitle: 'Countries conquered: {count} of {total}',
      dailyGiftBtn: 'Daily Gift',
      dailyGiftReady: 'Ready',
      dailyGiftTitle: 'Daily Gift (7-Day Streak)',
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
      ovens: 'Ovens',
      adBoostBtn: '2× € (Ad)',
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
      includesRent: 'Includes €{amount} in rent & wages',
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
      toolsSection: 'Useful Tools & Supplies',
      ornamentsCashSection: '3D Storefront & Shop Ornaments (€)',
      machinesSection: '3D Industrial Machinery',
      coinsSection: 'Coin Packs',
      coinsSubtitle: 'Pick a pack to proceed with Bank Transfer Payment (simulated on web, mobile-ready).',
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
      transferSimNote: 'Web test mode: confirmation credits immediately. Structured for Google Play / native gateway on Android.',
      transferConfirmBtn: 'Confirm transfer',
      transferProcessing: 'Verifying transfer...',
      transferBackBtn: 'Back to packs',
      transferSuccessTitle: 'Transfer credited!',
      transferSuccessBody: 'Added +€{money} and +{tickets} Tickets (Ref. {ref}).',
      transferSuccessBodyCashOnly: 'Added +€{money} to your register (Ref. {ref}).',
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
      sponsorPrefix: 'Simulated sponsor',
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
      victoryTitle: 'Victory over {rival}!',
      defeatTitle: '{rival} kept the title',
      victoryBody:
        'Your bakery conquers {city}, rises to Level {lv}, and unlocks a move to a brand-new country.',
      defeatBody:
        'You scored {p} vs {r} pts. You remain in {city} with 50% XP removed—fill your XP bar again to rematch.',
      defeatPenaltyBadge: 'Penalty: -50% accumulated XP · Stay in current city',
      yourScore: 'Your score',
      rivalScore: 'Rival',
      roundsStreak: 'Wins / Streak',
      rewardUnlocked:
        'Reward unlocked: Level {lv} · +€{money} · +{tickets} Tickets · +5% Popularity',
      rewardUnlockedNoTickets:
        'Reward unlocked: Level {lv} · +€{money} · +5% Popularity · Bakery expanded!',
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
    paypal: {
      title: 'Redeem Tickets via PayPal',
      rateBadge: '10,000 Tickets = $1.50 USD · 1 Ticket = $0.00015 USD',
      earnRuleNote: 'Earn +3 to +5 Tickets exclusively per completed rewarded ad (+10% from invitees).',
      balanceLabel: 'Current balance',
      usdValueLabel: 'Exact value',
      referralBonusLabel: 'Referrals (+10%)',
      minProgressTitle: 'Progress toward minimum payout ($5.00 USD = 33,334 Tickets)',
      minProgressNeed: '{need} more Tickets needed to unlock withdrawal',
      minReached: 'Minimum reached! You can now request a PayPal payout',
      watchAdBtn: 'Watch ad (+3 to +5 Tickets)',
      formTitle: 'Request PayPal withdrawal',
      emailLabel: 'PayPal email',
      emailPlaceholder: 'your-account@paypal.com',
      amountLabel: 'Tickets to withdraw',
      minBtn: 'Min (33,334)',
      maxBtn: 'Max',
      submitBtn: 'Submit PayPal request',
      guestLockedMsg: 'Sign in or create an account to request PayPal withdrawals and keep your history.',
      historyTitle: 'Withdrawal request history',
      noHistory: 'No withdrawal requests submitted on this account yet.',
      statusPending: 'Pending / Under review',
      errEmail: 'Please enter a valid PayPal email address.',
      errMin: 'Minimum withdrawal is $5.00 USD (33,334 Tickets).',
      errBalance: 'You do not have enough Tickets for that amount.',
      errDuplicate: 'Please wait a moment before submitting another request.',
      successMsg: 'Request {id} submitted for ${usd} USD ({tickets} Tickets) · Pending / Under review.',
      openFromSettingsBtn: 'Redeem Tickets / PayPal',
    },
    placement: {
      title: 'Placement Mode',
      hint: 'Tap a green cell to position the item inside your bakery',
      blocksPathWarning: 'Walkway blocked: keep a clear path from entrance to counter',
      rotateBtn: 'Rotate 90°',
      confirmBtn: 'Confirm',
      cancelBtn: 'Cancel',
      moveActionBtn: 'Move / Rearrange',
      freeLegend: 'Free',
      occupiedLegend: 'Occupied',
    },
    viewport: {
      contextLostTitle: '3D view paused',
      contextLostBody: 'Restoring the bakery scene...',
      tip: 'Tip',
      noStock: 'Out of stock',
      tooExpensive: 'Too pricey',
      longWait: 'Long wait',
    },
  },
} as const;
