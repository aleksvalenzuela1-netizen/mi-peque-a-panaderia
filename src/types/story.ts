/**
 * @file story.ts
 * @description Tipos, configuraciones y catálogo de escenas de historia ("Escenas con Historia")
 * para Miga Mia. Conectan la progresión de ciudades, recetas y bebidas, roles de personal,
 * encargos especiales (catering), reloj de 24 horas y eventos de seguridad/robo.
 */

import { CharacterExpression, CharacterKind } from '../components/CharacterPortrait';
import { ProductId } from './bakery';

export type StorySceneCategory =
  | 'city'
  | 'critic'
  | 'catering'
  | 'clock'
  | 'theft'
  | 'recipes'
  | 'staff';

export type StorySceneId =
  | 'city_arrival'
  | 'first_critic_visit'
  | 'catering_event_order'
  | 'nightfall_vigilance'
  | 'theft_incident'
  | 'first_recipe_research'
  | 'staff_team_briefing'
  | 'midnight_rollover';

export interface StorySceneChoiceEffect {
  bonusMoney?: number;
  bonusXp?: number;
  bonusTickets?: number;
  bonusBoost?: 'turboOven' | 'doubleRevenue' | 'vipMagnet';
  bonusBoostSeconds?: number;
  bonusRating?: number;
  bonusStockProduct?: ProductId;
  bonusStockCount?: number;
}

export interface StorySceneChoice {
  id: string;
  labelEs: string;
  labelEn: string;
  descEs: string;
  descEn: string;
  effect: StorySceneChoiceEffect;
}

export interface StorySceneConfig {
  id: StorySceneId;
  category: StorySceneCategory;
  titleEs: string;
  titleEn: string;
  tagEs: string;
  tagEn: string;
  speakerNameEs: string;
  speakerNameEn: string;
  speakerRoleEs: string;
  speakerRoleEn: string;
  character: CharacterKind;
  expression: CharacterExpression;
  dialogueLinesEs: string[];
  dialogueLinesEn: string[];
  choices: StorySceneChoice[];
}

export const STORY_SCENES_CATALOG: StorySceneConfig[] = [
  {
    id: 'city_arrival',
    category: 'city',
    titleEs: 'Llegada a una Nueva Ciudad',
    titleEn: 'Arrival in a New City',
    tagEs: 'Ruta Mundial',
    tagEn: 'World Tour',
    speakerNameEs: 'Mentora Panadera',
    speakerNameEn: 'Master Mentor',
    speakerRoleEs: 'Guía del Obrador',
    speakerRoleEn: 'Bakery Guide',
    character: 'mentor',
    expression: 'happy',
    dialogueLinesEs: [
      '¡Hemos instalado nuestro horno en esta maravillosa ciudad! El aroma del pan recién horneado ya atrae a los vecinos.',
      'El Maestro Panadero local nos observa con respeto. ¿Cómo quieres arrancar la jornada hoy?',
    ],
    dialogueLinesEn: [
      'We have set up our ovens in this wonderful city! The aroma of fresh bread is already turning heads.',
      'The local Master Baker watches us with keen interest. How shall we begin our grand opening here?',
    ],
    choices: [
      {
        id: 'arrival_welcome_bonus',
        labelEs: 'Fondo de Inauguración',
        labelEn: 'Grand Opening Fund',
        descEs: 'Recibe $90 de capital inmediato para compras y mejoras.',
        descEn: 'Receive $90 immediate capital for shop items and upgrades.',
        effect: { bonusMoney: 90, bonusXp: 20 },
      },
      {
        id: 'arrival_boost_oven',
        labelEs: 'Fuego Rápido en el Horno',
        labelEn: 'Blazing Fast Ovens',
        descEs: 'Activa Horno Turbo durante 60s y gana 2 Billetes Dorados.',
        descEn: 'Activate Turbo Ovens for 60s and earn 2 Golden Tickets.',
        effect: { bonusTickets: 2, bonusBoost: 'turboOven', bonusBoostSeconds: 60, bonusXp: 25 },
      },
    ],
  },
  {
    id: 'first_critic_visit',
    category: 'critic',
    titleEs: 'La Visita del Crítico Gastronómico',
    titleEn: 'The Food Critic Arrives',
    tagEs: 'Prestigio & Calificación',
    tagEn: 'Prestige & Rating',
    speakerNameEs: 'Crítico Gastronómico',
    speakerNameEn: 'Food Critic',
    speakerRoleEs: 'Revista Gourmet',
    speakerRoleEn: 'Gourmet Gazette',
    character: 'vip',
    expression: 'surprised',
    dialogueLinesEs: [
      '¡Extraordinario! He recorrido panaderías por todo el continente, y la textura de su masa es verdaderamente notable.',
      'Un solo detalle puede encumbrar o hundir una reputación. ¿En qué pondrán su mayor esmero?',
    ],
    dialogueLinesEn: [
      'Extraordinary! I have toured artisan bakeries across the continent, and your dough texture is truly exquisite.',
      'A single detail can crown or break a baker’s reputation. What will you highlight today?',
    ],
    choices: [
      {
        id: 'critic_prestige',
        labelEs: 'Cortesía de Degustación',
        labelEn: 'Tasting Courtesy',
        descEs: 'Mejora la calificación de estrellas de la panadería (+0.1 ⭐) y gana 35 XP.',
        descEn: 'Boosts bakery star rating (+0.1 ⭐) and awards 35 XP.',
        effect: { bonusRating: 0.1, bonusXp: 35 },
      },
      {
        id: 'critic_revenue_double',
        labelEs: 'Especial del Chef',
        labelEn: 'Chef’s Special',
        descEs: 'Genera $85 de propinas VIP y activa 2× Ingresos por 60 segundos.',
        descEn: 'Earns $85 in VIP tips and activates 2× Revenue for 60 seconds.',
        effect: { bonusMoney: 85, bonusBoost: 'doubleRevenue', bonusBoostSeconds: 60, bonusXp: 20 },
      },
    ],
  },
  {
    id: 'catering_event_order',
    category: 'catering',
    titleEs: 'Encargo Especial para la Ciudad',
    titleEn: 'Special City Catering Order',
    tagEs: 'Eventos Masivos',
    tagEn: 'Municipal Events',
    speakerNameEs: 'Delegada Municipal',
    speakerNameEn: 'City Organizer',
    speakerRoleEs: 'Comité de Festejos',
    speakerRoleEn: 'Festival Committee',
    character: 'vip',
    expression: 'celebrating',
    dialogueLinesEs: [
      '¡Saludos, maestro panadero! El ayuntamiento prepara un gran banquete cívico y necesitamos lotes de alta calidad.',
      'Si logran abastecer el encargo a tiempo, colocaremos una placa de distinción a su panadería.',
    ],
    dialogueLinesEn: [
      'Greetings, Master Baker! The city is hosting a civic celebration and requires premier artisan batches.',
      'If your bakery delivers this order on schedule, we shall honor you with an official municipal crest.',
    ],
    choices: [
      {
        id: 'catering_priority_fund',
        labelEs: 'Adelanto de Producción',
        labelEn: 'Production Advance',
        descEs: 'Recibe un anticipo inmediato de $120 para harina y personal.',
        descEn: 'Receive an immediate $120 advance for flour and staffing.',
        effect: { bonusMoney: 120, bonusXp: 30 },
      },
      {
        id: 'catering_ticket_reserve',
        labelEs: 'Reserva de Billetes',
        labelEn: 'Ticket Reserve',
        descEs: 'Gana 3 Billetes Dorados y 45 XP para la progresión del local.',
        descEn: 'Earn 3 Golden Tickets and 45 XP toward bakery progression.',
        effect: { bonusTickets: 3, bonusXp: 45 },
      },
    ],
  },
  {
    id: 'nightfall_vigilance',
    category: 'clock',
    titleEs: 'Cae la Noche en el Obrador',
    titleEn: 'Nightfall at the Bakery',
    tagEs: 'Ciclo 24 Horas',
    tagEn: '24-Hour Cycle',
    speakerNameEs: 'Mentora Panadera',
    speakerNameEn: 'Master Mentor',
    speakerRoleEs: 'Turno Nocturno',
    speakerRoleEn: 'Night Watch',
    character: 'mentor',
    expression: 'surprised',
    dialogueLinesEs: [
      'El reloj marca las 21:00. Las farolas de la calle se encienden y el ritmo de los peatones cambia.',
      'Durante la noche y la madrugada los clientes son más selectos y los ladrones merodean. ¿Cómo preparamos el local?',
    ],
    dialogueLinesEn: [
      'The clock strikes 21:00. The streetlamps illuminate the sidewalks and traffic takes on a nighttime rhythm.',
      'During the evening and dawn, customers are discerning and prowlers may lurk. How shall we prepare?',
    ],
    choices: [
      {
        id: 'night_security_protocol',
        labelEs: 'Reforzar Vigilancia',
        labelEn: 'Tighten Night Watch',
        descEs: 'Protege las cajas fuertes y recibe $75 para sistemas de alarma.',
        descEn: 'Secure the cash register and receive $75 for alarm systems.',
        effect: { bonusMoney: 75, bonusXp: 25 },
      },
      {
        id: 'night_artisan_batch',
        labelEs: 'Hornada de Madrugada',
        labelEn: 'Dawn Baking Shift',
        descEs: 'Activa Horno Turbo por 60s para abastecer el mostrador matutino.',
        descEn: 'Activate Turbo Ovens for 60s to prepare morning stock.',
        effect: { bonusBoost: 'turboOven', bonusBoostSeconds: 60, bonusMoney: 45, bonusXp: 30 },
      },
    ],
  },
  {
    id: 'theft_incident',
    category: 'theft',
    titleEs: 'Incidente de Seguridad Antirrobo',
    titleEn: 'Security & Anti-Theft Alert',
    tagEs: 'Seguridad Urbana',
    tagEn: 'Bakery Defense',
    speakerNameEs: 'Oficial de Barrio',
    speakerNameEn: 'Neighborhood Officer',
    speakerRoleEs: 'Patrulla Nocturna',
    speakerRoleEn: 'Night Patrol',
    character: 'rival',
    expression: 'challenging',
    dialogueLinesEs: [
      '¡Alerta, panadero! Un sospechoso fue avistado cerca de la caja registradora con intenciones de sustraer las ganancias.',
      'Gracias a la rápida reacción y a las cámaras de vigilancia, hemos preservado la tranquilidad del local.',
    ],
    dialogueLinesEn: [
      'Alert, baker! A prowler was spotted near the cash register attempting to seize today’s revenue.',
      'Thanks to swift reaction and surveillance, neighborhood security kept your bakery safe.',
    ],
    choices: [
      {
        id: 'theft_recovery_cash',
        labelEs: 'Fondo de Seguridad',
        labelEn: 'Security Recovery Fund',
        descEs: 'Recompensa vecinal de $100 para invertir en cerraduras y cámaras.',
        descEn: 'Neighborhood reward of $100 to invest in locks and cameras.',
        effect: { bonusMoney: 100, bonusXp: 25 },
      },
      {
        id: 'theft_ticket_reward',
        labelEs: 'Reconocimiento Cívico',
        labelEn: 'Civic Distinction',
        descEs: 'Otorga 3 Billetes Dorados para la tienda por proteger el barrio.',
        descEn: 'Grants 3 Golden Tickets for defending the neighborhood.',
        effect: { bonusTickets: 3, bonusXp: 40 },
      },
    ],
  },
  {
    id: 'first_recipe_research',
    category: 'recipes',
    titleEs: 'Nuevos Sabores y Bebidas de Especialidad',
    titleEn: 'Specialty Recipes & Drink Laboratory',
    tagEs: 'Recetas & Café',
    tagEn: 'Recipes & Coffee',
    speakerNameEs: 'Mentora Panadera',
    speakerNameEn: 'Master Mentor',
    speakerRoleEs: 'Innovación Culinaria',
    speakerRoleEn: 'Culinary Innovation',
    character: 'mentor',
    expression: 'celebrating',
    dialogueLinesEs: [
      '¡Felicidades por tu investigación! Expandir la carta con café de especialidad y panes artesanales eleva el ticket promedio.',
      'Cada venta te otorgará XP de Maestría (Nv. 1-5) para subir permanentemente el precio percibido.',
    ],
    dialogueLinesEn: [
      'Congratulations on your research! Expanding your menu with specialty coffee and fine pastries elevates average sales.',
      'Every sale earns Mastery XP (Lv. 1-5) to permanently raise customer willingness to pay.',
    ],
    choices: [
      {
        id: 'recipes_promotional_kick',
        labelEs: 'Promoción de Degustación',
        labelEn: 'Tasting Promotion',
        descEs: 'Genera $80 inmediatos y activa 2× Ingresos durante 60 segundos.',
        descEn: 'Earns immediate $80 and activates 2× Revenue for 60 seconds.',
        effect: { bonusMoney: 80, bonusBoost: 'doubleRevenue', bonusBoostSeconds: 60, bonusXp: 30 },
      },
      {
        id: 'recipes_mastery_focus',
        labelEs: 'Enfoque en Maestría',
        labelEn: 'Mastery Focus',
        descEs: 'Gana 50 XP y 2 Billetes Dorados para continuar investigando.',
        descEn: 'Earn 50 XP and 2 Golden Tickets to continue your research.',
        effect: { bonusXp: 50, bonusTickets: 2 },
      },
    ],
  },
  {
    id: 'staff_team_briefing',
    category: 'staff',
    titleEs: 'Reunión de Equipo: Personal Contratado',
    titleEn: 'Staff Team Briefing',
    tagEs: 'Personal & Turnos',
    tagEn: 'Staff & Shifts',
    speakerNameEs: 'Jefe de Sala',
    speakerNameEn: 'Head of Service',
    speakerRoleEs: 'Coordinador de Equipo',
    speakerRoleEn: 'Team Coordinator',
    character: 'mentor',
    expression: 'happy',
    dialogueLinesEs: [
      '¡El equipo está listo para el servicio! Los meseros aceleran la atención de mesas y los chefs maximizan el rendimiento de los hornos.',
      'Un equipo motivado marca la diferencia entre un negocio saturado y una panadería de cinco estrellas.',
    ],
    dialogueLinesEn: [
      'Our team is ready for action! Waiters speed up table orders while bakers optimize oven throughput.',
      'A motivated staff is the hallmark of a world-class five-star artisan bakery.',
    ],
    choices: [
      {
        id: 'staff_motivation_bonus',
        labelEs: 'Incentivo de Productividad',
        labelEn: 'Productivity Incentive',
        descEs: 'Otorga $70 de propinas compartidas y activa Horno Turbo por 60s.',
        descEn: 'Grants $70 in shared tips and activates Turbo Ovens for 60s.',
        effect: { bonusMoney: 70, bonusBoost: 'turboOven', bonusBoostSeconds: 60, bonusXp: 25 },
      },
      {
        id: 'staff_training_tickets',
        labelEs: 'Capacitación Profesional',
        labelEn: 'Professional Training',
        descEs: 'Gana 3 Billetes Dorados y 40 XP para el prestigio del personal.',
        descEn: 'Earn 3 Golden Tickets and 40 XP toward team prestige.',
        effect: { bonusTickets: 3, bonusXp: 40 },
      },
    ],
  },
  {
    id: 'midnight_rollover',
    category: 'clock',
    titleEs: 'Cierre del Día y Balance Contable',
    titleEn: 'Midnight Balance & Day Rollover',
    tagEs: 'Finanzas & Resumen',
    tagEn: 'Finances & Daily Audit',
    speakerNameEs: 'Mentora Panadera',
    speakerNameEn: 'Master Mentor',
    speakerRoleEs: 'Administración',
    speakerRoleEn: 'Accounting',
    character: 'mentor',
    expression: 'celebrating',
    dialogueLinesEs: [
      '¡Las campanadas de medianoche marcan el cierre de otro día exitoso! El balance diario refleja el fruto de tu trabajo.',
      'Hemos deducido salarios justos para el personal y salvaguardado las ganancias netas de la panadería.',
    ],
    dialogueLinesEn: [
      'Midnight chimes mark the close of another prosperous day! Your daily audit reflects the fruits of your dedication.',
      'Staff wages have been paid fairly and net bakery profits are safely deposited.',
    ],
    choices: [
      {
        id: 'midnight_reinvest',
        labelEs: 'Reinvertir en Expansión',
        labelEn: 'Reinvest in Expansion',
        descEs: 'Gana $85 adicionales de bono de finanzas diarias.',
        descEn: 'Earn an additional $85 daily financial performance bonus.',
        effect: { bonusMoney: 85, bonusXp: 30 },
      },
      {
        id: 'midnight_vip_magnet',
        labelEs: 'Publicidad para Mañana',
        labelEn: 'Tomorrow’s Publicity',
        descEs: 'Activa Imán VIP por 90s para atraer clientes adinerados al amanecer.',
        descEn: 'Activate VIP Magnet for 90s to attract high-paying guests at dawn.',
        effect: { bonusBoost: 'vipMagnet', bonusBoostSeconds: 90, bonusTickets: 2, bonusXp: 35 },
      },
    ],
  },
];

export function getStorySceneById(id: StorySceneId): StorySceneConfig | undefined {
  return STORY_SCENES_CATALOG.find((s) => s.id === id);
}
